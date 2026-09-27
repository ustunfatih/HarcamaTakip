/**
 * Delivery orchestration: iMessage via Mac Mini relay (primary) + email via Resend (fallback).
 * Reports are uploaded privately to Vercel Blob; expiring signed links are shared via iMessage/email.
 */

import { randomBytes } from 'node:crypto';
import { put } from '@vercel/blob';
import { Resend } from 'resend';
import { createReportLink } from './reportLink.js';

const configuredRelayUrl = process.env.RELAY_URL?.trim();
let RELAY_URL = null;
if (configuredRelayUrl) {
  try {
    const parsedRelayUrl = new URL(configuredRelayUrl);
    if (parsedRelayUrl.protocol !== 'https:') throw new Error('RELAY_URL must use HTTPS');
    RELAY_URL = parsedRelayUrl.origin;
  } catch (error) {
    console.warn(`[Reports] iMessage relay disabled: ${error.message}`);
  }
}
const RELAY_AUTH_TOKEN = process.env.RELAY_AUTH_TOKEN;
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM = process.env.RESEND_FROM || 'HarcamaTakip <mail@ustunfatih.com>';

const MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [2000, 10000, 30000]; // 2s, 10s, 30s

/**
 * Upload HTML report to a private Vercel Blob and return a signed, expiring app URL.
 * The fileName argument is retained for caller compatibility but is not used as a
 * pathname, so report names and dates are not exposed in storage URLs.
 */
export const uploadReportToBlob = async (htmlString, fileName) => {
  void fileName;
  const pathname = `reports/${randomBytes(24).toString('base64url')}.html`;
  await put(pathname, htmlString, {
    access: 'private',
    addRandomSuffix: false,
    contentType: 'text/html; charset=utf-8',
  });
  return createReportLink({ pathname });
};

/**
 * Send report link via iMessage through the Mac Mini relay.
 */
const sendViaRelay = async (user, reportUrl, summaryText) => {
  if (!RELAY_URL || !RELAY_AUTH_TOKEN) {
    throw new Error('Mac Mini relay not configured (RELAY_URL or RELAY_AUTH_TOKEN missing)');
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
 * Send full HTML report via email (no Blob required).
 */
const sendViaEmail = async (user, htmlString) => {
  if (!RESEND_API_KEY) {
    throw new Error('Email not configured (RESEND_API_KEY missing)');
  }

  const resend = new Resend(RESEND_API_KEY);

  const { data, error } = await resend.emails.send({
    from: RESEND_FROM,
    to: [user.email],
    subject: `Haftalık Harcama Raporu — ${user.name}`,
    html: htmlString,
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
  const currencySymbol = reportData.currencySymbol || '¤';

  const formatMoney = (amount) => {
    const formatted = new Intl.NumberFormat('tr-TR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
    return `${currencySymbol}${formatted}`;
  };

  const summaryText = brief?.selectedRangeSummary
    ? `${weekRange} için özet hazır. Toplam harcama ${formatMoney(brief.selectedRangeSummary.metrics.totalSpent)}. ${brief.selectedRangeSummary.comparisonText} ${brief.selectedRangeSummary.support}`
    : `Harcama özeti hazır! ${weekRange} dönemi için toplam ${formatMoney(reportData.totalSpent)} harcadın. ${reportData.categories.length} farklı kategoride ${reportData.categories.reduce((s, c) => s + c.transactions.length, 0)} işlem yapıldı.`;

  const result = {
    user: user.name,
    method: null,
    success: false,
    error: null,
  };

  // Try iMessage relay (requires uploading HTML to Blob for a shareable URL)
  if (user.deliveryMethod === 'imessage' && RELAY_URL && RELAY_AUTH_TOKEN) {
    let reportUrl = null;
    try {
      const fileName = `rapor-${user.name.toLowerCase()}-${reportData.startDate}.html`;
      reportUrl = await uploadReportToBlob(htmlString, fileName);
      console.log(`[Reports] Private report link prepared for ${user.name}`);
    } catch (err) {
      console.warn(`[Reports] Blob upload failed for ${user.name}, falling back to email:`, err.message);
    }

    if (reportUrl) {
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
  } else if (user.deliveryMethod === 'imessage') {
    console.warn(`[Reports] iMessage relay is not configured for ${user.name}, falling back to email`);
  }

  // Email delivery — send HTML report inline, no Blob required
  try {
    await sendViaEmail(user, htmlString);
    result.method = 'email';
    result.success = true;
    console.log(`[Reports] Email sent to ${user.name}`);
    return result;
  } catch (err) {
    result.error = err.message;
    console.error(`[Reports] Email failed for ${user.name}:`, err.message);
    return result;
  }
};
