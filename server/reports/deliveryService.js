/**
 * Delivery orchestration: iMessage via MacBook relay (primary) + email via Resend (fallback).
 */

import { put } from '@vercel/blob';
import { Resend } from 'resend';

const RELAY_URL = process.env.RELAY_URL;
const RELAY_AUTH_TOKEN = process.env.RELAY_AUTH_TOKEN;
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM = process.env.RESEND_FROM || 'HarcamaTakip <noreply@ustunfatih.com>';

const MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [2000, 10000, 30000]; // 2s, 10s, 30s

/**
 * Upload PDF to Vercel Blob for temporary storage.
 * Returns the public URL.
 */
export const uploadPDFToBlob = async (pdfBuffer, fileName) => {
  const blob = await put(fileName, pdfBuffer, {
    access: 'public',
    contentType: 'application/pdf',
  });
  return blob.url;
};

/**
 * Send report via iMessage through the MacBook relay.
 */
const sendViaRelay = async (user, pdfUrl, summaryText) => {
  if (!RELAY_URL || !RELAY_AUTH_TOKEN) {
    throw new Error('MacBook relay not configured (RELAY_URL or RELAY_AUTH_TOKEN missing)');
  }

  const response = await fetch(`${RELAY_URL}/send-report`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${RELAY_AUTH_TOKEN}`,
    },
    body: JSON.stringify({
      userName: user.name,
      phone: user.phone,
      pdfUrl,
      summaryText,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Relay error ${response.status}: ${text}`);
  }

  return response.json();
};

/**
 * Send report via email as fallback.
 */
const sendViaEmail = async (user, pdfBuffer, fileName, summaryText) => {
  if (!RESEND_API_KEY) {
    throw new Error('Email not configured (RESEND_API_KEY missing)');
  }

  const resend = new Resend(RESEND_API_KEY);

  const { data, error } = await resend.emails.send({
    from: RESEND_FROM,
    to: [user.email],
    subject: `Haftalık Harcama Raporu — ${user.name}`,
    html: `
      <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #1e293b;">Haftalık Harcama Raporu</h2>
        <p style="color: #475569;">Merhaba ${user.name},</p>
        <p style="color: #475569;">${summaryText}</p>
        <p style="color: #94a3b8; font-size: 12px;">Detaylı rapor ekte PDF olarak sunulmuştur.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
        <p style="color: #94a3b8; font-size: 11px;">HarcamaTakip — Otomatik Haftalık Rapor</p>
      </div>
    `,
    attachments: [
      {
        filename: fileName,
        content: pdfBuffer,
      },
    ],
  });

  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }

  return data;
};

/**
 * Sleep helper for retries.
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Deliver a report to a user.
 * Tries iMessage relay first (with retries), falls back to email.
 */
export const deliverReport = async (user, pdfBuffer, reportData) => {
  const weekRange = `${reportData.startDate} — ${reportData.endDate}`;
  const fileName = `rapor-${user.name.toLowerCase()}-${reportData.startDate}.pdf`;

  const formatTRY = (amount) => {
    const formatted = new Intl.NumberFormat('tr-TR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
    return `₺${formatted}`;
  };

  const summaryText = `Haftalık harcama raporun hazır! ${weekRange} dönemi için toplam ${formatTRY(reportData.totalSpent)} harcadın. ${reportData.categories.length} farklı kategoride ${reportData.categories.reduce((s, c) => s + c.transactions.length, 0)} işlem yapıldı.`;

  const result = {
    user: user.name,
    method: null,
    success: false,
    error: null,
  };

  // Try iMessage relay with retries
  if (user.deliveryMethod === 'imessage' && RELAY_URL) {
    let pdfUrl = null;

    try {
      // Upload PDF to blob
      pdfUrl = await uploadPDFToBlob(pdfBuffer, fileName);
    } catch (err) {
      console.error(`[Reports] Blob upload failed for ${user.name}:`, err.message);
    }

    if (pdfUrl) {
      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
          await sendViaRelay(user, pdfUrl, summaryText);
          result.method = 'imessage';
          result.success = true;
          console.log(`[Reports] iMessage sent to ${user.name} (attempt ${attempt + 1})`);
          return result;
        } catch (err) {
          console.warn(`[Reports] iMessage attempt ${attempt + 1} failed for ${user.name}:`, err.message);
          if (attempt < MAX_RETRIES - 1) {
            await sleep(RETRY_DELAYS_MS[attempt]);
          }
        }
      }
    }

    console.warn(`[Reports] iMessage failed after ${MAX_RETRIES} attempts for ${user.name}, falling back to email`);
  }

  // Fallback to email
  try {
    await sendViaEmail(user, pdfBuffer, fileName, summaryText);
    result.method = 'email';
    result.success = true;
    console.log(`[Reports] Email sent to ${user.name}`);
    return result;
  } catch (err) {
    result.error = err.message;
    console.error(`[Reports] Email also failed for ${user.name}:`, err.message);
    return result;
  }
};
