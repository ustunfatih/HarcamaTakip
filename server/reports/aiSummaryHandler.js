import { GoogleGenerativeAI } from '@google/generative-ai';
import { applyCredentialCors, handleCorsPreflight, sendJsonError } from '../../api/_shared/httpSecurity.js';
import { applyRateLimit, strictRateLimiter } from '../rateLimiter.js';

export const config = {
  maxDuration: 15,
};

const MAX_BODY_BYTES = 64 * 1024;
const MAX_TEXT_LENGTH = 600;

const limitText = (value, max = MAX_TEXT_LENGTH) => (
  typeof value === 'string' ? value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''
);

const normalizeBrief = (brief) => {
  const range = brief.selectedRangeSummary || {};
  const weekly = brief.fixedWeeklyComparison || {};
  const monthly = brief.fixedMonthlyComparison || {};
  return {
    currencySymbol: limitText(brief.currencySymbol, 8) || '₺',
    selectedRangeSummary: {
      periodLabel: limitText(range.periodLabel, 120),
      totalSpent: Number.isFinite(Number(range.totalSpent)) ? Number(range.totalSpent) : 0,
      dailyAverage: Number.isFinite(Number(range.dailyAverage)) ? Number(range.dailyAverage) : 0,
    },
    fixedWeeklyComparison: {
      summaryText: limitText(weekly.summaryText),
      driverSummary: limitText(weekly.driverSummary),
    },
    fixedMonthlyComparison: {
      summaryText: limitText(monthly.summaryText),
      driverSummary: limitText(monthly.driverSummary),
    },
    growthDrivers: Array.isArray(brief.growthDrivers) ? brief.growthDrivers.slice(0, 2).map((item) => ({
      label: limitText(item?.label, 120),
      amountDelta: Number.isFinite(Number(item?.amountDelta)) ? Number(item.amountDelta) : 0,
    })) : [],
    smallLeaks: Array.isArray(brief.smallLeaks) ? brief.smallLeaks.slice(0, 2).map((item) => ({
      merchantName: limitText(item?.merchantName, 120),
      monthlyImpact: Number.isFinite(Number(item?.monthlyImpact)) ? Number(item.monthlyImpact) : 0,
      occurrenceCount: Number.isFinite(Number(item?.occurrenceCount)) ? Math.max(0, Math.floor(Number(item.occurrenceCount))) : 0,
      actionText: limitText(item?.actionText, 220),
    })) : [],
    budgetRiskCategories: Array.isArray(brief.budgetRiskCategories) ? brief.budgetRiskCategories.slice(0, 2).map((item) => ({
      categoryName: limitText(item?.categoryName, 120),
      projectedUsagePct: Number.isFinite(Number(item?.projectedUsagePct)) ? Number(item.projectedUsagePct) : 0,
      actionText: limitText(item?.actionText, 220),
    })) : [],
    positiveHighlights: Array.isArray(brief.positiveHighlights) ? brief.positiveHighlights.slice(0, 2).map((item) => ({
      title: limitText(item?.title, 120),
      description: limitText(item?.description, 220),
    })) : [],
  };
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const formatMoney = (value, symbol = '₺') => {
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(value || 0));
  return `${symbol}${formatted}`;
};

