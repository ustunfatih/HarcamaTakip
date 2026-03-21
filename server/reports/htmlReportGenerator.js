/**
 * HTML Report Generator — mobile-first responsive weekly spending report.
 * Generates a self-contained HTML string (inline CSS, no external deps).
 */

import { aggregatePayees } from './reportData.js';

// ── Color Palette ──────────────────────────────────────────────────────────
const C = {
  primary: '#1e293b',
  secondary: '#475569',
  accent: '#3b82f6',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  muted: '#94a3b8',
  bg: '#f8fafc',
  white: '#ffffff',
  border: '#e2e8f0',
  chartColors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'],
};

// ── Helpers ────────────────────────────────────────────────────────────────
const esc = (str) => String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const formatTRY = (amount) => {
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return `₺${formatted}`;
};

const formatDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(date);
};

const formatChangePercent = (pct) => {
  if (pct === null || pct === undefined) return '—';
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(0)}%`;
};

const getChangeColor = (pct) => {
  if (pct === null || pct === undefined) return C.muted;
  if (pct > 10) return C.danger;
  if (pct < -10) return C.success;
  return C.secondary;
};

const getInsightBorderColor = (type) => {
  switch (type) {
    case 'warning': return C.warning;
    case 'success': return C.success;
    case 'danger': return C.danger;
    default: return C.accent;
  }
};

// ── Section Renderers ──────────────────────────────────────────────────────

const renderHeader = (userName, startDate, endDate) => `
  <header class="header">
    <h1>Haftalık Harcama Raporu</h1>
    <div class="subtitle">${esc(userName)}</div>
    <div class="date-range">${esc(formatDate(startDate))} — ${esc(formatDate(endDate))}</div>
  </header>
`;

const renderSummaryCards = (totalSpent, categoryCount, txCount) => `
  <div class="summary-cards">
    <div class="card" style="border-left-color: ${C.accent}">
      <div class="card-label">Toplam Harcama</div>
      <div class="card-value">${esc(formatTRY(totalSpent))}</div>
      <div class="card-sub">${txCount} işlem</div>
    </div>
    <div class="card" style="border-left-color: ${C.success}">
      <div class="card-label">Kategori Sayısı</div>
      <div class="card-value">${categoryCount}</div>
      <div class="card-sub">aktif kategori</div>
    </div>
    <div class="card" style="border-left-color: ${C.warning}">
      <div class="card-label">Günlük Ortalama</div>
      <div class="card-value">${esc(formatTRY(totalSpent / 7))}</div>
      <div class="card-sub">günde</div>
    </div>
  </div>
