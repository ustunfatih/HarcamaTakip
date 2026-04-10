import { GoogleGenerativeAI } from '@google/generative-ai';

export const config = {
  maxDuration: 15,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const buildPrompt = (brief) => {
  const growthDrivers = Array.isArray(brief?.growthDrivers)
    ? brief.growthDrivers.slice(0, 2).map((driver) => `- ${driver.label}: ₺${Math.round(driver.amountDelta)}`).join('\n')
    : '';
  const smallLeaks = Array.isArray(brief?.smallLeaks)
    ? brief.smallLeaks.slice(0, 2).map((leak) => `- ${leak.merchantName}: aylık yaklaşık ₺${Math.round(leak.monthlyImpact)}`).join('\n')
    : '';
  const budgetRisks = Array.isArray(brief?.budgetRiskCategories)
    ? brief.budgetRiskCategories.slice(0, 2).map((risk) => `- ${risk.categoryName}: tahmini kullanım %${Math.round(risk.projectedUsagePct)}`).join('\n')
    : '';
  const positiveHighlights = Array.isArray(brief?.positiveHighlights)
    ? brief.positiveHighlights.slice(0, 2).map((highlight) => `- ${highlight.title}: ${highlight.description}`).join('\n')
    : '';

  return `Kisa ve net bir Turkce harcama yorumu yaz.
Kurallar:
- Tam olarak 3 cümle yaz.
- Sade dil kullan.
- Son cümlede tek bir aksiyon öner.

Seçili dönem: ${brief?.selectedRangeSummary?.periodLabel || 'Bilinmiyor'}
Toplam harcama: ₺${Math.round(brief?.selectedRangeSummary?.totalSpent || 0)}
Günlük ortalama: ₺${Math.round(brief?.selectedRangeSummary?.dailyAverage || 0)}

Haftalık karşılaştırma:
- ${brief?.fixedWeeklyComparison?.summaryText || 'Veri yok'}
- ${brief?.fixedWeeklyComparison?.driverSummary || 'Belirgin sürücü yok'}

Aylık karşılaştırma:
- ${brief?.fixedMonthlyComparison?.summaryText || 'Veri yok'}
- ${brief?.fixedMonthlyComparison?.driverSummary || 'Belirgin sürücü yok'}

En büyük artış sürücüleri:
${growthDrivers || '- Belirgin artış sürücüsü yok'}

Küçük kaçaklar:
${smallLeaks || '- Belirgin küçük kaçak görünmüyor'}

Bütçe riski:
${budgetRisks || '- Belirgin bütçe riski görünmüyor'}

Olumlu gelişmeler:
${positiveHighlights || '- Belirgin olumlu gelişme görünmüyor'}`;
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(200).json({ summary: null });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const brief = body?.brief;

    if (!brief?.selectedRangeSummary || !brief?.fixedWeeklyComparison || !brief?.fixedMonthlyComparison) {
      res.status(400).json({ error: 'Invalid brief payload' });
      return;
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const prompt = buildPrompt(brief);
    const modelNames = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let lastError = null;
    let result = null;

    for (const [index, modelName] of modelNames.entries()) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        result = await Promise.race([
          model.generateContent(prompt),
          new Promise((_, reject) => setTimeout(() => reject(new Error('AI summary timeout')), 20000)),
        ]);
        break;
      } catch (error) {
        lastError = error;
        const isRetryable = error instanceof Error && (
          error.message.includes('503') ||
          error.message.includes('429') ||
          error.message.includes('timeout')
        );

        if (!isRetryable || index === modelNames.length - 1) {
          throw error;
        }

        await sleep(600);
      }
    }

    if (!result) {
      throw lastError || new Error('AI summary unavailable');
    }

    res.status(200).json({ summary: result.response.text().trim() });
  } catch (error) {
    console.warn('[AI Summary] Failed to generate brief summary', error);
    res.status(200).json({ summary: null });
  }
}
