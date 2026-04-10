/**
 * Delivery orchestration: iMessage via MacBook relay (primary) + email via Resend (fallback).
 * Reports are uploaded as HTML to Vercel Blob; links are shared via iMessage/email.
 */

import { put } from '@vercel/blob';
import { Resend } from 'resend';

const RELAY_URL = process.env.RELAY_URL;
const RELAY_AUTH_TOKEN = process.env.RELAY_AUTH_TOKEN;
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM = process.env.RESEND_FROM || 'HarcamaTakip <mail@ustunfatih.com>';

const MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [2000, 10000, 30000]; // 2s, 10s, 30s

/**
 * Upload HTML report to Vercel Blob.
 * Returns the public URL.
 */
export const uploadReportToBlob = async (htmlString, fileName) => {
  const blob = await put(fileName, htmlString, {
    access: 'public',
    contentType: 'text/html; charset=utf-8',
  });
  return blob.url;
};

/**
 * Send report link via iMessage through the MacBook relay.
 */
const sendViaRelay = async (user, reportUrl, summaryText) => {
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
      reportUrl,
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
 * Send report link via email as fallback.
 */
const sendViaEmail = async (user, reportUrl, summaryText) => {
  if (!RESEND_API_KEY) {
    throw new Error('Email not configured (RESEND_API_KEY missing)');
  }

  const resend = new Resend(RESEND_API_KEY);

  const { data, error } = await resend.emails.send({
    from: RESEND_FROM,
    to: [user.email],
    subject: `Haftalık Harcama Raporu — ${user.name}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #1e293b; margin-bottom: 16px;">Haftalık Harcama Raporu</h2>
        <p style="color: #475569; margin-bottom: 16px;">Merhaba ${user.name},</p>
        <p style="color: #475569; margin-bottom: 24px;">${summaryText}</p>
        <a href="${reportUrl}" style="display: inline-block; background: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px;">Raporu Görüntüle</a>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;">
        <p style="color: #94a3b8; font-size: 11px;">HarcamaTakip — Otomatik Haftalık Rapor</p>
      </div>
    `,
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
 * Uploads HTML to Blob, then tries iMessage relay first, falls back to email.
 */
export const deliverReport = async (user, htmlString, reportData, brief = null) => {
  const weekRange = brief?.selectedRangeSummary?.dateRangeLabel || `${reportData.startDate} — ${reportData.endDate}`;
  const fileName = `rapor-${user.name.toLowerCase()}-${reportData.startDate}.html`;

  const formatTRY = (amount) => {
    const formatted = new Intl.NumberFormat('tr-TR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
    return `₺${formatted}`;
  };

  const summaryText = brief?.selectedRangeSummary
    ? `${weekRange} için özet hazır. Toplam harcama ${formatTRY(brief.selectedRangeSummary.metrics.totalSpent)}. ${brief.selectedRangeSummary.comparisonText} ${brief.selectedRangeSummary.support}`
    : `Harcama özeti hazır! ${weekRange} dönemi için toplam ${formatTRY(reportData.totalSpent)} harcadın. ${reportData.categories.length} farklı kategoride ${reportData.categories.reduce((s, c) => s + c.transactions.length, 0)} işlem yapıldı.`;

  const result = {
    user: user.name,
    method: null,
    success: false,
    error: null,
  };

  // Upload HTML to Blob (needed for both delivery methods)
  let reportUrl = null;
  try {
    reportUrl = await uploadReportToBlob(htmlString, fileName);
    console.log(`[Reports] Report uploaded for ${user.name}: ${reportUrl}`);
  } catch (err) {
    console.error(`[Reports] Blob upload failed for ${user.name}:`, err.message);
    result.error = `Blob upload failed: ${err.message}`;
    return result;
  }

  // Try iMessage relay with retries
  if (user.deliveryMethod === 'imessage' && RELAY_URL) {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        await sendViaRelay(user, reportUrl, summaryText);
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

    console.warn(`[Reports] iMessage failed after ${MAX_RETRIES} attempts for ${user.name}, falling back to email`);
  }

  // Fallback to email
  try {
    await sendViaEmail(user, reportUrl, summaryText);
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
