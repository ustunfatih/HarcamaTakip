import { GoogleGenerativeAI } from '@google/generative-ai';

export const config = {
  maxDuration: 15,
};

const buildPrompt = (brief) => {
  const growthDrivers = Array.isArray(brief?.growthDrivers)
    ? brief.growthDrivers.slice(0, 4).map((driver) => `- ${driver.label}: ₺${Math.round(driver.amountDelta)}`).join('\n')
    : '';
  const smallLeaks = Array.isArray(brief?.smallLeaks)
    ? brief.smallLeaks.slice(0, 3).map((leak) => `- ${leak.merchantName}: aylık yaklaşık ₺${Math.round(leak.monthlyImpact)}`).join('\n')
    : '';
  const budgetRisks = Array.isArray(brief?.budgetRiskCategories)
    ? brief.budgetRiskCategories.slice(0, 3).map((risk) => `- ${risk.categoryName}: tahmini kullanım %${Math.round(risk.projectedUsagePct)}`).join('\n')
    : '';
  const positiveHighlights = Array.isArray(brief?.positiveHighlights)
    ? brief.positiveHighlights.slice(0, 3).map((highlight) => `- ${highlight.title}: ${highlight.description}`).join('\n')
    : '';

  return `Sen kişisel finans koçusun. Aşağıdaki harcama özeti için Türkçe 3 kısa cümlelik bir yönetici yorumu yaz.
Kurallar:
- Dil sade ve anlaşılır olsun.
- İlk cümle mevcut durumu anlatsın.
- İkinci cümle en büyük baskıyı veya fırsatı söylesin.
- Üçüncü cümle tek bir net aksiyon önerisi versin.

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
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const prompt = buildPrompt(brief);

    const result = await Promise.race([
      model.generateContent(prompt),
      new Promise((_, reject) => setTimeout(() => reject(new Error('AI summary timeout')), 12000)),
    ]);

    res.status(200).json({ summary: result.response.text().trim() });
  } catch (error) {
    console.warn('[AI Summary] Failed to generate brief summary', error);
    res.status(200).json({ summary: null });
  }
}
