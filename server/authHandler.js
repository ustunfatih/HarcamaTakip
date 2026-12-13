import { createLogoutCookie, createSession, createSessionCookie, getSessionFromCookie, validateSession } from './sessionManager.js';
import { googleIdentity } from './googleIdentity.js';
import { normalizeMobileToken } from './mobileAuth.js';

const readBody = async (req) => {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk.toString(); });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); } catch (error) { reject(error); }
    });
    req.on('error', reject);
  });
};

export async function handleLogin(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed', message: 'Use POST for this endpoint' });
  if (process.env.GOOGLE_CLIENT_ID) {
    res.setHeader('Cache-Control','no-store');
    const origin = req.headers.origin;
    if (req.headers['x-harcama-login'] !== 'google' ||
        !['https://' + req.headers.host, 'http://localhost:4173','http://localhost:5173'].includes(origin) ||
        new URL(origin).host !== req.headers.host) return res.status(403).json({success:false});
    try {
      const email = await googleIdentity((await readBody(req)).credential, process.env);
      if (email) {
        res.setHeader('Set-Cookie', createSessionCookie(createSession(email)));
        return res.status(200).json({success:true});
      }
    } catch { return res.status(400).json({success:false}); }
    return res.status(403).json({success:false});
  }
  const accessCode = typeof process.env.ACCESS_CODE === 'string' ? process.env.ACCESS_CODE : '';
  const mobileDevToken = normalizeMobileToken(process.env.MOBILE_DEV_TOKEN);
  if ((!accessCode && !mobileDevToken) || !process.env.SESSION_SECRET) {
    return res.status(503).json({ error: 'Authentication unavailable', message: 'Sunucu kimlik doğrulama ayarları eksik.' });
  }

  try {
    const body = await readBody(req);
    const submittedCode = typeof body.accessCode === 'string' ? body.accessCode.trim() : '';
    if ((!accessCode || submittedCode !== accessCode) && (!mobileDevToken || submittedCode !== mobileDevToken)) {
      return res.status(401).json({ error: 'Invalid access code', message: 'Erişim kodu geçersiz.' });
    }
    res.setHeader('Set-Cookie', createSessionCookie(createSession()));
    return res.status(200).json({ success: true, expiresIn: 30 * 24 * 60 * 60 });
  } catch {
    return res.status(400).json({ error: 'Invalid request', message: 'Giriş isteği işlenemedi.' });
  }
}

export function handleAuthStatus(req, res) {
  if (process.env.GOOGLE_CLIENT_ID) {
    res.setHeader('Cache-Control','no-store');
    const token = getSessionFromCookie(req.headers);
    const authenticated = validateSession(token);
    if (authenticated) {
      const {email} = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString());
      res.setHeader('Set-Cookie', createSessionCookie(createSession(email)));
    }
    return res.status(200).json({authenticated, googleClientId:process.env.GOOGLE_CLIENT_ID});
  }
  const authenticated = validateSession(getSessionFromCookie(req.headers));
  const autoLoginEnabled = process.env.PWA_AUTO_LOGIN?.trim().toLowerCase() === 'true';
  const mobileDevToken = normalizeMobileToken(process.env.MOBILE_DEV_TOKEN);

  if (!authenticated && autoLoginEnabled && mobileDevToken && process.env.SESSION_SECRET) {
    res.setHeader('Set-Cookie', createSessionCookie(createSession()));
    return res.status(200).json({ authenticated: true, autoLogin: true });
  }

  return res.status(200).json({ authenticated });
}

export function handleLogout(req, res) {
  res.setHeader('Set-Cookie', createLogoutCookie());
  return res.status(200).json({ success: true });
}
