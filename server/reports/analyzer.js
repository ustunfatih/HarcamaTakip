/**
 * Comparison logic and insight generation for weekly reports.
 * Produces rule-based insights and optionally Gemini AI summaries.
 */

import { aggregateByCategory, fetchTransactions } from './reportData.js';

/**
 * Format currency in TRY.
 */
const formatTRY = (amount) => {
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return `₺${formatted}`;
};

/**
 * Compute comparison between two sets of categories.
 * Returns per-category changes and overall change.
 */
export const compareCategories = (currentCategories, previousCategories) => {
  const currentTotal = currentCategories.reduce((s, c) => s + c.totalAmount, 0);
  const previousTotal = previousCategories.reduce((s, c) => s + c.totalAmount, 0);

  const prevMap = {};
  for (const c of previousCategories) {
    prevMap[c.categoryName] = c.totalAmount;
  }

  const categoryChanges = currentCategories.map(c => {
    const prevAmount = prevMap[c.categoryName] || 0;
    const change = prevAmount > 0 ? ((c.totalAmount - prevAmount) / prevAmount) * 100 : null;
    return {
      categoryName: c.categoryName,
      currentAmount: c.totalAmount,
      previousAmount: prevAmount,
      changePercent: change,
      direction: change === null ? 'new' : change > 0 ? 'up' : change < 0 ? 'down' : 'same',
    };
  });

  const overallChange = previousTotal > 0
    ? ((currentTotal - previousTotal) / previousTotal) * 100
    : null;

  return {
    currentTotal,
    previousTotal,
    overallChange,
    categoryChanges: categoryChanges.sort((a, b) => Math.abs(b.changePercent || 0) - Math.abs(a.changePercent || 0)),
  };
};

/**
 * Fetch and compare current period with a comparison period.
 */
export const buildComparison = async (budgetId, flagFilter, currentRange, comparisonRange) => {
  const [currentTx, prevTx] = await Promise.all([
    fetchTransactions(budgetId, currentRange.start, currentRange.end, flagFilter),
    fetchTransactions(budgetId, comparisonRange.start, comparisonRange.end, flagFilter),
  ]);

  const currentCats = aggregateByCategory(currentTx);
  const prevCats = aggregateByCategory(prevTx);

  return compareCategories(currentCats, prevCats);
};

/**
 * Generate rule-based insights from report data and comparisons.
 */
