/**
 * HTML Report Generator — "Ledger warm paper" weekly email design.
 * Generates a self-contained HTML string, sent inline via Resend.
 * Design reference: design_handoff_weekly_report/reference/weekly-report.html
 */

import { aggregateByPayee } from './reportData.js';
import { isMissingPayee } from './missingPayee.js';
import { generateRuleBasedInsights } from './analyzer.js';

const T = {
  bg: '#F6F5F2',
  surface: '#FFFFFF',
  sunken: '#EFEDE7',
  hairline: 'rgba(17,17,17,0.08)',
  ink: '#111111',
  ink2: '#3D3D3D',
  ink3: '#6E6E6E',
  ink4: '#9A9A9A',
  bar: '#D4D1C8',
  pos: '#1B5E4A',
  neg: '#B23A2C',
  warn: '#B7842A',
  accent: '#176B5B',
  ctaBg: '#111111',
  ctaText: '#F3F1EC',
};

const CARD_SHADOW = '0 2px 14px rgba(0,0,0,0.04), 0 0 0 0.5px rgba(0,0,0,0.04)';

// docs/design-system/01-colors.md — MUTED_PALETTE, also used by DesktopLedgerLayout.tsx.
const MUTED_PALETTE = ['#7C8C74', '#B07A6B', '#8C7A9A', '#C8A36F', '#6B8C94', '#9A8476', '#7689A8', '#A8856B', '#748C84', '#9A7A7A', '#8C9474', '#6B7A8C'];

const FONT_UI = `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif`;
const FONT_MONO = `'JetBrains Mono', 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace`;
const FONT_SERIF = `'Instrument Serif', Georgia, 'Times New Roman', serif`;

const DAY_LABELS = ['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'];
const DAY_NAMES_FULL = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const MONTH_NAMES = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const MONTH_ABBR = ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'];

const esc = (str) => String(str ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const nf0 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const formatTRY = (amount, currencySymbol = '₺') => `${currencySymbol}${nf0.format(Math.round(amount || 0))}`;

// Trend arrows/percent always use one decimal (matches design reference throughout).
const formatPct1 = (value) => `${value > 0 ? '▲' : value < 0 ? '▼' : '→'} ${Math.abs(value).toFixed(1)}%`;

const hexToRgba = (hex, alpha) => {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${Math.round(alpha * 1000) / 1000})`;
};

const parseISODate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const formatWeekRangeCompact = (startStr, endStr) => {
  const start = parseISODate(startStr);
  const end = parseISODate(endStr);
  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${MONTH_NAMES[end.getMonth()]} ${end.getFullYear()}`;
  }
  const startLabel = `${start.getDate()} ${MONTH_NAMES[start.getMonth()].slice(0, 3)}`;
  const endLabel = `${end.getDate()} ${MONTH_NAMES[end.getMonth()].slice(0, 3)} ${end.getFullYear()}`;
  return start.getFullYear() === end.getFullYear() ? `${startLabel} – ${endLabel}` : `${startLabel} ${start.getFullYear()} – ${endLabel}`;
};

/**
 * Spending rows only, mirrors the filter used by aggregateByCategory/aggregateByPayee.
 * Bucketed Monday-first (Turkey week), since YNAB/JS Date.getDay() is Sunday-first —
 * skipping this reindex shifts every bar by one day silently.
 */
const computeDayOfWeekStats = (transactions) => {
  const totals = new Array(7).fill(0);
  for (const t of transactions) {
    if (t.amount >= 0 || t.category_name === 'Split' || t.transfer_account_id || t.deleted) continue;
    const jsDay = parseISODate(t.date).getDay(); // 0=Sun..6=Sat
    const mondayIndex = (jsDay + 6) % 7; // 0=Mon..6=Sun
    totals[mondayIndex] += Math.abs(t.amount) / 1000;
  }
  return totals;
};

const busiestDayLabel = (stats) => {
  let peakIndex = -1;
  let peakVal = 0;
  stats.forEach((v, i) => { if (v > peakVal) { peakVal = v; peakIndex = i; } });
  return peakIndex >= 0 ? DAY_NAMES_FULL[peakIndex] : '—';
};

