/**
 * Comparison logic and insight generation for weekly reports.
 * Produces rule-based insights and optionally Gemini AI summaries.
 */

import { aggregateByCategory, fetchTransactions } from './reportData.js';

/**
 * Format currency in TRY.
 */
const formatTRY = (amount, symbol = '₺') => {
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return `${symbol}${formatted}`;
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
    prevMap[c.categoryId || c.categoryName] = c.totalAmount;
    prevMap[c.categoryName] = c.totalAmount;
  }

  const categoryChanges = currentCategories.map(c => {
    const prevAmount = prevMap[c.categoryId || c.categoryName] || 0;
    const change = prevAmount > 0 ? ((c.totalAmount - prevAmount) / prevAmount) * 100 : null;
    return {
      categoryId: c.categoryId || c.categoryName,
      categoryName: c.categoryName,
      currentAmount: c.totalAmount,
      previousAmount: prevAmount,
      differenceAmount: c.totalAmount - prevAmount,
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
    differenceAmount: currentTotal - previousTotal,
    categoryChanges: categoryChanges.sort((a, b) => Math.abs(b.differenceAmount || 0) - Math.abs(a.differenceAmount || 0)),
  };
};

/**
 * Compare year-to-date spending against the same period last year, bucketed by month
 * (Jan..current month, both years) for the weekly report's YTD chart.
 */
export const buildYearToDateComparison = (currentYearTx, previousYearTx, referenceDate) => {
  const monthCount = referenceDate.getMonth() + 1;

  const bucketByMonth = (transactions) => {
    const totals = new Array(monthCount).fill(0);
    for (const t of transactions) {
      if (t.amount >= 0 || t.category_name === 'Split' || t.transfer_account_id || t.deleted) continue;
      const monthIndex = Number(t.date.slice(5, 7)) - 1;
      if (monthIndex >= 0 && monthIndex < monthCount) {
        totals[monthIndex] += Math.abs(t.amount) / 1000;
      }
    }
    return totals;
  };

  const currentMonthly = bucketByMonth(currentYearTx);
  const previousMonthly = bucketByMonth(previousYearTx);
  const currentTotal = currentMonthly.reduce((sum, v) => sum + v, 0);
  const previousTotal = previousMonthly.reduce((sum, v) => sum + v, 0);

  return {
    currentTotal,
    previousTotal,
    overallChange: previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : null,
    differenceAmount: currentTotal - previousTotal,
    monthly: currentMonthly.map((currentAmount, i) => ({
      monthIndex: i,
      currentAmount,
      previousAmount: previousMonthly[i] || 0,
    })),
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
  const currencySymbol = reportData.currencySymbol || '₺';

  if (categories.length === 0) {
    insights.push({
      type: 'info',
      title: 'Harcama Yok',
      description: 'Seçili dönemde sınıflandırılmış harcama kaydedilmedi.',
    });
    return insights;
  }

  // 1. Week-over-week overall change
  if (weekComparison && weekComparison.overallChange !== null) {
    const pct = weekComparison.overallChange;
    const direction = pct > 0 ? 'arttı' : pct < 0 ? 'azaldı' : 'değişmedi';
    const icon = pct > 0 ? '📈' : pct < 0 ? '📉' : '→';
    insights.push({
      type: pct > 10 ? 'warning' : 'info',
      title: `Haftalık Değişim: %${Math.abs(pct).toFixed(0)} ${direction}`,
      description: `Önceki karşılaştırma dönemine göre toplam harcama ${formatTRY(weekComparison.previousTotal, currencySymbol)} → ${formatTRY(weekComparison.currentTotal, currencySymbol)}. ${icon}`,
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
        description: `${spike.categoryName} kategorisinde harcama ${formatTRY(spike.previousAmount, currencySymbol)} → ${formatTRY(spike.currentAmount, currencySymbol)} çıktı.`,
      });
    }
  }

  // 3. Categories with a measured decrease; cause and savings are unknown.
  if (weekComparison) {
    const drops = weekComparison.categoryChanges.filter(
      c => c.changePercent !== null && c.changePercent < -20 && c.previousAmount > 0
    );
    for (const drop of drops.slice(0, 2)) {
      insights.push({
        type: 'info',
        title: `${drop.categoryName}: %${Math.abs(drop.changePercent).toFixed(0)} düşüş`,
        description: `${drop.categoryName} kategorisinde harcama ${formatTRY(drop.previousAmount, currencySymbol)} → ${formatTRY(drop.currentAmount, currencySymbol)} düştü. Bu fark tek başına nedenini veya tasarrufu göstermez.`,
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
    const pctOfTotal = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
    if (pctOfTotal > 15) {
      insights.push({
        type: 'info',
        title: `En Büyük Harcama: ${formatTRY(amount, currencySymbol)}`,
        description: `${largestTx.payee_name || 'Bilinmeyen'} — toplam harcamanın %${pctOfTotal.toFixed(0)}'unu oluşturuyor.`,
      });
    }
  }

  // 5. Top spending category
  if (categories.length > 0) {
    const top = categories[0];
    const pct = totalSpent > 0 ? (top.totalAmount / totalSpent) * 100 : 0;
    insights.push({
      type: 'info',
      title: `En Çok Harcama: ${top.categoryName}`,
      description: `${top.categoryName} kategorisi ${formatTRY(top.totalAmount, currencySymbol)} ile toplam harcamanın %${pct.toFixed(0)}'unu oluşturuyor.`,
    });
  }

  // 6. YTD comparison
  if (ytdComparison && ytdComparison.overallChange !== null) {
    const pct = ytdComparison.overallChange;
    const direction = pct > 0 ? 'fazla' : pct < 0 ? 'az' : 'aynı';
    insights.push({
      type: pct > 15 ? 'warning' : 'info',
      title: `Yıllık Karşılaştırma: %${Math.abs(pct).toFixed(0)} ${direction}`,
      description: `Yılbaşından bugüne harcama geçen yılın aynı dönemine göre %${Math.abs(pct).toFixed(0)} ${direction}.`,
    });
  }

  // 7. Monthly comparison
  if (monthComparison && monthComparison.overallChange !== null) {
    const pct = monthComparison.overallChange;
    const direction = pct > 0 ? 'artış' : pct < 0 ? 'düşüş' : 'değişim yok';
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
export const generateGeminiSummary = async (reportData, briefOrInsights, options = {}) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });
    const timeoutMs = options.timeoutMs || 12000;
    const isBrief = briefOrInsights && !Array.isArray(briefOrInsights);
    const currencySymbol = reportData.currencySymbol || '₺';

    const prompt = isBrief
      ? `Sen kişisel finans verisini açıklayan, net ve samimi bir Türkçe asistansın. Aşağıdaki rapor brief'ini 3-4 kısa cümleyle özetle. Ölçülen toplamı ve en belirgin değişimi aktar, sonra veriye dayalı bir kontrol adımı öner. Gereksiz süsleme yapma.
Kurallar: verinin göstermediği neden, alışkanlık, gereksiz harcama veya tasarruf tutarı uydurma. Harcama düşüşünü tasarruf veya iyileşme diye adlandırma. Aylık eşdeğerleri dönem hızının matematiksel uyarlaması olarak açıkla; tahmin/garanti gibi sunma. Bütçe verisi yoksa bütçe hakkında hüküm verme.

Seçili Dönem: ${briefOrInsights.selectedRangeSummary?.dateRangeLabel || `${reportData.startDate} - ${reportData.endDate}`}
Toplam Harcama: ${briefOrInsights.selectedRangeSummary ? formatTRY(briefOrInsights.selectedRangeSummary.metrics.totalSpent, currencySymbol) : formatTRY(reportData.totalSpent, currencySymbol)}

Seçili dönem özeti:
${briefOrInsights.selectedRangeSummary?.headline || ''}
${briefOrInsights.selectedRangeSummary?.comparisonText || ''}
${briefOrInsights.selectedRangeSummary?.support || ''}

Son 7 gün karşılaştırması:
${briefOrInsights.fixedWeeklyComparison?.totalDifferenceText || ''}
${briefOrInsights.fixedWeeklyComparison?.explanation || ''}

Bu ay karşılaştırması:
${briefOrInsights.fixedMonthlyComparison?.totalDifferenceText || ''}
${briefOrInsights.fixedMonthlyComparison?.explanation || ''}

En büyük artış sürücüleri:
${(briefOrInsights.growthDrivers?.combined || []).map(item => `- ${item.label}: ${item.kind === 'merchant' ? 'satıcı' : 'kategori'} bazında +${formatTRY(item.amount || item.differenceAmount || 0, currencySymbol)}`).join('\n')}

Sık küçük tutarlı işlem örüntüleri:
${(briefOrInsights.smallLeaks?.items || []).map(item => `- ${item.label}: ${item.transactionCount} işlem; dönem hızının aylık eşdeğeri ${formatTRY(item.monthlyProjection, currencySymbol)}`).join('\n')}

Bütçe riski:
${(briefOrInsights.budgetRiskCategories || []).map(item => `- ${item.categoryName}: dönem temposuna dayalı kullanım ${formatTRY(item.projectedMonthSpend, currencySymbol)} / bütçe ${formatTRY(item.budgetedAmount, currencySymbol)}`).join('\n')}

Diğer gözlenen sinyaller:
${(briefOrInsights.positiveHighlights || []).map(item => `- ${item.title}: ${item.description}`).join('\n')}

Kısa, karar vermeyi kolaylaştıran bir özet yaz.`
      : `Sen kişisel finans verisini açıklayan bir asistansın. Aşağıdaki harcama verisini analiz et ve Türkçe kısa bir özet yaz (3-4 cümle). Samimi ve yapıcı bir ton kullan.
Yalnızca verilen ölçümleri aktar; neden, alışkanlık, harcama normali veya tasarruf tutarı uydurma. Öneriyi bir kontrol adımı olarak yaz.

Dönem: ${reportData.startDate} — ${reportData.endDate}
Toplam Harcama: ${formatTRY(reportData.totalSpent, currencySymbol)}

Kategori Dağılımı:
${reportData.categories
      .slice(0, 10)
      .map(c => `- ${c.categoryName}: ${formatTRY(c.totalAmount, currencySymbol)}`)
      .join('\n')}

Öne Çıkan Bulgular:
${(Array.isArray(briefOrInsights) ? briefOrInsights : [])
      .slice(0, 5)
      .map(i => `- ${i.title}: ${i.description}`)
      .join('\n')}

Lütfen kısa, öz ve aksiyon odaklı bir özet yaz.`;

    try {
      const result = await Promise.race([
        model.generateContent(prompt),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Gemini timeout')), timeoutMs)),
      ]);
      return result.response.text();
    } catch (geminiError) {
      const msg = geminiError instanceof Error ? geminiError.message : '';
      const isOverload =
        msg.includes('503') || msg.includes('429') ||
        msg.toLowerCase().includes('overloaded') || msg.toLowerCase().includes('timeout');

      const groqKey = process.env.GROQ_API_KEY;
      if (isOverload && groqKey) {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 512,
          }),
        });
        if (groqRes.ok) {
          const groqData = await groqRes.json();
          return groqData.choices[0].message.content;
        }
      }
      throw geminiError;
    }
  } catch (error) {
    console.warn('[Reports] AI summary failed (non-critical):', error.message);
    return null;
  }
};