const buildPrompt = (brief) => {
  const symbol = brief.currencySymbol || '₺';
  const growthDrivers = Array.isArray(brief?.growthDrivers)
    ? brief.growthDrivers.slice(0, 2).map((driver) => `- ${driver.label}: ${formatMoney(driver.amountDelta, symbol)}`).join('\n')
    : '';
  const smallLeaks = Array.isArray(brief?.smallLeaks)
    ? brief.smallLeaks.slice(0, 2).map((leak) => `- ${leak.merchantName}: ${leak.occurrenceCount} küçük tutarlı işlem; dönem hızının aylık eşdeğeri ${formatMoney(leak.monthlyImpact, symbol)}`).join('\n')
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
- Yalnızca verilen ölçümleri kullan; neden, alışkanlık, gereksiz harcama veya tasarruf uydurma.
- Harcama düşüşünü tasarruf ya da iyileşme olarak adlandırma.
- Aylık eşdeğer, seçili dönem hızının matematiksel uyarlamasıdır; tahmin veya garanti değildir.

Seçili dönem: ${brief?.selectedRangeSummary?.periodLabel || 'Bilinmiyor'}
Toplam harcama: ${formatMoney(brief?.selectedRangeSummary?.totalSpent || 0, symbol)}
Günlük ortalama: ${formatMoney(brief?.selectedRangeSummary?.dailyAverage || 0, symbol)}

Haftalık karşılaştırma:
- ${brief?.fixedWeeklyComparison?.summaryText || 'Veri yok'}
- ${brief?.fixedWeeklyComparison?.driverSummary || 'Belirgin sürücü yok'}

Aylık karşılaştırma:
- ${brief?.fixedMonthlyComparison?.summaryText || 'Veri yok'}
- ${brief?.fixedMonthlyComparison?.driverSummary || 'Belirgin sürücü yok'}

En büyük artış sürücüleri:
${growthDrivers || '- Belirgin artış sürücüsü yok'}

Sık küçük tutarlı işlem örüntüleri:
${smallLeaks || '- Bu ölçüte uyan işlem grubu yok'}

Bütçe riski:
${budgetRisks || '- Belirgin bütçe riski görünmüyor'}

Diğer gözlenen sinyaller:
${positiveHighlights || '- Belirgin olumlu gelişme görünmüyor'}`;
};

const buildRuleBasedSummary = (brief) => {
  const symbol = brief?.currencySymbol || '₺';
  const selectedSummary = brief?.selectedRangeSummary || {};
  const firstDriver = Array.isArray(brief?.growthDrivers) ? brief.growthDrivers[0] : null;
  const firstLeak = Array.isArray(brief?.smallLeaks) ? brief.smallLeaks[0] : null;
  const firstRisk = Array.isArray(brief?.budgetRiskCategories) ? brief.budgetRiskCategories[0] : null;

  const sentence1 = `${selectedSummary.periodLabel || 'Seçili dönem'} için toplam harcama ${formatMoney(selectedSummary.totalSpent, symbol)} ve günlük ortalama ${formatMoney(selectedSummary.dailyAverage, symbol)} seviyesinde gerçekleşti.`;

  const sentence2 = firstDriver
    ? `En belirgin artış ${firstDriver.label} tarafında ${formatMoney(firstDriver.amountDelta, symbol)} olarak ölçüldü.`
    : firstLeak
      ? `${firstLeak.merchantName} ile ilişkili ${firstLeak.occurrenceCount} küçük tutarlı işlem görüldü; aylık eşdeğer ${formatMoney(firstLeak.monthlyImpact, symbol)} seçili dönem hızının matematiksel uyarlamasıdır.`
    : firstRisk
        ? `${firstRisk.categoryName} kategorisi için dönem temposuna dayalı bütçe kullanım projeksiyonu %${Math.round(firstRisk.projectedUsagePct || 0)}.`
        : 'Bu özetin eşikleriyle belirgin bir artış veya bütçe sinyali bulunmadı.';

  const sentence3 = firstRisk?.actionText
    ? `${firstRisk.actionText} Projeksiyonun ilgili bütçe ayı ve seçili kişi kapsamına uyduğunu kontrol edin.`
    : firstLeak?.actionText
      ? `${firstLeak.actionText} İşlemlerin kategori ve satıcı eşleşmelerini gözden geçirin.`
      : 'Karar vermeden önce işlem sınıflandırmalarını ve karşılaştırılan tarih aralıklarını kontrol edin.';

  return `${sentence1} ${sentence2} ${sentence3}`;
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (handleCorsPreflight(req, res, { methods: 'POST,OPTIONS' })) return;
  if (!applyCredentialCors(req, res, { methods: 'POST,OPTIONS' })) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return;
  }
  if (applyRateLimit(req, res, strictRateLimiter)) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;

  try {
    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
      res.status(413).json({ error: 'Payload too large' });
      return;
    }
    const body = JSON.parse(rawBody);
    const brief = body?.brief;

    if (!brief?.selectedRangeSummary || !brief?.fixedWeeklyComparison || !brief?.fixedMonthlyComparison) {
      res.status(400).json({ error: 'Invalid brief payload' });
      return;
    }

    const safeBrief = normalizeBrief(brief);

    if (!apiKey) {
      res.status(200).json({ summary: buildRuleBasedSummary(safeBrief), source: 'rule' });
      return;
    }

    const groqApiKey = process.env.GROQ_API_KEY;
    const genAI = new GoogleGenerativeAI(apiKey);
    const prompt = buildPrompt(safeBrief);
    // Prefer lighter, less-congested models first; fall back to Groq if all Gemini models fail
    const geminiModelNames = ['gemini-2.0-flash-lite', 'gemini-2.0-flash'];
    let summary = null;

    for (const [index, modelName] of geminiModelNames.entries()) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await Promise.race([
          model.generateContent(prompt),
          new Promise((_, reject) => setTimeout(() => reject(new Error('AI summary timeout')), 20000)),
        ]);
        summary = result.response.text().trim();
        break;
      } catch (error) {
        const isRetryable = error instanceof Error && (
          error.message.includes('503') ||
          error.message.includes('429') ||
          error.message.includes('timeout') ||
          error.message.toLowerCase().includes('overloaded')
        );

        if (!isRetryable || index === geminiModelNames.length - 1) {
          // All Gemini models failed — try Groq before giving up
          if (groqApiKey) {
            try {
              const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqApiKey}` },
                body: JSON.stringify({
                  model: 'llama-3.3-70b-versatile',
                  messages: [{ role: 'user', content: prompt }],
                  temperature: 0.7,
                  max_tokens: 512,
                }),
              });
              if (groqRes.ok) {
                const groqData = await groqRes.json();
                summary = groqData.choices[0].message.content.trim();
              }
            } catch {
              // Groq also failed — fall through to rule-based
            }
          }
          break;
        }

        await sleep(600);
      }
    }
    if (summary) {
      res.status(200).json({ summary, source: 'server' });
      return;
    }

    res.status(200).json({ summary: buildRuleBasedSummary(brief), source: 'rule' });
  } catch (error) {
    console.warn('[AI Summary] Failed to generate brief summary', error);
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const brief = body?.brief;
      if (brief?.selectedRangeSummary && brief?.fixedWeeklyComparison && brief?.fixedMonthlyComparison) {
        res.status(200).json({ summary: buildRuleBasedSummary(normalizeBrief(brief)), source: 'rule' });
        return;
      }
    } catch {
      // Request body parse errors should not crash the route.
    }

    res.status(200).json({ summary: null });
  }
}