const buildHeroSentence = (brief, totalSpent, currencySymbol) => {
  const drivers = (brief.growthDrivers?.categoryDrivers || []);
  const amountSpan = `<span style="font-family:${FONT_MONO}; font-weight:700; font-size:27px; letter-spacing:-0.5px;">${formatTRY(totalSpent, currencySymbol)}</span>`;
  if (drivers.length >= 2) {
    return `${esc(drivers[0].label)} ve ${esc(drivers[1].label)} kategorilerindeki artışlar öne çıktı — toplam ${amountSpan}.`;
  }
  if (drivers.length === 1) {
    return `${esc(drivers[0].label)} kategorisindeki artış öne çıktı — toplam ${amountSpan}.`;
  }
  const change = brief.selectedComparison?.overallChange;
  if (change !== null && change !== undefined && change < 0) {
    return `Bu hafta harcamalar geriledi — toplam ${amountSpan}.`;
  }
  return `Bu hafta toplam ${amountSpan} harcandı.`;
};

const renderTrendPill = (changePercent) => {
  if (changePercent === null || changePercent === undefined) return '';
  const tone = changePercent > 0 ? T.neg : changePercent < 0 ? T.accent : T.ink3;
  return `<div style="background:${hexToRgba(tone, 0.13)}; color:${tone}; border-radius:999px; padding:5px 11px; font-family:${FONT_MONO}; font-size:11px; font-weight:700; letter-spacing:0.4px; white-space:nowrap;">${formatPct1(changePercent)}</div>`;
};

const renderHeroCard = (userName, reportData, brief) => {
  const currencySymbol = reportData.currencySymbol || '₺';
  const summary = brief.selectedRangeSummary;
  const comparison = brief.selectedComparison;
  const sentence = buildHeroSentence(brief, summary.metrics.totalSpent, currencySymbol);
  const dayStats = computeDayOfWeekStats(reportData.transactions);

  return `
  <div style="background:${T.surface}; border-radius:24px; padding:24px 22px; box-shadow:${CARD_SHADOW};">
    <div style="font-family:${FONT_UI}; font-size:10px; font-weight:600; letter-spacing:0.5px; text-transform:uppercase; color:${T.ink3};">${esc(userName)} · geçen hafta</div>
    <div style="font-family:${FONT_SERIF}; font-size:31px; line-height:1.24; color:${T.ink}; margin-top:12px;">${sentence}</div>
    <div style="display:flex; align-items:center; gap:10px; margin-top:18px; flex-wrap:wrap;">
      ${renderTrendPill(comparison.overallChange)}
      <div style="font-family:${FONT_MONO}; font-size:11px; font-weight:500; color:${T.ink3};">önceki hafta ${formatTRY(comparison.previousTotal, currencySymbol)} · ${comparison.differenceAmount >= 0 ? '+' : '−'}${formatTRY(Math.abs(comparison.differenceAmount), currencySymbol)}</div>
    </div>
    <div style="margin-top:20px; padding-top:16px; border-top:0.5px solid ${T.hairline}; display:flex; gap:26px; flex-wrap:wrap;">
      <div><div style="font-family:${FONT_UI}; font-size:10px; font-weight:600; letter-spacing:0.5px; text-transform:uppercase; color:${T.ink4};">Günlük ort.</div><div style="font-family:${FONT_MONO}; font-size:15px; font-weight:700; color:${T.ink}; margin-top:4px; font-variant-numeric:tabular-nums;">${formatTRY(summary.metrics.dailyAverage, currencySymbol)}</div></div>
      <div><div style="font-family:${FONT_UI}; font-size:10px; font-weight:600; letter-spacing:0.5px; text-transform:uppercase; color:${T.ink4};">İşlem</div><div style="font-family:${FONT_MONO}; font-size:15px; font-weight:700; color:${T.ink}; margin-top:4px; font-variant-numeric:tabular-nums;">${summary.metrics.transactionCount}</div></div>
      <div><div style="font-family:${FONT_UI}; font-size:10px; font-weight:600; letter-spacing:0.5px; text-transform:uppercase; color:${T.ink4};">En yoğun gün</div><div style="font-family:${FONT_UI}; font-size:15px; font-weight:700; color:${T.ink}; margin-top:4px;">${esc(busiestDayLabel(dayStats))}</div></div>
    </div>
  </div>
  `;
};