`;

const renderCategoryBreakdown = (categories, totalSpent) => {
  const rows = categories.map((cat, i) => {
    const pct = totalSpent > 0 ? (cat.totalAmount / totalSpent) * 100 : 0;
    const color = C.chartColors[i % C.chartColors.length];
    return `
      <div class="cat-row">
        <div class="cat-info">
          <span class="cat-dot" style="background: ${color}"></span>
          <span class="cat-name">${esc(cat.categoryName)}</span>
        </div>
        <div class="cat-bar-wrap">
          <div class="cat-bar" style="width: ${pct}%; background: ${color}"></div>
        </div>
        <div class="cat-amount">${esc(formatTRY(cat.totalAmount))}</div>
        <div class="cat-pct">${pct.toFixed(1)}%</div>
      </div>
    `;
  }).join('');

  return `
    <section class="section">
      <h2 class="section-title">Kategori Dağılımı</h2>
      ${rows}
    </section>
  `;
};

const renderComparisonTable = (title, comparison) => {
  if (!comparison) return '';

  const headerRow = `
    <div class="comp-row comp-header">
      <span class="comp-label"></span>
      <span class="comp-val">Önceki</span>
      <span class="comp-val">Şimdi</span>
      <span class="comp-change">Değişim</span>
    </div>
  `;

  const totalRow = `
    <div class="comp-row comp-total">
      <span class="comp-label">Toplam</span>
      <span class="comp-val">${esc(formatTRY(comparison.previousTotal))}</span>
      <span class="comp-val">${esc(formatTRY(comparison.currentTotal))}</span>
      <span class="comp-change" style="color: ${getChangeColor(comparison.overallChange)}">${esc(formatChangePercent(comparison.overallChange))}</span>
    </div>
  `;

  const catRows = comparison.categoryChanges.slice(0, 5).map(c => `
    <div class="comp-row">
      <span class="comp-label">${esc(c.categoryName)}</span>
      <span class="comp-val">${esc(formatTRY(c.previousAmount))}</span>
      <span class="comp-val">${esc(formatTRY(c.currentAmount))}</span>
      <span class="comp-change" style="color: ${getChangeColor(c.changePercent)}">${esc(formatChangePercent(c.changePercent))}</span>
    </div>
  `).join('');

  return `
    <div class="comp-card">
      <h3 class="comp-title">${esc(title)}</h3>
      ${headerRow}
      ${totalRow}
      ${catRows}
    </div>
  `;
};

const renderComparisons = (weekComparison, monthComparison, ytdComparison) => {
  const week = renderComparisonTable('Haftalık Karşılaştırma', weekComparison);
  const month = renderComparisonTable('Aylık Karşılaştırma', monthComparison);
  const ytd = renderComparisonTable('Yıllık Karşılaştırma (YTD)', ytdComparison);

  if (!week && !month && !ytd) return '';

  return `
    <section class="section">
      <h2 class="section-title">Analiz &amp; Karşılaştırma</h2>
      ${week}${month}${ytd}
    </section>
  `;
};

const renderInsights = (insights) => {
  if (!insights || insights.length === 0) return '';

  const items = insights.slice(0, 6).map(insight => `
    <div class="insight" style="border-left-color: ${getInsightBorderColor(insight.type)}">
      <div class="insight-title">${esc(insight.title)}</div>
      <div class="insight-desc">${esc(insight.description)}</div>
    </div>
  `).join('');

  return `
    <section class="section">
      <h2 class="section-title">Öne Çıkan Bulgular</h2>
      ${items}
    </section>
  `;
};

const renderAISummary = (geminiSummary) => {
  if (!geminiSummary) return '';
  return `
    <section class="section">
      <div class="ai-box">
        <div class="ai-label">Yapay Zeka Analizi</div>
        <div class="ai-text">${esc(geminiSummary)}</div>
      </div>
    </section>
  `;
};

const renderTransactionDetails = (categories) => {
  const groups = categories.map(cat => {
    const payees = aggregatePayees(cat.transactions);
    const payeeRows = payees.map(p => `
      <div class="tx-row">
        <span class="tx-payee">${esc(p.name)}</span>
        <span class="tx-amount">${esc(formatTRY(p.total))}</span>
      </div>
    `).join('');

    return `
      <details class="tx-group">
        <summary class="tx-summary">
          <span class="tx-cat-name">${esc(cat.categoryName)}</span>
          <span class="tx-cat-total">${esc(formatTRY(cat.totalAmount))}</span>
        </summary>
        ${payeeRows}
      </details>
    `;
  }).join('');

  return `
    <section class="section">
      <h2 class="section-title">İşlem Detayları</h2>
      ${groups}
    </section>
  `;
};

// ── CSS ────────────────────────────────────────────────────────────────────
const getCSS = () => `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: ${C.bg};
    color: ${C.primary};
    line-height: 1.5;
    -webkit-text-size-adjust: 100%;
  }
  .container {
    max-width: 600px;
    margin: 0 auto;
    background: ${C.white};
    min-height: 100vh;
  }

  /* Header */
  .header {
    padding: 24px 20px 16px;
    border-bottom: 3px solid ${C.accent};
  }
  .header h1 {
    font-size: 20px;
    font-weight: 700;
    margin-bottom: 2px;
  }
  .subtitle { font-size: 14px; color: ${C.secondary}; }
  .date-range { font-size: 13px; color: ${C.accent}; margin-top: 2px; }

  /* Summary Cards */
  .summary-cards {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px 20px;
  }
  .card {
    background: ${C.bg};
    border-radius: 10px;
    padding: 14px 16px;
    border-left: 4px solid ${C.accent};
  }
  .card-label {
    font-size: 11px;
    color: ${C.muted};
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 2px;
  }
  .card-value {
    font-size: 24px;
    font-weight: 700;
  }
  .card-sub {
    font-size: 12px;
    color: ${C.secondary};
  }

  /* Sections */
  .section { padding: 16px 20px; }
  .section-title {
    font-size: 16px;
    font-weight: 700;
    margin-bottom: 12px;
  }

  /* Category Breakdown */
  .cat-row {
    display: grid;
    grid-template-columns: 1fr auto auto;
    grid-template-rows: auto auto;
    gap: 2px 10px;
    padding: 10px 0;
    border-bottom: 1px solid ${C.border};
    align-items: center;
  }
  .cat-info {
    grid-column: 1;
    grid-row: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .cat-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .cat-name {
    font-size: 14px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cat-amount {
    grid-column: 2;
    grid-row: 1;
    font-size: 14px;
    font-weight: 700;
    text-align: right;
    white-space: nowrap;
  }
  .cat-pct {
    grid-column: 3;
    grid-row: 1;
    font-size: 12px;
    color: ${C.muted};
    text-align: right;
    white-space: nowrap;
  }
  .cat-bar-wrap {
    grid-column: 1 / -1;
    grid-row: 2;
    height: 6px;
    background: ${C.border};
    border-radius: 3px;
    overflow: hidden;
  }
  .cat-bar {
    height: 100%;
    border-radius: 3px;
    min-width: 2px;
  }

  /* Comparisons */
  .comp-card {
    background: ${C.bg};
    border-radius: 10px;
    padding: 14px;
    margin-bottom: 12px;
  }
  .comp-title {
    font-size: 13px;
    font-weight: 700;
    margin-bottom: 8px;
  }
  .comp-row {
    display: grid;
    grid-template-columns: 1fr 70px 70px 55px;
    gap: 4px;
    padding: 6px 0;
    border-bottom: 1px solid ${C.border};
    font-size: 13px;
  }
  .comp-row:last-child { border-bottom: none; }
  .comp-header {
    border-bottom: 2px solid ${C.border};
    font-size: 11px;
    color: ${C.muted};
    padding-bottom: 4px;
  }
  .comp-header .comp-label { visibility: hidden; }
  .comp-total { font-weight: 700; background: ${C.white}; border-radius: 4px; padding: 6px 4px; }
  .comp-label {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .comp-val { text-align: right; }
  .comp-change { text-align: right; font-weight: 600; }

  /* Insights */
  .insight {
    background: ${C.bg};
    border-radius: 8px;
    padding: 12px 14px;
    margin-bottom: 8px;
    border-left: 4px solid ${C.accent};
  }
  .insight-title { font-size: 13px; font-weight: 700; margin-bottom: 2px; }
  .insight-desc { font-size: 13px; color: ${C.secondary}; }

  /* AI Summary */
  .ai-box {
    background: #eff6ff;
    border-radius: 10px;
    padding: 16px;
    border-left: 4px solid ${C.accent};
  }
  .ai-label {
    font-size: 11px;
    color: ${C.accent};
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 6px;
  }
  .ai-text { font-size: 14px; color: ${C.secondary}; line-height: 1.6; }

  /* Transaction Details */
  .tx-group {
    border-bottom: 1px solid ${C.border};
  }
  .tx-group[open] {
    background: ${C.bg};
    border-radius: 8px;
    margin-bottom: 6px;
    border-bottom: none;
  }
  .tx-summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 4px;
    cursor: pointer;
    font-size: 14px;
    list-style: none;
  }
  .tx-summary::-webkit-details-marker { display: none; }
  .tx-summary::before {
    content: '\\25B6';
    font-size: 8px;
    color: ${C.muted};
    margin-right: 8px;
    transition: transform 0.2s;
  }
  .tx-group[open] .tx-summary::before {
    transform: rotate(90deg);
  }
  .tx-cat-name { font-weight: 600; flex: 1; }
  .tx-cat-total { font-weight: 700; color: ${C.accent}; margin-left: 8px; }
  .tx-row {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px 6px 28px;
    font-size: 13px;
    border-top: 1px solid ${C.white};
  }
  .tx-payee { color: ${C.secondary}; }
  .tx-amount { font-weight: 600; white-space: nowrap; }

  /* Footer */
  .footer {
    padding: 16px 20px;
    border-top: 1px solid ${C.border};
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: ${C.muted};
  }

  /* Desktop: side-by-side summary cards */
  @media (min-width: 480px) {
    .summary-cards { flex-direction: row; }
    .card { flex: 1; }
  }
`;

// ── Main Export ─────────────────────────────────────────────────────────────
export const generateReportHTML = ({
  reportData,
  userName,
  weekComparison,
  monthComparison,
  ytdComparison,
  insights,
  geminiSummary,
}) => {
  const { totalSpent, categories, startDate, endDate } = reportData;
  const categoryCount = categories.length;
  const txCount = categories.reduce((sum, c) => sum + c.transactions.length, 0);

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Haftalık Harcama Raporu — ${esc(userName)}</title>
  <meta property="og:title" content="Haftalık Harcama Raporu — ${esc(userName)}">
  <meta property="og:description" content="${esc(formatDate(startDate))} — ${esc(formatDate(endDate))} dönemi: ${esc(formatTRY(totalSpent))} toplam harcama">
  <style>${getCSS()}</style>
</head>
<body>
  <div class="container">
    ${renderHeader(userName, startDate, endDate)}
    ${renderSummaryCards(totalSpent, categoryCount, txCount)}
    ${renderCategoryBreakdown(categories, totalSpent)}
    ${renderComparisons(weekComparison, monthComparison, ytdComparison)}
    ${renderInsights(insights)}
    ${renderAISummary(geminiSummary)}
    ${renderTransactionDetails(categories)}
    <footer class="footer">
      <span>HarcamaTakip — Haftalık Rapor</span>
      <span>${esc(formatDate(startDate))} — ${esc(formatDate(endDate))}</span>
    </footer>
  </div>
</body>
</html>`;
};
