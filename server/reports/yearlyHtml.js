/**
 * Yearly family report — one shared, Wrapped-style HTML page (Phase 4).
 * Standalone template: inline CSS, no external assets, one stat per section.
 */
const esc = (str) => String(str ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const formatMoney = (amount, currencySymbol) => `${currencySymbol}${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(amount || 0)}`;

const MONTH_NAMES_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const formatMonth = (monthKey) => {
  if (!monthKey) return '—';
  const [, m] = monthKey.split('-').map(Number);
  return MONTH_NAMES_TR[m - 1];
};
const formatShortDate = (dateStr) => {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(new Date(y, m - 1, d));
};

const CSS = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: linear-gradient(180deg, #120B1F 0%, #1B1030 60%, #0B0B0C 100%);
    color: #F5F5F5;
    font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif;
  }
  .container { max-width: 560px; margin: 0 auto; padding: 0 0 60px; }
  .scroll-section { padding: 56px 24px; border-bottom: 1px solid rgba(255,255,255,0.06); }
  .eyebrow { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #C9A6FF; margin: 0 0 10px; }
  .display { font-family: "JetBrains Mono", monospace; font-size: 40px; font-weight: 700; margin: 0 0 8px; line-height: 1.1; }
  .display-lg { font-size: 52px; }
  .sub { font-size: 15px; color: #B8B0C8; margin: 0; line-height: 1.5; }
  .person-card { margin-top: 36px; padding-top: 28px; border-top: 1px solid rgba(255,255,255,0.08); }
  .person-name { font-size: 22px; font-weight: 800; margin: 0 0 14px; }
  .stat-row { display: flex; justify-content: space-between; padding: 9px 0; border-bottom: 0.5px solid rgba(255,255,255,0.06); font-size: 14px; }
  .stat-label { color: #9A93AC; }
  .stat-value { font-family: "JetBrains Mono", monospace; font-weight: 700; }
  .blurb { margin-top: 14px; padding: 14px 16px; border-radius: 14px; background: rgba(255,255,255,0.05); font-size: 13px; line-height: 1.6; color: #D8D2E8; }
  .bar-row { display: flex; align-items: center; gap: 10px; margin: 10px 0; }
  .bar-label { width: 90px; flex-shrink: 0; font-size: 13px; font-weight: 700; }
  .bar-track { flex: 1; height: 10px; border-radius: 5px; background: rgba(255,255,255,0.08); overflow: hidden; }
  .bar-fill { height: 100%; background: linear-gradient(90deg, #C9A6FF, #7FD9FF); }
  .bar-pct { width: 44px; text-align: right; font-family: "JetBrains Mono", monospace; font-size: 12px; color: #9A93AC; }
  .footer { text-align: center; padding: 40px 24px; font-size: 12px; color: #6E6E76; }
`;

const renderHero = (stats, currencySymbol) => `
  <section class="scroll-section" style="text-align:center; padding-top: 72px;">
    <p class="eyebrow">${esc(stats.year)} Aile Raporu</p>
    <p class="display display-lg">${esc(formatMoney(stats.family.totalSpent, currencySymbol))}</p>
    <p class="sub">Ailece bir yılda harcanan toplam tutar</p>
  </section>
`;

const renderPeakMonth = (stats, currencySymbol) => `
  <section class="scroll-section" style="text-align:center;">
    <p class="eyebrow">Yılın En Pahalı Ayı</p>
    <p class="display">${esc(formatMonth(stats.family.peakMonth?.month))}</p>
    <p class="sub">${esc(formatMoney(stats.family.peakMonth?.amount, currencySymbol))} · ailece bir arada</p>
  </section>
`;

const renderCommonFavorite = (stats, currencySymbol) => {
  if (!stats.family.commonFavorite) return '';
  return `
    <section class="scroll-section" style="text-align:center;">
      <p class="eyebrow">Ortak Favori</p>
      <p class="display">${esc(stats.family.commonFavorite.name)}</p>
      <p class="sub">Herkesin uğradığı yer · birlikte ${esc(formatMoney(stats.family.commonFavorite.totalAmount, currencySymbol))}</p>
    </section>
  `;
};

const renderShares = (stats, users) => `
  <section class="scroll-section">
    <p class="eyebrow">Kim Ne Kadar Harcadı?</p>
    ${users.map((u) => {
      const person = stats.perPerson[u.flag];
      const pct = Math.round((person?.shareOfFamily || 0) * 100);
      return `
        <div class="bar-row">
          <span class="bar-label">${esc(u.name)}</span>
          <span class="bar-track"><span class="bar-fill" style="width:${pct}%"></span></span>
          <span class="bar-pct">%${pct}</span>
        </div>
      `;
    }).join('')}
  </section>
`;

const renderPersonSection = (name, person, blurb, currencySymbol) => `
  <section class="scroll-section">
    <p class="eyebrow">${esc(name)} İçin Yılın Özeti</p>
    <p class="display">${esc(formatMoney(person?.totalSpent, currencySymbol))}</p>
    <p class="sub">toplam harcama</p>
    ${blurb ? `<div class="blurb">${esc(blurb)}</div>` : ''}
    <div class="person-card" style="margin-top:20px; padding-top:0; border-top:none;">
      <div class="stat-row"><span class="stat-label">En pahalı ay</span><span class="stat-value">${esc(formatMonth(person?.mostExpensiveMonth?.month))} · ${esc(formatMoney(person?.mostExpensiveMonth?.amount, currencySymbol))}</span></div>
      <div class="stat-row"><span class="stat-label">En sık gidilen yer</span><span class="stat-value">${esc(person?.topPayees?.[0]?.name || '—')} (${person?.topPayees?.[0]?.visits || 0}x)</span></div>
      <div class="stat-row"><span class="stat-label">Öne çıkan kategori</span><span class="stat-value">${esc(person?.signatureCategory?.category || '—')}</span></div>
      <div class="stat-row"><span class="stat-label">En büyük tek harcama</span><span class="stat-value">${esc(formatMoney(person?.largestTransaction?.amount, currencySymbol))} · ${esc(person?.largestTransaction?.payeeName || '—')}</span></div>
      <div class="stat-row"><span class="stat-label">En yoğun gün</span><span class="stat-value">${esc(formatShortDate(person?.busiestDay?.date))} (${person?.busiestDay?.count || 0} işlem)</span></div>
      <div class="stat-row"><span class="stat-label">Farklı satıcı sayısı</span><span class="stat-value">${person?.distinctPayeeCount ?? 0}</span></div>
      <div class="stat-row"><span class="stat-label">En uzun harcamasız süre</span><span class="stat-value">${person?.longestNoSpendStreak ?? 0} gün</span></div>
    </div>
  </section>
`;

export const generateYearlyReportHTML = ({ stats, users, aiBlurbs = {}, currencySymbol = '₺' }) => `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#120B1F">
  <title>${esc(stats.year)} Aile Raporu</title>
  <style>${CSS}</style>
</head>
<body>
  <div class="container">
    ${renderHero(stats, currencySymbol)}
    ${renderPeakMonth(stats, currencySymbol)}
    ${renderShares(stats, users)}
    ${renderCommonFavorite(stats, currencySymbol)}
    ${users.map((u) => renderPersonSection(u.name, stats.perPerson[u.flag], aiBlurbs[u.flag], currencySymbol)).join('')}
    <p class="footer">HarcamaTakip · ${esc(stats.year)} Aile Raporu</p>
  </div>
</body>
</html>`;