const renderDayBars = (stats, currencySymbol) => {
  const max = Math.max(...stats, 1);
  let peakIndex = -1;
  stats.forEach((v, i) => { if (peakIndex === -1 || v > stats[peakIndex]) peakIndex = i; });

  const bars = stats.map((amount, i) => {
    const isPeak = i === peakIndex && amount > 0;
    const heightPx = amount > 0 ? Math.round((amount / max) * 88) + 4 : 4;
    const barColor = isPeak ? T.accent : hexToRgba(T.accent, 0.35 + (amount / max) * 0.65);
    return `
      <div style="display:flex; flex-direction:column; align-items:center; gap:8px;">
        <div style="width:100%; height:${heightPx}px; border-radius:4px; background:${barColor};"></div>
        <div style="font-family:${FONT_UI}; font-size:10px; font-weight:${isPeak ? 700 : 600}; letter-spacing:0.3px; color:${isPeak ? T.ink : T.ink3};">${DAY_LABELS[i]}</div>
        <div style="font-family:${FONT_MONO}; font-size:10px; font-weight:${isPeak ? 700 : 500}; color:${isPeak ? T.ink : T.ink4};">${formatTRY(amount, currencySymbol)}</div>
      </div>
    `;
  }).join('');

  return `
  <div style="background:${T.surface}; border-radius:20px; padding:22px; box-shadow:${CARD_SHADOW};">
    <div style="font-family:${FONT_UI}; font-size:10px; font-weight:600; letter-spacing:0.5px; text-transform:uppercase; color:${T.ink3};">Günlere göre</div>
    <div style="display:grid; grid-template-columns:repeat(7,1fr); gap:6px; align-items:end; margin-top:16px;">${bars}</div>
  </div>
  `;
};

const renderCategoryRow = (cat, index, maxAmount, trendMap, riskMap, isLast, currencySymbol) => {
  const color = MUTED_PALETTE[index % MUTED_PALETTE.length];
  const initials = esc((cat.categoryName || '').slice(0, 2));
  const widthPct = maxAmount > 0 ? Math.max(2, (cat.totalAmount / maxAmount) * 100) : 0;
  const trend = trendMap.get(cat.categoryId);
  const risk = riskMap.get(cat.categoryId);
  const barColor = risk?.riskLevel === 'high' ? T.neg : color;
  const trendHtml = trend && trend.changePercent !== null
    ? `<div style="font-family:${FONT_MONO}; font-size:10px; font-weight:700; color:${trend.direction === 'up' ? T.neg : trend.direction === 'down' ? T.accent : T.ink3}; letter-spacing:0.3px; white-space:nowrap;">${formatPct1(trend.changePercent)}</div>`
    : '';

  return `
    <div style="display:flex; align-items:center; gap:12px; padding:16px 0; ${isLast ? '' : `border-bottom:0.5px solid ${T.hairline};`}">
      <div style="width:40px; height:40px; border-radius:12px; background:${hexToRgba(color, 0.13)}; color:${color}; font-family:${FONT_UI}; font-size:15px; font-weight:800; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${initials}</div>
      <div style="flex:1; display:flex; flex-direction:column; gap:6px; min-width:0;">
        <div style="display:flex; justify-content:space-between; align-items:baseline; gap:10px;">
          <div style="font-family:${FONT_UI}; font-size:15px; font-weight:700; color:${T.ink};">${esc(cat.categoryName)}</div>
          <div style="font-family:${FONT_MONO}; font-size:15px; font-weight:700; color:${T.ink}; font-variant-numeric:tabular-nums;">${formatTRY(cat.totalAmount, currencySymbol)}</div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
          <div style="flex:1; height:3px; border-radius:2px; background:${T.sunken};"><div style="width:${widthPct.toFixed(1)}%; height:3px; border-radius:2px; background:${barColor};"></div></div>
          ${trendHtml}
        </div>
      </div>
    </div>
  `;
};

