/**
 * Personal page template — a live, single-person view opened from a secret
 * link (/kisi/:token). Deliberately simpler than htmlReportGenerator.js's
 * multi-section report: one scroll, no nav, mobile-first.
 */
const esc = (str) => String(str ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const formatMoney = (amount, currencySymbol = '₺') => {
  const value = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
  return `${currencySymbol}${value}`;
};

const formatShortDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d));
};

const CSS = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #0B0B0C;
    color: #F5F5F5;
    font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .container { max-width: 480px; margin: 0 auto; padding: 28px 20px 60px; }
  .greeting { font-size: 15px; font-weight: 600; color: #A0A0A5; margin: 0 0 4px; }
  .period { font-size: 13px; color: #6E6E76; margin: 0 0 24px; }
  .hero-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #A0A0A5; }
  .hero-value { font-family: "JetBrains Mono", monospace; font-size: 46px; font-weight: 700; margin: 6px 0 10px; }
  .delta { display: inline-flex; align-items: center; gap: 4px; padding: 5px 12px; border-radius: 999px; font-size: 13px; font-weight: 700; }
  .delta-down { background: rgba(52, 199, 89, 0.16); color: #34C759; }
  .delta-up { background: rgba(255, 69, 58, 0.16); color: #FF453A; }
  .countdown { margin-top: 14px; font-size: 13px; color: #A0A0A5; }
  .section { margin-top: 32px; }
  .section-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #A0A0A5; margin: 0 0 12px; }
  .cat-row, .tx-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 0.5px solid rgba(255,255,255,0.08); }
  .cat-name, .tx-payee { font-size: 14px; font-weight: 600; }
  .tx-meta { font-size: 11px; color: #6E6E76; margin-top: 2px; }
  .amount { font-family: "JetBrains Mono", monospace; font-size: 14px; font-weight: 700; }
  .missing-form { display: flex; gap: 8px; padding: 12px 0; border-bottom: 0.5px solid rgba(255,255,255,0.08); }
  .missing-meta { flex: 1; min-width: 0; }
  .missing-input { flex: 1; min-width: 0; background: rgba(255,255,255,0.06); border: none; border-radius: 10px; padding: 9px 12px; color: #F5F5F5; font-size: 13px; }
  .missing-save { background: #0A84FF; color: #fff; border: none; border-radius: 10px; padding: 0 14px; font-size: 13px; font-weight: 700; }
  .empty-note { font-size: 13px; color: #6E6E76; }
  .footer { margin-top: 44px; text-align: center; font-size: 11px; color: #6E6E76; }
`;

const renderDelta = (totalSpent, previousTotal) => {
  if (!previousTotal || previousTotal <= 0) return '';
  const pct = ((totalSpent - previousTotal) / previousTotal) * 100;
  const down = pct < 0;
  return `
    <div class="delta ${down ? 'delta-down' : 'delta-up'}">
      ${down ? '↓' : '↑'} Geçen döneme göre %${Math.abs(Math.round(pct))} ${down ? 'daha az' : 'daha fazla'}
    </div>
  `;
};

const renderCategories = (categories, currencySymbol) => {
  if (!categories.length) return '<div class="empty-note">Bu dönemde henüz harcama yok.</div>';
  return categories.map((c) => `
    <div class="cat-row">
      <span class="cat-name">${esc(c.categoryName)}</span>
      <span class="amount">${esc(formatMoney(c.totalAmount, currencySymbol))}</span>
    </div>
  `).join('');
};

const renderTransactions = (transactions, currencySymbol) => {
  if (!transactions.length) return '<div class="empty-note">Bu dönemde henüz işlem yok.</div>';
  return transactions.map((t) => `
    <div class="tx-row">
      <div>
        <div class="tx-payee">${esc(t.payee_name || 'Bilinmeyen')}</div>
        <div class="tx-meta">${esc(formatShortDate(t.date))} · ${esc(t.account_name)}</div>
      </div>
      <span class="amount">${esc(formatMoney(Math.abs(t.amount) / 1000, currencySymbol))}</span>
    </div>
  `).join('');
};

const renderMissingPayeeSection = (transactions, token, currencySymbol) => {
  if (!transactions.length) return '';
  return `
    <section class="section">
      <div class="section-title">Bunlar neydi? 🤔</div>
      ${transactions.map((t) => `
        <form class="missing-form" method="POST" action="/kisi/${esc(token)}">
          <input type="hidden" name="transactionId" value="${esc(t.id)}">
          <div class="missing-meta">
            <div class="tx-meta">${esc(formatShortDate(t.date))} · ${esc(formatMoney(Math.abs(t.amount) / 1000, currencySymbol))}</div>
            <input class="missing-input" type="text" name="payeeName" placeholder="Bu harcama nereden? (ör. Migros, taksi…)" required>
          </div>
          <button class="missing-save" type="submit">Kaydet</button>
        </form>
      `).join('')}
    </section>
  `;
};

export const generatePersonalPageHTML = ({
  user,
  token,
  periodLabel,
  totalSpent,
  previousTotal,
  countdown,
  categories,
  transactions,
  missingPayeeTransactions,
  currencySymbol = '₺',
}) => `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="robots" content="noindex">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="theme-color" content="#0B0B0C">
  <title>Harcamalarım</title>
  <style>${CSS}</style>
</head>
<body>
  <div class="container">
    <p class="greeting">Merhaba ${esc(user.name)} 👋</p>
    <p class="period">${esc(periodLabel)}</p>

    <div class="hero-label">Bu dönem harcanan</div>
    <div class="hero-value">${esc(formatMoney(totalSpent, currencySymbol))}</div>
    ${renderDelta(totalSpent, previousTotal)}
    ${countdown !== null && countdown !== undefined ? `<div class="countdown">Ekstre kesimine ${countdown} gün</div>` : ''}

    <section class="section">
      <div class="section-title">En Çok Harcanan Kategoriler</div>
      ${renderCategories(categories, currencySymbol)}
    </section>

    <section class="section">
      <div class="section-title">Son İşlemler</div>
      ${renderTransactions(transactions, currencySymbol)}
    </section>

    ${renderMissingPayeeSection(missingPayeeTransactions, token, currencySymbol)}

    <p class="footer">Otomatik güncellenir · HarcamaTakip</p>
  </div>
</body>
</html>`;
