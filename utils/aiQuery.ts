import { ReportData } from '../types';

// Inline formatter so this module stays free of the lz-string transitive dep
const _fmt = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
const formatAmt = (n: number) => `₺${_fmt.format(n)}`;

export interface QAPair {
  soru: string;
  cevap: string;
}

export function buildQueryPrompt(
  reportData: ReportData,
  personName: string,
  soru: string
): string {
  const { totalSpent, startDate, endDate, categories, historicalMonthlyAverage } = reportData;

  const kategoriDokumu = categories
    .slice()
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .map(
      (c) =>
        `- ${c.categoryName}: ${formatAmt(c.totalAmount)} TL (${c.transactions.length} işlem)`
    )
    .join('\n');

  return `Sen bir kişisel finans danışmanısın. Aşağıdaki harcama verisi bağlamında kullanıcının sorusunu Türkçe olarak yanıtla.

Kişi: ${personName}
Dönem: ${startDate} - ${endDate}
Toplam Harcama: ${formatAmt(totalSpent)} TL
Önceki ay ortalama: ${formatAmt(historicalMonthlyAverage ?? 0)} TL

Kategori Dökümü:
${kategoriDokumu}

Kullanıcı Sorusu: ${soru}

Kısa, net ve yardımcı bir Türkçe yanıt ver. Maksimum 3-4 cümle.`;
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