const renderCategoriesCard = (reportData, brief) => {
  const currencySymbol = reportData.currencySymbol || '₺';
  const categories = reportData.categories;
  const top = categories.slice(0, 5);
  const rest = categories.slice(5);
  const restTotal = rest.reduce((sum, c) => sum + c.totalAmount, 0);
  const maxAmount = top[0]?.totalAmount || 0;
  const trendMap = new Map((brief.selectedComparison.categoryChanges || []).map((c) => [c.categoryId, c]));
  const riskMap = new Map((brief.budgetRiskCategories || []).map((r) => [r.categoryId, r]));

  const rows = top.map((cat, i) => renderCategoryRow(cat, i, maxAmount, trendMap, riskMap, i === top.length - 1 && rest.length === 0, currencySymbol)).join('');
  const restRow = rest.length > 0
    ? `<div style="display:flex; justify-content:space-between; align-items:baseline; padding:14px 0 18px; border-top:0.5px solid ${T.hairline};"><div style="font-family:${FONT_UI}; font-size:13px; font-weight:500; color:${T.ink3};">Diğer ${rest.length} kategori</div><div style="font-family:${FONT_MONO}; font-size:13px; font-weight:500; color:${T.ink3};">${formatTRY(restTotal, currencySymbol)}</div></div>`
    : '';

  return `
  <div style="background:${T.surface}; border-radius:20px; padding:22px 22px 8px; box-shadow:${CARD_SHADOW};">
    <div style="display:flex; align-items:baseline; justify-content:space-between;">
      <div style="font-family:${FONT_UI}; font-size:18px; font-weight:800; letter-spacing:-0.2px; color:${T.ink};">Kategoriler</div>
      <div style="font-family:${FONT_MONO}; font-size:10px; font-weight:500; color:${T.ink4};">${categories.length} kategori</div>
    </div>
    ${rows}
    ${restRow}
  </div>
  `;
};

const renderPayeeRow = (payee, index, isLast, currencySymbol) => {
  const idx = String(index + 1).padStart(2, '0');
  const categoryName = payee.transactions?.[0]?.category_name || 'Kategorisiz';
  return `
    <div style="display:flex; align-items:center; gap:14px; padding:${isLast ? '14px 0 20px' : '14px 0'}; ${isLast ? '' : `border-bottom:0.5px solid ${T.hairline};`}">
      <div style="font-family:${FONT_MONO}; font-size:10px; font-weight:700; color:${T.ink4}; width:16px;">${idx}</div>
      <div style="flex:1; min-width:0;">
        <div style="font-family:${FONT_UI}; font-size:14px; font-weight:700; color:${T.ink};">${esc(payee.payeeName)}</div>
        <div style="font-family:${FONT_MONO}; font-size:10px; font-weight:500; color:${T.ink4}; margin-top:2px; text-transform:uppercase;">${esc(categoryName)} · ${payee.transactionCount} İŞLEM</div>
      </div>
      <div style="font-family:${FONT_MONO}; font-size:15px; font-weight:700; color:${T.ink}; font-variant-numeric:tabular-nums;">${formatTRY(payee.totalAmount, currencySymbol)}</div>
    </div>
  `;
};

const renderPayeesCard = (reportData) => {
  const currencySymbol = reportData.currencySymbol || '₺';
  const eligibleTx = reportData.transactions.filter((t) => !isMissingPayee(t));
  const payees = aggregateByPayee(eligibleTx).slice(0, 5);
  if (payees.length === 0) return '';

  const rows = payees.map((p, i) => renderPayeeRow(p, i, i === payees.length - 1, currencySymbol)).join('');
  return `
  <div style="background:${T.surface}; border-radius:20px; padding:22px 22px 10px; box-shadow:${CARD_SHADOW};">
    <div style="font-family:${FONT_UI}; font-size:18px; font-weight:800; letter-spacing:-0.2px; color:${T.ink};">En çok harcanan yerler</div>
    ${rows}
  </div>
  `;
};

const renderSectionDivider = (label) => `<div style="padding:20px 4px 8px; font-family:${FONT_UI}; font-size:10px; font-weight:600; letter-spacing:0.5px; text-transform:uppercase; color:${T.ink3};">${esc(label)}</div>`;

const renderMonthSegmentBar = (daysElapsed, daysInMonth) => {
  const bars = [];
  for (let i = 0; i < daysInMonth; i++) {
    if (i < daysElapsed) {
      const alpha = daysElapsed > 1 ? 0.40 + (i / (daysElapsed - 1)) * 0.58 : 0.98;
      bars.push(`<div style="flex:1; height:26px; border-radius:3px; background:${hexToRgba(T.accent, alpha)};"></div>`);
    } else {
      bars.push(`<div style="flex:1; height:26px; border-radius:3px; background:${T.sunken};"></div>`);
    }
  }
  return `<div style="display:flex; gap:2px; margin-top:20px; align-items:flex-end;">${bars.join('')}</div>`;
};

const budgetFillColor = (ratio) => (ratio > 1 ? T.neg : ratio >= 0.85 ? T.warn : T.accent);

