/**
 * Server-side AI proxy endpoint.
 *
 * Accepts a prompt from the client, runs it through Gemini (primary) then
 * Groq (fallback), and returns the text. All API keys stay server-side —
 * no CORS issues, no key exposure in the client bundle.
 *
 * POST /api/ai/generate
 * Body: { prompt: string }
 * Response: { text: string, provider: 'gemini' | 'groq' }
 *           { error: string }  (on failure)
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { getMobileSessionFromRequest } from '../../server/mobileAuth.js';
import { getSessionFromCookie, validateSession } from '../../server/sessionManager.js';

export const config = {
  maxDuration: 30,
};

const GEMINI_MODELS = ['gemini-2.0-flash', 'gemini-2.0-flash-lite'];

// Accept either an authenticated web session (cookie) or a mobile bearer token.
// Without this gate the endpoint is open to the internet and burns AI quota.
const isAuthenticated = (req) => (
  Boolean(getMobileSessionFromRequest(req)) ||
  validateSession(getSessionFromCookie(req.headers))
);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isAuthenticated(req)) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Bu uç nokta için oturum gerekli.' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const { prompt } = body ?? {};

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Missing prompt' });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  if (!geminiKey && !groqKey) {
    // Signal to the client that it should fall back to its own key
    return res.status(503).json({ error: 'no_server_key' });
  }

  // ── Try Gemini models in order ────────────────────────────────────────────
  if (geminiKey) {
    const genAI = new GoogleGenerativeAI(geminiKey);

    for (const modelName of GEMINI_MODELS) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await Promise.race([
          model.generateContent(prompt),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('gemini_timeout')), 25000)
          ),
        ]);
        const text = result.response.text();
        if (text) return res.status(200).json({ text, provider: 'gemini' });
      } catch (err) {
        const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
        const isRetryable =
          msg.includes('503') ||
          msg.includes('429') ||
          msg.includes('overloaded') ||
          msg.includes('quota') ||
          msg.includes('high demand') ||
          msg.includes('timeout');

        if (!isRetryable) {
          // Hard failure — don't try other models or Groq
          console.warn(`[AI Generate] Gemini ${modelName} hard fail:`, err.message);
          break;
        }
        // Retryable — try next model
        console.warn(`[AI Generate] Gemini ${modelName} overloaded, trying next...`);
      }
    }
  }

  // ── Groq fallback ─────────────────────────────────────────────────────────
  if (groqKey) {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 2048,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) return res.status(200).json({ text, provider: 'groq' });
      } else {
        console.warn('[AI Generate] Groq returned', response.status);
      }
    } catch (err) {
      console.warn('[AI Generate] Groq fetch failed:', err.message);
    }
  }

  return res.status(500).json({ error: 'All AI providers failed' });
}