export const generateRuleBasedInsights = (reportData, weekComparison, monthComparison, ytdComparison) => {
  const insights = [];
  const { categories, totalSpent } = reportData;

  if (categories.length === 0) {
    insights.push({
      type: 'info',
      title: 'Harcama Yok',
      description: 'Bu hafta herhangi bir harcama kaydedilmedi.',
    });
    return insights;
  }

  // 1. Week-over-week overall change
  if (weekComparison && weekComparison.overallChange !== null) {
    const pct = weekComparison.overallChange;
    const direction = pct > 0 ? 'arttı' : 'azaldı';
    const icon = pct > 0 ? '📈' : '📉';
    insights.push({
      type: pct > 10 ? 'warning' : pct < -10 ? 'success' : 'info',
      title: `Haftalık Değişim: %${Math.abs(pct).toFixed(0)} ${direction}`,
      description: `Geçen haftaya göre toplam harcama ${formatTRY(weekComparison.previousTotal)} → ${formatTRY(weekComparison.currentTotal)}. ${icon}`,
    });
  }

  // 2. Categories with >20% increase week-over-week
  if (weekComparison) {
    const spikes = weekComparison.categoryChanges.filter(
      c => c.changePercent !== null && c.changePercent > 20 && c.previousAmount > 0
    );
    for (const spike of spikes.slice(0, 3)) {
      insights.push({
        type: 'warning',
        title: `${spike.categoryName}: %${spike.changePercent.toFixed(0)} Artış`,
        description: `${spike.categoryName} kategorisinde harcama ${formatTRY(spike.previousAmount)} → ${formatTRY(spike.currentAmount)} çıktı.`,
      });
    }
  }

  // 3. Categories with significant decrease (saving opportunities)
  if (weekComparison) {
    const drops = weekComparison.categoryChanges.filter(
      c => c.changePercent !== null && c.changePercent < -20 && c.previousAmount > 0
    );
    for (const drop of drops.slice(0, 2)) {
      insights.push({
        type: 'success',
        title: `${drop.categoryName}: %${Math.abs(drop.changePercent).toFixed(0)} Tasarruf`,
        description: `${drop.categoryName} kategorisinde harcama ${formatTRY(drop.previousAmount)} → ${formatTRY(drop.currentAmount)} düştü. Harika!`,
      });
    }
  }

  // 4. Largest single transaction of the week
  const allTx = categories.flatMap(c => c.transactions);
  const largestTx = allTx
    .filter(t => t.amount < 0)
    .sort((a, b) => a.amount - b.amount)[0]; // most negative = largest spending

  if (largestTx) {
    const amount = Math.abs(largestTx.amount) / 1000;
    const pctOfTotal = (amount / totalSpent) * 100;
    if (pctOfTotal > 15) {
      insights.push({
        type: 'info',
        title: `En Büyük Harcama: ${formatTRY(amount)}`,
        description: `${largestTx.payee_name || 'Bilinmeyen'} — toplam harcamanın %${pctOfTotal.toFixed(0)}'unu oluşturuyor.`,
      });
    }
  }

  // 5. Top spending category
  if (categories.length > 0) {
    const top = categories[0];
    const pct = (top.totalAmount / totalSpent) * 100;
    insights.push({
      type: 'info',
      title: `En Çok Harcama: ${top.categoryName}`,
      description: `${top.categoryName} kategorisi ${formatTRY(top.totalAmount)} ile toplam harcamanın %${pct.toFixed(0)}'unu oluşturuyor.`,
    });
  }

  // 6. YTD comparison
  if (ytdComparison && ytdComparison.overallChange !== null) {
    const pct = ytdComparison.overallChange;
    const direction = pct > 0 ? 'fazla' : 'az';
    insights.push({
      type: pct > 15 ? 'warning' : pct < -15 ? 'success' : 'info',
      title: `Yıllık Karşılaştırma: %${Math.abs(pct).toFixed(0)} ${direction}`,
      description: `Yılbaşından bugüne harcama geçen yılın aynı dönemine göre %${Math.abs(pct).toFixed(0)} ${direction}.`,
    });
  }

  // 7. Monthly comparison
  if (monthComparison && monthComparison.overallChange !== null) {
    const pct = monthComparison.overallChange;
    const direction = pct > 0 ? 'artış' : 'düşüş';
    insights.push({
      type: pct > 20 ? 'warning' : 'info',
      title: `Aylık Trend: %${Math.abs(pct).toFixed(0)} ${direction}`,
      description: `Bu ayın aynı dönemine göre geçen aya kıyasla %${Math.abs(pct).toFixed(0)} ${direction} var.`,
    });
  }

  return insights;
};

/**
 * Generate Gemini AI summary (best-effort).
 * Falls back gracefully if Gemini is unavailable.
 */
export const generateGeminiSummary = async (reportData, insights) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const categoryBreakdown = reportData.categories
      .slice(0, 10)
      .map(c => `- ${c.categoryName}: ₺${c.totalAmount.toFixed(0)}`)
      .join('\n');

    const insightSummary = insights
      .slice(0, 5)
      .map(i => `- ${i.title}: ${i.description}`)
      .join('\n');

    const prompt = `Sen bir kişisel finans danışmanısın. Aşağıdaki haftalık harcama verisini analiz et ve Türkçe kısa bir özet yaz (3-4 cümle). Samimi ve yapıcı bir ton kullan. Tasarruf fırsatlarından bahset.

Dönem: ${reportData.startDate} — ${reportData.endDate}
Toplam Harcama: ₺${reportData.totalSpent.toFixed(0)}

Kategori Dağılımı:
${categoryBreakdown}

Öne Çıkan Bulgular:
${insightSummary}

Lütfen kısa, öz ve aksiyon odaklı bir özet yaz.`;

    const result = await Promise.race([
      model.generateContent(prompt),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Gemini timeout')), 15000)),
    ]);

    return result.response.text();
  } catch (error) {
    console.warn('[Reports] Gemini AI summary failed (non-critical):', error.message);
    return null;
  }
};