const renderMonthBudgetBlock = (monthlyBudget, currencySymbol) => {
  if (!monthlyBudget) return '';
  const ratio = monthlyBudget.usageRatio;
  const pct = Math.round(ratio * 100);
  const color = budgetFillColor(ratio);
  const fillWidth = Math.min(100, Math.max(2, ratio * 100));
  const explanation = monthlyBudget.remainingAmount >= 0
    ? `Bütçenin <span style="font-family:${FONT_MONO}; font-weight:700; color:${color};">%${pct}</span>'i kullanıldı — bütçede ${formatTRY(monthlyBudget.remainingAmount, currencySymbol)} kaldı.`
    : `Bütçenin <span style="font-family:${FONT_MONO}; font-weight:700; color:${color};">%${pct}</span>'i kullanıldı — bütçe ${formatTRY(Math.abs(monthlyBudget.remainingAmount), currencySymbol)} aşıldı.`;

  return `
    <div style="margin-top:20px; padding-top:18px; border-top:0.5px solid ${T.hairline};">
      <div style="display:flex; justify-content:space-between; align-items:baseline;">
        <div style="font-family:${FONT_UI}; font-size:13px; font-weight:700; color:${T.ink};">Aylık bütçe</div>
        <div style="font-family:${FONT_MONO}; font-size:13px; font-weight:700; color:${T.ink}; font-variant-numeric:tabular-nums;">${formatTRY(monthlyBudget.spentAmount, currencySymbol)} / ${formatTRY(monthlyBudget.budgetedAmount, currencySymbol)}</div>
      </div>
      <div style="height:4px; border-radius:2px; background:${T.bar}; margin-top:10px;"><div style="width:${fillWidth.toFixed(1)}%; height:4px; border-radius:2px; background:${color};"></div></div>
      <div style="font-family:${FONT_UI}; font-size:13px; font-weight:500; color:${T.ink2}; margin-top:10px; line-height:1.45;">${explanation}</div>
    </div>
  `;
};

const renderMonthBoxList = (title, items, showSwatch, currencySymbol) => {
  const rows = items.map((item) => `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
      <div style="display:flex; align-items:center; gap:7px; min-width:0;">
        ${showSwatch ? `<span style="width:7px; height:7px; border-radius:2px; background:${item.color}; flex-shrink:0;"></span>` : ''}
        <span style="font-family:${FONT_UI}; font-size:13px; font-weight:600; color:${T.ink};">${esc(item.name)}</span>
      </div>
      <span style="font-family:${FONT_MONO}; font-size:12px; font-weight:700; color:${T.ink};">${formatTRY(item.amount, currencySymbol)}</span>
    </div>
  `).join('');

  return `
    <div style="background:${T.sunken}; border-radius:16px; padding:16px;">
      <div style="font-family:${FONT_UI}; font-size:10px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase; color:${T.ink3};">${esc(title)}</div>
      <div style="display:flex; flex-direction:column; gap:10px; margin-top:12px;">${rows}</div>
    </div>
  `;
};

const renderMonthCard = (reportData, brief) => {
  const currencySymbol = reportData.currencySymbol || '₺';
  const monthly = brief.fixedMonthlyComparison;
  const progress = brief.monthToDate.progress;
  const categoryItems = brief.monthToDate.topCategories.map((c, i) => ({ name: c.categoryName, amount: c.totalAmount, color: MUTED_PALETTE[i % MUTED_PALETTE.length] }));
  const payeeItems = brief.monthToDate.topPayees.map((p) => ({ name: p.payeeName, amount: p.totalAmount }));

  return `
  <div style="background:${T.surface}; border-radius:24px; padding:24px 22px; box-shadow:${CARD_SHADOW};">
    <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:14px;">
      <div>
        <div style="font-family:${FONT_UI}; font-size:12px; font-weight:600; color:${T.ink3};">Bu Ay Harcanan</div>
        <div style="font-family:${FONT_MONO}; font-size:40px; font-weight:700; color:${T.ink}; letter-spacing:-1px; margin-top:6px; font-variant-numeric:tabular-nums;">${formatTRY(monthly.currentTotal, currencySymbol)}</div>
      </div>
      ${renderTrendPill(monthly.overallChange)}
    </div>
    ${renderMonthSegmentBar(progress.daysElapsed, progress.daysInMonth)}
    <div style="display:flex; justify-content:space-between; margin-top:8px; font-family:${FONT_MONO}; font-size:11px; font-weight:500; color:${T.ink3};">
      <div>${progress.daysElapsed}/${progress.daysInMonth} gün</div>
      <div>${formatTRY(progress.dailyAverage, currencySymbol)}/gün</div>
    </div>
    ${renderMonthBudgetBlock(brief.monthlyBudget, currencySymbol)}
    ${(categoryItems.length > 0 || payeeItems.length > 0) ? `
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:20px;">
      ${renderMonthBoxList('Ayın kategorileri', categoryItems, true, currencySymbol)}
      ${renderMonthBoxList('Ayın yerleri', payeeItems, false, currencySymbol)}
    </div>
    ` : ''}
  </div>
  `;
};

