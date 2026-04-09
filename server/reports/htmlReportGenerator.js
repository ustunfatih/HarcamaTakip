/**
 * HTML Report Generator — brief-oriented, mobile-first spending report.
 * Generates a self-contained HTML string with simplified Turkish copy.
 */

import { aggregatePayees } from './reportData.js';

const C = {
  bg: '#f4f7fb',
  card: '#ffffff',
  cardSoft: '#eef4ff',
  primary: '#0f172a',
  secondary: '#475569',
  muted: '#94a3b8',
  border: '#dbe4f0',
  accent: '#2563eb',
  accentSoft: '#dbeafe',
  success: '#16a34a',
  warning: '#d97706',
  danger: '#dc2626',
};

const esc = (str) => String(str ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const formatTRY = (amount) => {
  const value = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
  return `₺${value}`;
};

const formatPct = (pct) => {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return '—';
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(0)}%`;
};

const formatDateRange = (range) => {
  if (!range) return '';
  const options = { day: 'numeric', month: 'long' };
  const toDate = (dateStr) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const start = toDate(range.start);
  const end = toDate(range.end);
  const formatter = new Intl.DateTimeFormat('tr-TR', options);

  if (range.start === range.end) {
    return formatter.format(start);
  }

  return `${formatter.format(start)} - ${formatter.format(end)}`;
};

const formatShortDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
};

const comparisonTone = (value) => {
  if (value === null || value === undefined) return 'neutral';
  if (value > 0) return 'danger';
  if (value < 0) return 'success';
  return 'neutral';
};

const renderMetricCard = (label, value, sublabel, tone = 'neutral') => `
  <div class="metric-card metric-${tone}">
    <div class="metric-label">${esc(label)}</div>
    <div class="metric-value">${esc(value)}</div>
    <div class="metric-sub">${esc(sublabel)}</div>
  </div>
`;

const renderSummary = (brief) => {
  const summary = brief.selectedRangeSummary;
  const metrics = summary.metrics;
  return `
    <section class="section section-hero">
      <div class="eyebrow">Yönetici Özeti</div>
      <h1>Harcamaların kısa özeti</h1>
      <p class="lead">${esc(summary.headline)}</p>
      <p class="support">${esc(summary.comparisonText)} ${esc(summary.support)}</p>
      <div class="range-chip">${esc(summary.dateRangeLabel)}</div>
      <div class="metric-grid">
        ${renderMetricCard('Toplam Harcama', formatTRY(metrics.totalSpent), 'Seçili dönem', 'accent')}
        ${renderMetricCard('Günlük Ortalama', formatTRY(metrics.dailyAverage), `${metrics.periodDays} gün`, 'neutral')}
        ${renderMetricCard('İşlem Sayısı', String(metrics.transactionCount), 'Seçili dönem', 'neutral')}
        ${renderMetricCard('Kategori Sayısı', String(metrics.categoryCount), 'Aktif kategori', 'neutral')}
      </div>
      ${summary.topCategory ? `
        <div class="top-category">
          <span>En büyük pay</span>
          <strong>${esc(summary.topCategory.categoryName)}</strong>
          <em>${esc(formatTRY(summary.topCategory.totalAmount))}</em>
        </div>
      ` : ''}
    </section>
  `;
};

const renderComparisonBars = (comparison) => {
  const total = Math.max((comparison.currentTotal || 0) + (comparison.previousTotal || 0), 1);
  const previousWidth = Math.max(8, (comparison.previousTotal / total) * 100);
  const currentWidth = Math.max(8, (comparison.currentTotal / total) * 100);
  const tone = comparisonTone(comparison.differenceAmount);

  return `
    <div class="comparison-bars">
      <div class="comparison-bar comparison-bar-prev" style="width:${previousWidth}%"></div>
      <div class="comparison-bar comparison-bar-current" style="width:${currentWidth}%"></div>
    </div>
    <div class="comparison-legend">
      <span><i class="dot dot-prev"></i>${esc(comparison.previousLabel)}</span>
      <span><i class="dot dot-current"></i>${esc(comparison.currentLabel)}</span>
      <span class="comparison-delta tone-${tone}">${esc(formatTRY(Math.abs(comparison.differenceAmount || 0)))} ${comparison.differenceAmount >= 0 ? 'fazla' : 'az'}</span>
    </div>
  `;
};

const renderDrivers = (drivers) => {
  if (!drivers || drivers.length === 0) {
    return '<div class="empty-note">Bu karşılaştırmada belirgin bir artış sürücüsü görünmüyor.</div>';
  }

  return `
    <div class="reason-list">
      ${drivers.map((item) => `
        <div class="reason-item">
          <div class="reason-head">
            <strong>${esc(item.label)}</strong>
            <span class="badge">${item.kind === 'merchant' ? 'Satıcı' : 'Kategori'}</span>
          </div>
          <div class="reason-body">
            ${esc(formatTRY(item.currentAmount))} - ${esc(formatTRY(item.previousAmount))} = <strong>${esc(formatTRY(item.differenceAmount))}</strong>
          </div>
        </div>
      `).join('')}
    </div>
  `;
};

const renderComparisonCard = (comparison, title) => {
  const tone = comparisonTone(comparison.differenceAmount);
  const drivers = comparison.topDrivers || [];

  return `
    <section class="section comparison-card tone-${tone}">
      <div class="eyebrow">${esc(title)}</div>
      <h2>${esc(comparison.explanation)}</h2>
      <div class="comparison-meta">
        <div>
          <span class="meta-label">Neyi neyle karşılaştırıyoruz?</span>
          <strong>${esc(comparison.previousLabel)} → ${esc(comparison.currentLabel)}</strong>
        </div>
        <div>
          <span class="meta-label">Toplam fark</span>
          <strong>${esc(formatTRY(comparison.currentTotal))} / ${esc(formatTRY(comparison.previousTotal))}</strong>
        </div>
      </div>
      ${renderComparisonBars(comparison)}
      <div class="comparison-summary">
        <div class="summary-block">
          <span class="meta-label">Bu farkın ana nedenleri</span>
          ${renderDrivers(drivers)}
        </div>
        <div class="summary-block">
          <span class="meta-label">Ne yapmak mantıklı?</span>
          <p>${esc(comparison.actionText)}</p>
        </div>
      </div>
    </section>
  `;
};

const renderAnalysisSection = (title, subtitle, items, renderItem, emptyText = 'Bu bölümde gösterilecek veri yok.') => {
  const body = items && items.length
    ? items.map(renderItem).join('')
    : `<div class="empty-note">${esc(emptyText)}</div>`;

  return `
    <section class="section">
      <div class="eyebrow">${esc(title)}</div>
      <h2>${esc(subtitle)}</h2>
      <div class="stack">${body}</div>
    </section>
  `;
};

const renderGrowthDrivers = (brief) => {
  const categories = brief.growthDrivers.categoryDrivers || [];
  const merchants = brief.growthDrivers.merchantDrivers || [];

  return `
    <section class="section">
      <div class="eyebrow">En Büyük Artış Sürücüleri</div>
      <h2>Toplam artışı neler taşıdı?</h2>
      <p class="section-note">Kategori ve satıcı bazında, artışın en büyük katkı veren alanları.</p>
      <div class="subsection">
        <div class="subsection-title">Kategoriler</div>
        ${categories.length ? categories.map((item) => `
          <div class="list-card">
            <div class="list-head">
              <strong>${esc(item.label)}</strong>
              <span class="badge badge-danger">+${esc(formatTRY(item.differenceAmount))}</span>
            </div>
            <div class="list-body">${esc(formatTRY(item.previousAmount))} → ${esc(formatTRY(item.currentAmount))}</div>
          </div>
        `).join('') : '<div class="empty-note">Kategori bazında belirgin bir artış yok.</div>'}
      </div>
      <div class="subsection">
        <div class="subsection-title">Satıcılar</div>
        ${merchants.length ? merchants.map((item) => `
          <div class="list-card">
            <div class="list-head">
              <strong>${esc(item.label)}</strong>
              <span class="badge badge-danger">+${esc(formatTRY(item.differenceAmount))}</span>
            </div>
            <div class="list-body">${esc(formatTRY(item.previousAmount))} → ${esc(formatTRY(item.currentAmount))}</div>
          </div>
        `).join('') : '<div class="empty-note">Satıcı bazında belirgin bir artış yok.</div>'}
      </div>
    </section>
  `;
};

const renderSmallLeaks = (brief) => {
  const items = brief.smallLeaks.items || [];
  return renderAnalysisSection(
    'Küçük Kaçaklar',
    'Sık tekrar eden, küçük ama toplamda etkili harcamalar',
    items,
    (item) => `
      <div class="list-card">
        <div class="list-head">
          <strong>${esc(item.label)}</strong>
          <span class="badge">Ayda ${esc(formatTRY(item.monthlyProjection))}</span>
        </div>
        <div class="list-body">
          ${item.transactionCount} işlem · ortalama ${esc(formatTRY(item.averageAmount))}
        </div>
        <div class="list-foot">Azaltım potansiyeli: ${esc(formatTRY(item.reductionPotential))}</div>
      </div>
    `,
    'Belirgin küçük kaçak görünmüyor.'
  );
};

const renderBudgetRisk = (brief) => {
  const items = brief.budgetRiskCategories || [];
  const risky = items.filter(item => item.riskLevel !== 'safe');

  return renderAnalysisSection(
    'Bütçe Aşım Riski',
    'Ay sonuna doğru hangi kategoriler zorlanabilir?',
    risky.length ? risky : items,
    (item) => `
      <div class="list-card tone-${item.riskLevel === 'high' ? 'danger' : item.riskLevel === 'watch' ? 'warning' : 'success'}">
        <div class="list-head">
          <strong>${esc(item.categoryName)}</strong>
          <span class="badge ${item.riskLevel === 'high' ? 'badge-danger' : item.riskLevel === 'watch' ? 'badge-warning' : 'badge-success'}">${item.riskLevel === 'high' ? 'Yüksek risk' : item.riskLevel === 'watch' ? 'Takip' : 'Güvenli'}</span>
        </div>
        <div class="list-body">
          Tahmin: ${esc(formatTRY(item.projectedMonthSpend))} · Bütçe: ${esc(formatTRY(item.budgetedAmount))}
        </div>
        <div class="list-foot">
          Kalan / aşım: ${esc(formatTRY(item.remainingBudget))}
        </div>
      </div>
    `,
    'Bu dönem belirgin bir bütçe riski görünmüyor.'
  );
};

const renderPositiveHighlights = (brief) => {
  const items = brief.positiveHighlights || [];
  return renderAnalysisSection(
    'Olumlu Gelişmeler',
    'İyi giden alanlar ve korunması gereken davranışlar',
    items,
    (item) => `
      <div class="list-card tone-success">
        <div class="list-head">
          <strong>${esc(item.title)}</strong>
          <span class="badge badge-success">${esc(item.type || 'info')}</span>
        </div>
        <div class="list-body">${esc(item.description)}</div>
      </div>
    `,
    'Henüz öne çıkan bir olumlu gelişme yok.'
  );
};

const renderAISummary = (aiSummary) => {
  const text = aiSummary?.text || 'Yorum hazırlanıyor.';
  const status = aiSummary?.status || 'pending';

  return `
    <section class="section">
      <div class="eyebrow">AI Yorumu</div>
      <h2>İlk okumada kısa özet</h2>
      <div class="ai-box">
        <div class="ai-status">${status === 'ready' ? 'Hazır' : 'Hazırlanıyor'}</div>
        <p>${esc(text)}</p>
      </div>
    </section>
  `;
};

const renderTransactionDetails = (reportData) => {
  const groups = reportData.categories.map((cat) => {
    const payees = aggregatePayees(cat.transactions);
    return `
      <details class="details-card">
        <summary>
          <span>${esc(cat.categoryName)}</span>
          <strong>${esc(formatTRY(cat.totalAmount))}</strong>
        </summary>
        <div class="details-body">
          ${payees.map((payee) => `
            <div class="details-row">
              <span>${esc(payee.name)}</span>
              <strong>${esc(formatTRY(payee.total))}</strong>
            </div>
          `).join('')}
        </div>
      </details>
    `;
  }).join('');

  return `
    <section class="section">
      <div class="eyebrow">Detay</div>
      <h2>İşlem kırılımı</h2>
      <div class="stack">${groups}</div>
    </section>
  `;
};

const getCSS = () => `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: linear-gradient(180deg, #f8fbff 0%, ${C.bg} 100%);
    color: ${C.primary};
    -webkit-text-size-adjust: 100%;
  }
  .container {
    width: min(100%, 460px);
    margin: 0 auto;
    padding: 16px 14px 28px;
  }
  .section,
  .section-hero,
  .comparison-card {
    background: ${C.card};
    border: 1px solid ${C.border};
    border-radius: 20px;
    box-shadow: 0 14px 40px rgba(15, 23, 42, 0.05);
    margin-bottom: 14px;
    padding: 16px;
  }
  .section-hero {
    background: linear-gradient(180deg, ${C.card} 0%, #f8fbff 100%);
  }
  .eyebrow {
    color: ${C.accent};
    text-transform: uppercase;
    letter-spacing: .08em;
    font-size: 11px;
    font-weight: 700;
    margin-bottom: 8px;
  }
  h1 {
    font-size: 28px;
    line-height: 1.08;
    margin: 0 0 10px;
  }
  h2 {
    font-size: 18px;
    line-height: 1.2;
    margin: 0 0 10px;
  }
  .lead {
    font-size: 16px;
    line-height: 1.55;
    margin: 0 0 6px;
  }
  .support,
  .section-note,
  .ai-box p,
  .list-body,
  .list-foot,
  .empty-note,
  .details-body,
  .comparison-meta strong {
    color: ${C.secondary};
    font-size: 14px;
    line-height: 1.55;
  }
  .section-note {
    margin: 0 0 14px;
  }
  .range-chip {
    display: inline-flex;
    margin: 12px 0 16px;
    padding: 8px 12px;
    border-radius: 999px;
    background: ${C.accentSoft};
    color: ${C.accent};
    font-size: 12px;
    font-weight: 700;
  }
  .metric-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .metric-card {
    border-radius: 16px;
    padding: 12px;
    background: ${C.bg};
    border: 1px solid ${C.border};
  }
  .metric-accent {
    background: ${C.cardSoft};
    border-color: #bfdbfe;
  }
  .metric-label,
  .meta-label {
    display: block;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: ${C.muted};
    margin-bottom: 4px;
  }
  .metric-value {
    font-size: 22px;
    font-weight: 800;
    margin-bottom: 4px;
  }
  .metric-sub {
    color: ${C.secondary};
    font-size: 12px;
  }
  .top-category {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-top: 14px;
    padding: 12px 14px;
    border-radius: 16px;
    background: #f8fafc;
    border: 1px solid ${C.border};
  }
  .top-category span {
    color: ${C.muted};
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: .06em;
  }
  .top-category strong {
    flex: 1;
    text-align: center;
    font-size: 14px;
  }
  .top-category em {
    font-style: normal;
    font-weight: 700;
    color: ${C.accent};
  }
  .comparison-card h2 {
    margin-bottom: 14px;
  }
  .comparison-meta {
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-bottom: 12px;
  }
  .comparison-meta > div {
    background: ${C.bg};
    border: 1px solid ${C.border};
    border-radius: 14px;
    padding: 12px;
  }
  .comparison-bars {
    position: relative;
    height: 14px;
    border-radius: 999px;
    overflow: hidden;
    background: #e2e8f0;
    margin-bottom: 10px;
  }
  .comparison-bar {
    position: absolute;
    top: 0;
    bottom: 0;
    border-radius: 999px;
  }
  .comparison-bar-prev {
    left: 0;
    background: rgba(148, 163, 184, 0.65);
  }
  .comparison-bar-current {
    right: 0;
    background: ${C.accent};
  }
  .comparison-legend {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: ${C.secondary};
    margin-bottom: 12px;
    flex-wrap: wrap;
  }
  .comparison-legend span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    display: inline-block;
  }
  .dot-prev { background: rgba(148, 163, 184, 0.9); }
  .dot-current { background: ${C.accent}; }
  .comparison-delta {
    font-weight: 700;
  }
  .tone-success { color: ${C.success}; }
  .tone-warning { color: ${C.warning}; }
  .tone-danger { color: ${C.danger}; }
  .comparison-summary {
    display: grid;
    gap: 12px;
  }
  .summary-block {
    background: ${C.bg};
    border: 1px solid ${C.border};
    border-radius: 14px;
    padding: 12px;
  }
  .summary-block p {
    margin: 0;
    color: ${C.secondary};
    line-height: 1.55;
  }
  .reason-list,
  .stack {
    display: grid;
    gap: 8px;
  }
  .reason-item,
  .list-card,
  .details-card {
    border: 1px solid ${C.border};
    border-radius: 16px;
    padding: 12px;
    background: ${C.card};
  }
  .reason-head,
  .list-head {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    align-items: flex-start;
  }
  .reason-head strong,
  .list-head strong {
    font-size: 14px;
    line-height: 1.35;
  }
  .reason-body,
  .list-body,
  .list-foot {
    margin-top: 6px;
  }
  .subsection + .subsection {
    margin-top: 14px;
  }
  .subsection-title {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: ${C.muted};
    margin-bottom: 8px;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    padding: 5px 8px;
    border-radius: 999px;
    background: ${C.accentSoft};
    color: ${C.accent};
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
  }
  .badge-danger { background: #fee2e2; color: ${C.danger}; }
  .badge-warning { background: #ffedd5; color: ${C.warning}; }
  .badge-success { background: #dcfce7; color: ${C.success}; }
  .ai-box {
    background: linear-gradient(180deg, #eff6ff 0%, #f8fbff 100%);
    border: 1px solid #bfdbfe;
    border-radius: 16px;
    padding: 14px;
  }
  .ai-status {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: ${C.accent};
    font-weight: 800;
    margin-bottom: 8px;
  }
  details.details-card summary {
    list-style: none;
    display: flex;
    justify-content: space-between;
    gap: 10px;
    cursor: pointer;
    font-weight: 700;
  }
  details.details-card summary::-webkit-details-marker {
    display: none;
  }
  .details-body {
    margin-top: 10px;
    display: grid;
    gap: 8px;
  }
  .details-row {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    padding-top: 8px;
    border-top: 1px solid ${C.border};
  }
  @media (min-width: 720px) {
    .container {
      width: min(100%, 560px);
      padding-top: 24px;
    }
    .metric-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    .comparison-summary {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media print {
    body {
      background: white;
    }
    .container {
      width: 100%;
      max-width: none;
      padding: 0;
    }
    .section,
    .section-hero,
    .comparison-card {
      box-shadow: none;
      break-inside: avoid;
    }
  }
`;

export const generateReportHTML = ({
  reportData,
  userName,
  brief,
}) => {
  const safeBrief = brief || {
    selectedRangeSummary: {
      headline: `Seçili dönemde toplam harcaman ${formatTRY(reportData.totalSpent)}.`,
      comparisonText: '',
      support: '',
      dateRangeLabel: `${formatShortDate(reportData.startDate)} - ${formatShortDate(reportData.endDate)}`,
      metrics: {
        totalSpent: reportData.totalSpent,
        dailyAverage: reportData.totalSpent / 7,
        transactionCount: reportData.transactions.length,
        categoryCount: reportData.categories.length,
        periodDays: 7,
      },
      topCategory: reportData.categories[0]
        ? {
            categoryName: reportData.categories[0].categoryName,
            totalAmount: reportData.categories[0].totalAmount,
          }
        : null,
    },
    selectedComparison: null,
    fixedWeeklyComparison: null,
    fixedMonthlyComparison: null,
    growthDrivers: { categoryDrivers: [], merchantDrivers: [] },
    smallLeaks: { items: [] },
    budgetRiskCategories: [],
    positiveHighlights: [],
    aiSummary: { status: 'pending', text: 'Yorum hazırlanıyor.' },
  };

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Harcama Özeti — ${esc(userName)}</title>
  <meta name="theme-color" content="#2563eb">
  <style>${getCSS()}</style>
</head>
<body>
  <div class="container">
    <section class="section section-hero">
      <div class="eyebrow">HarcamaTakip</div>
      <h1>${esc(userName)} için rapor özeti</h1>
      <p class="lead">${esc(safeBrief.selectedRangeSummary.headline)}</p>
      <p class="support">${esc(safeBrief.selectedRangeSummary.support)}</p>
      <div class="range-chip">${esc(safeBrief.selectedRangeSummary.dateRangeLabel)}</div>
      <div class="metric-grid">
        ${renderMetricCard('Toplam Harcama', formatTRY(safeBrief.selectedRangeSummary.metrics.totalSpent), 'Seçili dönem', 'accent')}
        ${renderMetricCard('Günlük Ortalama', formatTRY(safeBrief.selectedRangeSummary.metrics.dailyAverage), `${safeBrief.selectedRangeSummary.metrics.periodDays} gün`, 'neutral')}
        ${renderMetricCard('İşlem Sayısı', String(safeBrief.selectedRangeSummary.metrics.transactionCount), 'Seçili dönem', 'neutral')}
        ${renderMetricCard('Kategori Sayısı', String(safeBrief.selectedRangeSummary.metrics.categoryCount), 'Aktif kategori', 'neutral')}
      </div>
      ${safeBrief.selectedRangeSummary.topCategory ? `
        <div class="top-category">
          <span>En büyük pay</span>
          <strong>${esc(safeBrief.selectedRangeSummary.topCategory.categoryName)}</strong>
          <em>${esc(formatTRY(safeBrief.selectedRangeSummary.topCategory.totalAmount))}</em>
        </div>
      ` : ''}
    </section>

    ${safeBrief.selectedComparison ? renderComparisonCard(safeBrief.selectedComparison, 'Seçili Dönem Karşılaştırması') : ''}
    ${safeBrief.fixedWeeklyComparison ? renderComparisonCard(safeBrief.fixedWeeklyComparison, 'Son 7 Gün Karşılaştırması') : ''}
    ${safeBrief.fixedMonthlyComparison ? renderComparisonCard(safeBrief.fixedMonthlyComparison, 'Aylık Karşılaştırma') : ''}

    ${renderGrowthDrivers(safeBrief)}
    ${renderSmallLeaks(safeBrief)}
    ${renderBudgetRisk(safeBrief)}
    ${renderPositiveHighlights(safeBrief)}
    ${renderAISummary(safeBrief.aiSummary)}
    ${renderTransactionDetails(reportData)}
  </div>
</body>
</html>`;
};