/**
 * Short, playful Turkish blurb (2-3 sentences) for one person's yearly stats.
 * Best-effort — used behind ?ai=1 on the yearly report; failures return null
 * and the caller simply omits the blurb.
 * ponytail: no Groq fallback here (unlike generateGeminiSummary) — this is a
 * once-a-year nice-to-have, not worth the extra complexity.
 */
export const generateYearlyPersonBlurb = async (personName, personStats, options = {}) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });
    const timeoutMs = options.timeoutMs || 8000;

    const currencySymbol = options.currencySymbol || '₺';
    const prompt = `Sen yıllık harcama raporunu açıklayan bir Türkçe asistansın. ${personName} için 2-3 kısa ve anlaşılır cümle yaz.
Yalnızca aşağıdaki ölçümleri aktar. Neden, alışkanlık, gereksiz harcama, tasarruf veya kişilik yorumu uydurma. Harcamayı övme ya da eleştirme.

Toplam harcama: ${currencySymbol}${Math.round(personStats.totalSpent)}
En çok harcanan ay: ${personStats.mostExpensiveMonth?.month || '-'} (${currencySymbol}${Math.round(personStats.mostExpensiveMonth?.amount || 0)})
En sık gidilen yer: ${personStats.topPayees?.[0]?.name || '-'} (${personStats.topPayees?.[0]?.visits || 0} kez)
Öne çıkan kategori: ${personStats.signatureCategory?.category || '-'}
En büyük tek harcama: ${currencySymbol}${Math.round(personStats.largestTransaction?.amount || 0)} (${personStats.largestTransaction?.payeeName || '-'})

Sadece 2-3 cümlelik metni yaz, başlık veya liste kullanma.`;

    const result = await Promise.race([
      model.generateContent(prompt),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Gemini timeout')), timeoutMs)),
    ]);
    return result.response.text();
  } catch (error) {
    console.warn(`[Reports] Yearly blurb failed for ${personName} (non-critical):`, error.message);
    return null;
  }
};