const renderYtdCard = (ytd, currencySymbol) => {
  if (!ytd || !ytd.monthly || ytd.monthly.length === 0) return '';
  const maxVal = Math.max(1, ...ytd.monthly.flatMap((m) => [m.currentAmount, m.previousAmount]));
  const cols = ytd.monthly.map((m) => {
    const prevH = Math.max(0, Math.round((m.previousAmount / maxVal) * 100));
    const curH = Math.max(0, Math.round((m.currentAmount / maxVal) * 100));
    return `<div style="display:flex; gap:2px; align-items:end; height:100%;"><div style="flex:1; height:${prevH}%; border-radius:3px 3px 0 0; background:${T.bar};"></div><div style="flex:1; height:${curH}%; border-radius:3px 3px 0 0; background:${T.accent};"></div></div>`;
  }).join('');
  const labels = ytd.monthly.map((m) => `<div>${MONTH_ABBR[m.monthIndex]}</div>`).join('');
  const currentYear = new Date().getFullYear();

  return `
  <div style="background:${T.surface}; border-radius:20px; padding:22px; box-shadow:${CARD_SHADOW};">
    <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:14px;">
      <div>
        <div style="font-family:${FONT_MONO}; font-size:28px; font-weight:700; color:${T.ink}; letter-spacing:-0.7px; font-variant-numeric:tabular-nums;">${formatTRY(ytd.currentTotal, currencySymbol)}</div>
        <div style="font-family:${FONT_MONO}; font-size:11px; font-weight:500; color:${T.ink3}; margin-top:6px;">${currentYear - 1} aynı dönem ${formatTRY(ytd.previousTotal, currencySymbol)}</div>
      </div>
      ${renderTrendPill(ytd.overallChange)}
    </div>
    <div style="display:grid; grid-template-columns:repeat(${ytd.monthly.length},1fr); gap:7px; align-items:end; height:110px; margin-top:24px;">${cols}</div>
    <div style="display:grid; grid-template-columns:repeat(${ytd.monthly.length},1fr); gap:7px; margin-top:9px; padding-top:9px; border-top:0.5px solid ${T.hairline}; font-family:${FONT_UI}; font-size:10px; font-weight:600; letter-spacing:0.4px; color:${T.ink4}; text-align:center;">${labels}</div>
    <div style="display:flex; gap:16px; margin-top:14px; font-family:${FONT_UI}; font-size:11px; font-weight:600; color:${T.ink3};">
      <div style="display:flex; align-items:center; gap:6px;"><span style="width:8px; height:8px; border-radius:2px; background:${T.bar}; display:inline-block;"></span>${currentYear - 1}</div>
      <div style="display:flex; align-items:center; gap:6px;"><span style="width:8px; height:8px; border-radius:2px; background:${T.accent}; display:inline-block;"></span>${currentYear}</div>
    </div>
  </div>
  `;
};

const INSIGHT_TYPE_META = {
  success: { label: 'OLUMLU DEĞİŞİM', color: T.pos, icon: '✓' },
  warning: { label: 'DİKKAT', color: T.warn, icon: '!' },
  info: { label: 'DESEN', color: T.accent, icon: '~' },
};

