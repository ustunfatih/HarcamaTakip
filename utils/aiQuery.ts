import { ReportData } from '../types';

// Inline formatter so this module stays free of the lz-string transitive dep.
const _fmt = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
const formatAmt = (n: number, reportData: Pick<ReportData, 'currencyCode' | 'currencySymbol'>) => {
  const formatted = _fmt.format(n);
  if (reportData.currencySymbol) return `${reportData.currencySymbol}${formatted}`;
  if (reportData.currencyCode === 'TRY') return `₺${formatted}`;
  if (reportData.currencyCode) return `${reportData.currencyCode} ${formatted}`;
  return formatted;
};

export interface QAPair {
  soru: string;
  cevap: string;
}

export function buildQueryPrompt(
  reportData: ReportData,
  personName: string,
  soru: string
): string {
  const {
    totalSpent,
    startDate,
    endDate,
    categories,
    historicalMonthlyAverage,
    totalExpense,
    totalRefund,
    unclassifiedInflow,
    netSpending,
  } = reportData;
  const grossExpense = totalExpense ?? totalSpent;
  const categorizedInflow = reportData.categorizedInflow ?? totalRefund;
  const currencyLabel = reportData.currencyCode || reportData.currencySymbol || 'rapor para birimi';
  const referenceAverage = historicalMonthlyAverage === undefined
    ? 'hesaplanmadı'
    : formatAmt(historicalMonthlyAverage, reportData);

  const kategoriDokumu = categories
    .slice()
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .map(
      (c) =>
        `- ${c.categoryName}: ${formatAmt(c.totalAmount, reportData)} (${c.transactions.length} işlem)`
    )
    .join('\n');

  return `Sen bir kişisel finans danışmanısın. Aşağıdaki harcama verisi bağlamında kullanıcının sorusunu Türkçe olarak yanıtla.

Kişi: ${personName}
Dönem: ${startDate} - ${endDate}
Para birimi: ${currencyLabel}
Brüt gider: ${formatAmt(grossExpense, reportData)}
Kategoriye yazılan pozitif hareketler (iade/mahsup olduğu kaynakta doğrulanmıyor): ${categorizedInflow === undefined ? 'hesaplanmadı' : formatAmt(categorizedInflow, reportData)}
Net gider: ${netSpending === undefined ? 'hesaplanmadı' : formatAmt(netSpending, reportData)}
Anlamı belirlenemeyen pozitif nakit akışı: ${unclassifiedInflow === undefined ? 'hesaplanmadı' : formatAmt(unclassifiedInflow, reportData)}
Önceki üç aylık dönemin aylık gider ortalaması: ${referenceAverage}

Kategori Dökümü:
${kategoriDokumu}

Kullanıcı Sorusu: ${soru}

Verilen sayılar ve kategori dökümü dışına çıkma. Para birimini değiştirme veya tutar uydurma. Net gideri yalnızca açıkça verilmişse kullan; brüt gideri net gider diye sunma. Kategoriye yazılan pozitif hareketleri ve anlamı belirlenemeyen pozitif akışları gider gibi yorumlama; kategorili hareketin iade veya mahsup olduğu kaynakta doğrulanmıyor. Karşılaştırma verisi yoksa eğilim hakkında sonuç çıkarma; belirsizliği açıkça belirt. Kullanıcıya kısa, net ve yardımcı bir Türkçe yanıt ver (maksimum 3-4 cümle).`;
}

export async function callAI(prompt: string): Promise<string> {
  // 1. Try server proxy (preferred — no CORS, no key exposure)
  try {
    const resp = await fetch('/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });

    if (resp.ok) {
      const data = await resp.json();
      if (data.text) return data.text;
    }

    if (resp.status !== 503) {
      const errData = await resp.json().catch(() => ({}));
      throw new Error(errData.error || `Sunucu hatası: ${resp.status}`);
    }
  } catch (err) {
    if (err instanceof Error && !err.message.includes('no_server_key')) {
      const isNetworkError =
        err.message.toLowerCase().includes('load failed') ||
        err.message.toLowerCase().includes('networkerror') ||
        err.message.toLowerCase().includes('failed to fetch');
      if (!isNetworkError) throw err;
    }
  }

  // 2. Client-side Gemini fallback (user's stored key)
  // Avoid static import.meta reference so this file stays CommonJS-safe
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const envKey: string = (typeof (globalThis as any).__viteEnv !== 'undefined')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ? ((globalThis as any).__viteEnv.VITE_GEMINI_API_KEY ?? '')
    : '';
  const localKey = typeof localStorage !== 'undefined' ? (localStorage.getItem('gemini-api-key') ?? '') : '';
  const geminiKey = envKey || localKey;
  if (!geminiKey) throw new Error('API anahtarı bulunamadı.');

  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(geminiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
  const result = await model.generateContent(prompt);
  return result.response.text();
}