const renderInsightCards = (reportData, brief) => {
  const insights = generateRuleBasedInsights(reportData, brief.fixedWeeklyComparison, brief.fixedMonthlyComparison, brief.ytdComparison).slice(0, 2);
  if (insights.length === 0) return '';

  return insights.map((insight) => {
    const meta = INSIGHT_TYPE_META[insight.type] || INSIGHT_TYPE_META.info;
    return `
    <div style="background:${T.surface}; border-radius:20px; padding:22px; margin-top:12px; box-shadow:${CARD_SHADOW}; display:flex; gap:12px; align-items:flex-start;">
      <div style="width:36px; height:36px; border-radius:12px; background:${hexToRgba(meta.color, 0.13)}; color:${meta.color}; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-family:${FONT_MONO}; font-size:16px; font-weight:700;">${meta.icon}</div>
      <div style="flex:1; min-width:0;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <div style="background:${hexToRgba(meta.color, 0.13)}; color:${meta.color}; border-radius:999px; padding:2px 7px; font-family:${FONT_MONO}; font-size:9px; font-weight:800; letter-spacing:0.6px;">${meta.label}</div>
          <div style="font-family:${FONT_UI}; font-size:15px; font-weight:700; color:${T.ink};">${esc(insight.title)}</div>
        </div>
        <div style="font-family:${FONT_UI}; font-size:13.5px; font-weight:500; color:${T.ink2}; line-height:1.5; margin-top:8px;">${esc(insight.description)}</div>
      </div>
    </div>
    `;
  }).join('');
};

const renderCTA = (appUrl) => `
  <div style="background:${T.ctaBg}; border-radius:20px; padding:24px 22px; margin-top:8px; display:flex; flex-direction:column; gap:16px;">
    <div style="font-family:${FONT_SERIF}; font-size:22px; line-height:1.32; color:${T.ctaText};">İşlem detayları, kategori kırılımları ve önümüzdeki ödemeler uygulamada.</div>
    <a href="${esc(appUrl)}" style="background:${T.accent}; color:#FFFFFF; border-radius:12px; padding:14px 22px; font-family:${FONT_UI}; font-size:15px; font-weight:700; text-align:center; display:block; text-decoration:none;">Harcama'yı aç</a>
  </div>
`;

const renderFooter = () => `
  <div style="text-align:center; padding:16px 20px 0; font-family:${FONT_UI}; font-size:11px; font-weight:500; color:${T.ink4}; line-height:1.7;">
    Her Pazartesi sabahı otomatik gönderilir.<br />
    <span style="color:${T.ink3}; text-decoration:underline;">Sıklığı değiştir</span> · <span style="color:${T.ink3}; text-decoration:underline;">Aboneliği durdur</span>
  </div>
`;

export const generateReportHTML = ({ reportData, userName, brief }) => {
  const appUrl = process.env.APP_URL || '#';
  const currencySymbol = reportData.currencySymbol || '₺';
  const headerRight = `Haftalık Özet · ${formatWeekRangeCompact(reportData.startDate, reportData.endDate)}`;
  const monthLabel = `${MONTH_NAMES[parseISODate(reportData.endDate).getMonth()]} ayı`;

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Harcama Özeti — ${esc(userName)}</title>
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700;800&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
  <style>
    body { margin: 0; background: ${T.bg}; -webkit-font-smoothing: antialiased; }
    a { color: ${T.accent}; }
  </style>
</head>
<body>
  <div style="background:${T.bg}; padding:26px 14px 60px; font-family:${FONT_UI};">
    <div style="max-width:600px; margin:0 auto; display:flex; flex-direction:column; gap:8px;">

      <div style="display:flex; align-items:center; justify-content:space-between; padding:0 4px 10px;">
        <div style="font-family:${FONT_UI}; font-size:20px; font-weight:800; letter-spacing:-0.3px; color:${T.ink};">Harcama</div>
        <div style="font-family:${FONT_UI}; font-size:10px; font-weight:600; letter-spacing:0.5px; text-transform:uppercase; color:${T.ink3};">${esc(headerRight)}</div>
      </div>

      ${renderHeroCard(userName, reportData, brief)}
      ${renderDayBars(computeDayOfWeekStats(reportData.transactions), currencySymbol)}
      ${reportData.categories.length > 0 ? renderCategoriesCard(reportData, brief) : ''}
      ${renderPayeesCard(reportData)}

      ${renderSectionDivider(monthLabel)}
      ${renderMonthCard(reportData, brief)}

      ${brief.ytdComparison ? `
      ${renderSectionDivider('Yılbaşından bu yana')}
      ${renderYtdCard(brief.ytdComparison, currencySymbol)}
      ` : ''}

      ${renderInsightCards(reportData, brief)}
      ${renderCTA(appUrl)}
      ${renderFooter()}

    </div>
  </div>
</body>
</html>`;
};
