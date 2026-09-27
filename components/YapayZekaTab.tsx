import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Build-time env key — set VITE_GEMINI_API_KEY in Vercel / .env as a fallback
// for users who don't have a server-side GEMINI_API_KEY configured.
const ENV_GEMINI_KEY: string = import.meta.env.VITE_GEMINI_API_KEY || '';

import { CategorySpending, ReportData } from '../types';
import { formatCurrency } from '../utils';
import { payeeIdentityKey } from '../utils/transactionSemantics.js';
import { QAPair, buildQueryPrompt } from '../utils/aiQuery';
import {
  Sparkles,
  Brain,
  TrendingUp,
  AlertCircle,
  AlertTriangle,
  MessageSquare,
  RefreshCw,
  Key,
  Send,
  Lightbulb,
  ChevronRight,
  CalendarDays,
  Copy,
  Check,
  BarChart2,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface YapayZekaTabProps {
  reportData: ReportData;
  selectedFlag: string;
  personName: string;
  apiKey?: string;
}

interface AIOneri {
  baslik: string;
  aciklama: string;
  kanıt: string;
}

interface AIAnomali {
  kategori: string;
  artis: string;
  aciklama: string;
  oneri: string;
}

interface AIInsights {
  ozet: string;
  oneriler: AIOneri[];
  dikkatCekici: string;
  aylikYorum: string;
  anomaliler: AIAnomali[];
  haftalikOzet: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildPrompt(reportData: ReportData, personName: string): string {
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
  const formatAmount = (amount: number) => formatCurrency(amount, reportData.currencySymbol);
  const currencyLabel = reportData.currencyCode || reportData.currencySymbol || 'rapor para birimi';
  const referenceAverage = historicalMonthlyAverage === undefined
    ? 'hesaplanmadı'
    : formatAmount(historicalMonthlyAverage);

  const kategoriDokumu = categories
    .slice()
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .map((c) => {
      const trend =
        c.trendPct !== undefined
          ? ` [değişim: ${c.trendPct > 0 ? '+' : ''}${c.trendPct.toFixed(0)}%]`
          : '';
      const previous = c.previousAmount === undefined
        ? ''
        : ` [önceki karşılaştırılabilir dönem: ${formatAmount(c.previousAmount)}]`;
      return `- ${c.categoryName}: ${formatAmount(c.totalAmount)} (${c.transactions.length} gider işlemi)${previous}${trend}`;
    })
    .join('\n');

  return `Sen bir kişisel finans danışmanısın. Aşağıdaki YNAB harcama verisini analiz et ve Türkçe olarak yanıt ver.

Kişi: ${personName}
Dönem: ${startDate} - ${endDate}
Para birimi: ${currencyLabel}
Brüt gider (kategoriye yazılan pozitif hareketler düşülmeden): ${formatAmount(grossExpense)}
Kategoriye yazılan pozitif hareketler (iade/mahsup olduğu kaynakta doğrulanmıyor): ${categorizedInflow === undefined ? 'hesaplanmadı' : formatAmount(categorizedInflow)}
Net gider: ${netSpending === undefined ? 'hesaplanmadı' : formatAmount(netSpending)}
Anlamı belirlenemeyen pozitif nakit akışı: ${unclassifiedInflow === undefined ? 'hesaplanmadı' : formatAmount(unclassifiedInflow)}
Önceki üç aylık dönemin aylık gider ortalaması: ${referenceAverage}

Kategori Dökümü (değişim % önceki döneme göre):
${kategoriDokumu}

Yanıtını SADECE geçerli JSON formatında ver, başka hiçbir şey ekleme:
{
  "ozet": "2-3 cümle harcama özeti",
  "oneriler": [
    { "baslik": "öneri başlığı", "aciklama": "detaylı açıklama", "kanıt": "öneriyi destekleyen ölçülmüş veri veya veri sınırı" }
  ],
  "dikkatCekici": "dikkat çekici hareketler, 1-2 cümle",
  "aylikYorum": "bu dönemin karakterini anlatan 2 cümle",
  "anomaliler": [],
  "haftalikOzet": "seçili döneme uygun paylaşılabilir 2-3 cümle özet"
}

Kurallar:
- Yalnızca verilen ölçümleri kullan; işlem satırları veya dış bağlam verilmediği için neden, alışkanlık, hedef ya da kullanıcı tercihi uydurma.
- Brüt gideri net gider diye sunma. Kategoriye yazılan pozitif hareketlerin iade veya mahsup olduğu kaynakta doğrulanmıyor; anlamı belirlenemeyen pozitif nakit akışını da gider sayma. Para birimini değiştirme.
- Önceki üç aylık aylık ortalamayı yalnızca genel bağlam olarak kullan; seçili dönemin uzunluğu bir ay değilse doğrudan toplamlarla kıyaslama.
- Önerilerde tasarruf tutarı veya yüzdesi tahmin etme. Her önerinin kanıt alanında hangi veriye dayandığını ve gerekiyorsa sınırını belirt. Veri yeterli değilse daha az öneri ver veya boş dizi kullan.
- anomaliler alanını boş dizi bırak; anomali kartları uygulama tarafından aynı dönemlerin gerçek kategori tutarlarından hesaplanır.`;
}

function parseAIResponse(text: string, reportData: ReportData): AIInsights {
  // Strip markdown code fences if present
  const cleaned = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const parsed = JSON.parse(cleaned);

  // Validate required shape
  if (
    typeof parsed.ozet !== 'string' ||
    !Array.isArray(parsed.oneriler) ||
    typeof parsed.dikkatCekici !== 'string' ||
    typeof parsed.aylikYorum !== 'string'
  ) {
    throw new Error('Geçersiz AI yanıt formatı');
  }

  // Normalize new optional fields with safe defaults
  parsed.oneriler = parsed.oneriler
    .filter((item: unknown) => {
      if (!item || typeof item !== 'object') return false;
      const recommendation = item as Record<string, unknown>;
      return typeof recommendation.baslik === 'string' && typeof recommendation.aciklama === 'string';
    })
    .slice(0, 3)
    .map((item: Record<string, unknown>) => ({
      baslik: item.baslik as string,
      aciklama: item.aciklama as string,
      kanıt: typeof item.kanıt === 'string'
        ? item.kanıt
        : 'Bu öneri için ölçülmüş tasarruf etkisi hesaplanmadı.',
    }));
  parsed.anomaliler = reportData.categories
    .filter((category) => category.previousAmount !== undefined && category.previousAmount > 0 && (category.trendPct ?? 0) > 40)
    .map((category) => ({
      kategori: category.categoryName,
      artis: `+${category.trendPct!.toFixed(0)}%`,
      aciklama: `${formatCurrency(category.previousAmount!, reportData.currencySymbol)} → ${formatCurrency(category.totalAmount, reportData.currencySymbol)} (${formatCurrency(category.totalAmount - category.previousAmount!, reportData.currencySymbol)} artış).`,
      oneri: 'İşlem listesini inceleyip artışın hangi işlemlerden geldiğini doğrulayın; bu rapor artışın nedenini belirlemez.',
    }));
  if (typeof parsed.haftalikOzet !== 'string') parsed.haftalikOzet = '';

  return parsed as AIInsights;
}

function buildCategoryDeepDivePrompt(
  category: CategorySpending,
  reportData: ReportData,
  personName: string
): string {
  const formatAmount = (amount: number) => formatCurrency(amount, reportData.currencySymbol);
  const merchantTotals = new Map<string, { name: string; amount: number }>();
  category.transactions.forEach((transaction) => {
    if (transaction.deleted || transaction.transfer_account_id || transaction.amount >= 0) return;
    const key = payeeIdentityKey(transaction);
    const current = merchantTotals.get(key) || {
      name: transaction.payee_name || 'Bilinmeyen satıcı',
      amount: 0,
    };
    current.amount += Math.abs(transaction.amount / 1000);
    merchantTotals.set(key, current);
  });
  const topMerchants = [...merchantTotals.values()]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const trendText =
    category.trendPct !== undefined && (category.previousAmount ?? 0) > 0
      ? `Önceki karşılaştırılabilir döneme göre değişim: ${category.trendPct > 0 ? '+' : ''}${category.trendPct.toFixed(0)}% (önceki tutar: ${formatAmount(category.previousAmount!)})`
      : 'Önceki dönem karşılaştırma verisi yok';

  return `Sen bir kişisel finans danışmanısın. "${category.categoryName}" kategorisini detaylıca analiz et.

Kişi: ${personName}
Dönem: ${reportData.startDate} - ${reportData.endDate}
Para birimi: ${reportData.currencyCode || reportData.currencySymbol || 'rapor para birimi'}
Kategori: ${category.categoryName}
Brüt gider: ${formatAmount(category.totalAmount)}
Gider işlem sayısı: ${category.transactions.filter((transaction) => !transaction.deleted && !transaction.transfer_account_id && transaction.amount < 0).length}
${trendText}

En Çok Harcanan Yerler:
${topMerchants.map(({ name, amount }) => `- ${name}: ${formatAmount(amount)}`).join('\n') || '- Satıcı verisi yok'}

Bu kategori hakkında Türkçe, kişisel ve yapıcı bir analiz yaz (3-4 cümle):
1. Ölçümler ve varsa karşılaştırılabilir dönem farkı nedir? Kullanıcının kişisel normu veya hedefi verilmediği için normal/yüksek etiketi verme.
2. Öne çıkan satıcı payları veya ölçülebilir desen nedir? Sebep uydurma.
3. En fazla bir eyleme dönük öneri ver; tasarruf tutarı veya yüzde tahmin etme. Veriler yetersizse bunu açıkça belirt.`;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

const SkeletonCard: React.FC<{ lines?: number }> = ({ lines = 3 }) => (
  <div className="fintech-card neo-glass p-5 rounded-2xl animate-pulse">
    <div className="h-4 bg-white/10 rounded w-1/3 mb-4" />
    {Array.from({ length: lines }).map((_, i) => (
      <div
        key={i}
        className="h-3 bg-white/10 rounded mb-2"
        style={{ width: `${100 - i * 10}%` }}
      />
    ))}
  </div>
);

const SectionHeader: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}> = ({ icon, title, subtitle }) => (
  <div className="flex items-center gap-3 mb-4">
    <div
      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
      style={{ background: 'var(--theme-accent)', opacity: 0.9 }}
    >
      {icon}
    </div>
    <div>
      <h3 className="font-black tracking-tight text-white uppercase text-sm leading-tight">
        {title}
      </h3>
      {subtitle && <p className="text-white/40 text-xs mt-0.5">{subtitle}</p>}
    </div>
  </div>
);

// ---------------------------------------------------------------------------
// API Key Setup Screen
// ---------------------------------------------------------------------------

const ApiKeySetup: React.FC<{ onSave: (key: string) => void }> = ({ onSave }) => {
  const [inputKey, setInputKey] = useState('');
  const [error, setError] = useState('');

  const handleSave = () => {
    const trimmed = inputKey.trim();
    if (!trimmed) {
      setError('Lütfen geçerli bir API anahtarı girin.');
      return;
    }
    localStorage.setItem('gemini-api-key', trimmed);
    onSave(trimmed);
  };

  return (
    <div className="min-h-[420px] w-full px-1 lg:min-h-[520px]">
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)] md:items-center">
        <div className="dashboard-panel overflow-hidden px-6 py-7 text-center md:px-7 md:py-8 md:text-left">
          <div
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl md:mx-0"
            style={{
              background:
                'linear-gradient(135deg, var(--theme-accent) 0%, rgba(255,255,255,0.05) 100%)',
              boxShadow: '0 0 40px var(--theme-accent, rgba(99,102,241,0.4))',
            }}
          >
            <Key size={36} className="text-white" />
          </div>

          <div className="mt-5">
            <h2 className="mb-2 text-lg sm:text-2xl font-black tracking-tight text-white md:text-3xl">
              GEMINI API ANAHTARI
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-white/55 md:text-base">
              Yapay zeka içgörülerini kullanmak için Google Gemini API anahtarınızı girin. Anahtar
              yalnızca tarayıcınızda saklanır ve bu ekranı geçtikten sonra size doğal dil analiz
              paneli açılır.
            </p>
          </div>
        </div>

        <div
          className="fintech-card neo-glass space-y-4 rounded-[28px] p-5 md:p-6"
          style={{
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div className="space-y-1">
            <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-white/40">
              Kurulum
            </div>
            <p className="text-sm leading-relaxed text-white/55">
              Anahtarı ekleyin, ardından AI özetleri ve soru-cevap paneli anında hazır olsun.
            </p>
          </div>

          <div
            className="fintech-card neo-glass flex items-center gap-2 rounded-2xl p-1"
            style={{
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <Key size={16} className="ml-3 flex-shrink-0 text-white/30" />
            <input
              type="password"
              className="flex-1 bg-transparent py-3 pr-3 text-sm text-white outline-none placeholder:text-white/25"
              placeholder="AIza..."
              value={inputKey}
              onChange={(e) => {
                setInputKey(e.target.value);
                setError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          {error && (
            <p className="flex items-center gap-1.5 px-1 text-xs text-red-400">
              <AlertCircle size={12} /> {error}
            </p>
          )}

          <button
            onClick={handleSave}
            className="w-full rounded-xl py-3 text-sm font-black uppercase tracking-tight text-white transition-all hover:opacity-90 active:scale-95"
            style={{
              background:
                'linear-gradient(135deg, var(--theme-accent) 0%, rgba(255,255,255,0.1) 100%)',
            }}
          >
            Kaydet ve Başla
          </button>

          <p className="text-center text-xs text-white/25 md:text-left">
            Anahtarınızı{' '}
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/50 underline hover:text-white/80"
            >
              Google AI Studio
            </a>
            'dan ücretsiz alabilirsiniz.
          </p>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export const YapayZekaTab: React.FC<YapayZekaTabProps> = memo(
  ({ reportData, selectedFlag, personName, apiKey: apiKeyProp }) => {
    // ------------------------------------------------------------------
    // State
    // ------------------------------------------------------------------
    const [storedKey, setStoredKey] = useState<string>(
      () => apiKeyProp ?? ENV_GEMINI_KEY ?? localStorage.getItem('gemini-api-key') ?? ''
    );
    const [insights, setInsights] = useState<AIInsights | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Natural language query
    const [queryText, setQueryText] = useState('');
    const [queryLoading, setQueryLoading] = useState(false);
    const [qaPairs, setQaPairs] = useState<QAPair[]>([]);

    // Cache: key -> AIInsights
    const cache = useRef<Record<string, AIInsights>>({});
    const generationSequence = useRef(0);

    const reportFingerprint = JSON.stringify({
      startDate: reportData.startDate,
      endDate: reportData.endDate,
      currencyCode: reportData.currencyCode,
      currencySymbol: reportData.currencySymbol,
      totalSpent: reportData.totalSpent,
      totalExpense: reportData.totalExpense,
      totalRefund: reportData.totalRefund,
      categorizedInflow: reportData.categorizedInflow,
      netSpending: reportData.netSpending,
      unclassifiedInflow: reportData.unclassifiedInflow,
      historicalMonthlyAverage: reportData.historicalMonthlyAverage,
      categories: reportData.categories.map((category) => [
        category.categoryId,
        category.categoryName,
        category.totalAmount,
        category.transactions.length,
        category.previousAmount,
        category.trendPct,
      ]),
    });
    const cacheKey = `${selectedFlag}:${personName}:${reportFingerprint}`;
    const activeCacheKey = useRef(cacheKey);
    activeCacheKey.current = cacheKey;

    // Category deep-dive state
    const [deepDiveCategory, setDeepDiveCategory] = useState<string | null>(null);
    const [deepDiveText, setDeepDiveText] = useState<string>('');
    const [deepDiveLoading, setDeepDiveLoading] = useState(false);

    // Weekly digest copy state
    const [copied, setCopied] = useState(false);

    // ------------------------------------------------------------------
    // Unified AI caller
    //
    // Strategy (in order):
    //   1. Server proxy  /api/ai/generate  — handles Gemini + Groq server-side,
    //      no CORS issues, API keys never leave the server.
    //   2. Client-side Gemini — fallback if server has no key configured
    //      (uses user-supplied key from env var or localStorage).
    // ------------------------------------------------------------------
    const callAI = useCallback(
      async (prompt: string): Promise<string> => {
        // 1. Try server proxy (preferred path — no CORS, no key exposure)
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

          // 503 with error:'no_server_key' means server has no keys configured —
          // fall through to client-side. Any other non-ok status is a real error.
          if (resp.status !== 503) {
            const errData = await resp.json().catch(() => ({}));
            throw new Error(errData.error || `Sunucu hatası: ${resp.status}`);
          }
        } catch (err) {
          // Re-throw real errors; swallow only the "no server key" 503 path
          if (err instanceof Error && !err.message.includes('no_server_key')) {
            // Network error reaching our own server (e.g., offline) — fall through
            // to client-side so the user's own key can still work.
            const isServerReachError =
              err.message.toLowerCase().includes('load failed') ||
              err.message.toLowerCase().includes('networkerror') ||
              err.message.toLowerCase().includes('failed to fetch');
            if (!isServerReachError) throw err;
          }
        }

        // 2. Client-side Gemini fallback (user's own key)
        // Use || so empty-string ENV_GEMINI_KEY correctly falls through to storedKey
        const geminiKey = apiKeyProp || ENV_GEMINI_KEY || storedKey;
        if (!geminiKey) throw new Error('API anahtarı bulunamadı.');

        const genAI = new GoogleGenerativeAI(geminiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const result = await model.generateContent(prompt);
        return result.response.text();
      },
      [apiKeyProp, storedKey]
    );

    // ------------------------------------------------------------------
    // Generate insights
    // ------------------------------------------------------------------
    const generateInsights = useCallback(
      async (force = false) => {
        const requestId = ++generationSequence.current;
        const requestCacheKey = cacheKey;

        if (!force && cache.current[cacheKey]) {
          setInsights(cache.current[cacheKey]);
          setError(null);
          setLoading(false);
          return;
        }

        setLoading(true);
        setError(null);

        try {
          const prompt = buildPrompt(reportData, personName);
          const text = await callAI(prompt);
          const parsed = parseAIResponse(text, reportData);
          if (requestId !== generationSequence.current || activeCacheKey.current !== requestCacheKey) return;
          // Keep only a small recent window; each key includes a content fingerprint.
          if (!cache.current[requestCacheKey] && Object.keys(cache.current).length >= 12) {
            delete cache.current[Object.keys(cache.current)[0]];
          }
          cache.current[requestCacheKey] = parsed;
          setInsights(parsed);
        } catch (err: unknown) {
          if (requestId !== generationSequence.current || activeCacheKey.current !== requestCacheKey) return;
          const msg =
            err instanceof Error ? err.message : 'Bilinmeyen bir hata oluştu.';
          setError(`Yapay zeka yanıtı alınamadı: ${msg}`);
        } finally {
          if (requestId === generationSequence.current && activeCacheKey.current === requestCacheKey) {
            setLoading(false);
          }
        }
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [apiKeyProp, storedKey, cacheKey, personName, reportData, callAI]
    );

    // Auto-generate on mount / flag / data change.
    // Always attempt — server proxy handles the case where there's no client key.
    useEffect(() => {
      generateInsights(false);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cacheKey, storedKey, apiKeyProp]);

    // ------------------------------------------------------------------
    // Natural language query
    // ------------------------------------------------------------------
    const handleQuery = useCallback(async () => {
      const trimmed = queryText.trim();
      if (!trimmed || queryLoading) return;

      setQueryLoading(true);
      setQueryText('');

      try {
        const prompt = buildQueryPrompt(reportData, personName, trimmed);
        const answer = (await callAI(prompt)).trim();

        setQaPairs((prev) => {
          const updated = [...prev, { soru: trimmed, cevap: answer }];
          return updated.slice(-3);
        });
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Bilinmeyen bir hata oluştu.';
        setQaPairs((prev) => {
          const updated = [...prev, { soru: trimmed, cevap: `Hata: ${msg}` }];
          return updated.slice(-3);
        });
      } finally {
        setQueryLoading(false);
      }
    }, [queryText, queryLoading, callAI, reportData, personName]);

    // ------------------------------------------------------------------
    // Category deep-dive
    // ------------------------------------------------------------------
    const handleDeepDive = useCallback(
      async (categoryName: string) => {
        const category = reportData.categories.find((c) => c.categoryName === categoryName);
        if (!category) return;

        setDeepDiveCategory(categoryName);
        setDeepDiveText('');
        setDeepDiveLoading(true);

        try {
          const prompt = buildCategoryDeepDivePrompt(category, reportData, personName);
          const text = await callAI(prompt);
          setDeepDiveText(text.trim());
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Hata oluştu.';
          setDeepDiveText(`Hata: ${msg}`);
        } finally {
          setDeepDiveLoading(false);
        }
      },
      [reportData, personName, callAI]
    );

    // ------------------------------------------------------------------
    // Copy weekly digest to clipboard
    // ------------------------------------------------------------------
    const handleCopyDigest = useCallback(async () => {
      if (!insights?.haftalikOzet) return;
      const topCat = reportData.categories[0];
      const lines = [
        `📊 Harcama Bültenim`,
        `📅 ${reportData.startDate} — ${reportData.endDate}`,
        ``,
        `💰 Brüt gider: ${formatCurrency(reportData.totalExpense ?? reportData.totalSpent, reportData.currencySymbol)}`,
        topCat
          ? `🏆 En Çok: ${topCat.categoryName} (${formatCurrency(topCat.totalAmount, reportData.currencySymbol)})`
          : '',
        ``,
        `"${insights.haftalikOzet}"`,
        ``,
        `— HarcamaTakip`,
      ]
        .filter(Boolean)
        .join('\n');

      try {
        await navigator.clipboard.writeText(lines);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Clipboard API not available in this context
      }
    }, [insights, reportData]);

    // ------------------------------------------------------------------
    // No API key — show setup only when server proxy is also unavailable.
    // The server proxy is tried first; if it returns 503 (no server key)
    // and the client also has no key, generateInsights sets an error.
    // We show the setup screen upfront only when we're certain the server
    // won't help (i.e., no client key AND no VITE_GEMINI_API_KEY).
    // In practice this screen appears for self-hosted installs without
    // any env vars configured.
    // ------------------------------------------------------------------
    if (!storedKey && !apiKeyProp && !ENV_GEMINI_KEY) {
      return (
        <ApiKeySetup
          onSave={(key) => {
            setStoredKey(key);
          }}
        />
      );
    }

    // ------------------------------------------------------------------
    // Render
    // ------------------------------------------------------------------
    return (
      <div className="space-y-5 pb-8 lg:space-y-6">
        {/* ── Header bar ── */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Sparkles
              size={18}
              style={{ color: 'var(--theme-accent)' }}
            />
            <span className="font-black tracking-tight text-neutral-700 uppercase text-sm">
              Yapay Zeka İçgörüleri
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!ENV_GEMINI_KEY && (
              <button
                onClick={() => {
                  localStorage.removeItem('gemini-api-key');
                  setStoredKey('');
                  setInsights(null);
                  setError(null);
                  setQaPairs([]);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white/40 hover:text-white/70 text-xs font-semibold transition-colors"
                title="API Anahtarını Değiştir"
              >
                <Key size={12} />
                <span className="hidden sm:inline">Anahtar</span>
              </button>
            )}
            <button
              onClick={() => generateInsights(true)}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white/60 hover:text-white text-xs font-bold uppercase tracking-wide transition-all hover:bg-white/5 disabled:opacity-40"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Yenile
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.92fr)] lg:items-start lg:gap-6">
          <div className="space-y-5">
            {/* ── Error state ── */}
            {error && !loading && (
              <div
                className="fintech-card neo-glass rounded-2xl p-5 flex items-start gap-3"
                style={{ border: '1px solid rgba(239,68,68,0.3)' }}
              >
                <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-red-300 text-sm font-semibold mb-1">Hata Oluştu</p>
                  <p className="text-red-400/70 text-xs leading-relaxed">{error}</p>
                </div>
                <button
                  onClick={() => generateInsights(true)}
                  className="text-red-400 hover:text-red-300 text-xs font-bold uppercase tracking-wide whitespace-nowrap transition-colors"
                >
                  Tekrar Dene
                </button>
              </div>
            )}

            {/* ── Loading skeletons ── */}
            {loading && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-white/40 text-xs">
                  <Sparkles size={13} className="animate-pulse" style={{ color: 'var(--theme-accent)' }} />
                  Analiz ediliyor…
                </div>
                <SkeletonCard lines={3} />
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
                  <SkeletonCard lines={4} />
                  <SkeletonCard lines={4} />
                  <SkeletonCard lines={4} />
                </div>
                <SkeletonCard lines={2} />
                <SkeletonCard lines={2} />
              </div>
            )}

            {/* ── Insights ── */}
            {!loading && insights && (
              <>
                {/* ── Haftalık Bülten (Weekly Digest) ── */}
                {insights.haftalikOzet && (
                  <div
                    className="fintech-card neo-glass rounded-2xl p-5 relative overflow-hidden"
                    style={{
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderTop: '2px solid var(--theme-accent)',
                      background:
                        'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, transparent 60%)',
                    }}
                  >
                    <div
                      className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-3xl pointer-events-none"
                      style={{ background: 'var(--theme-accent)', opacity: 0.12 }}
                    />
                    <div className="relative">
                      <div className="flex items-center justify-between mb-3">
                        <SectionHeader
                          icon={<CalendarDays size={16} className="text-white" />}
                          title="Bülten"
                          subtitle={`${reportData.startDate} — ${reportData.endDate}`}
                        />
                        <button
                          onClick={handleCopyDigest}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide transition-all hover:bg-white/10"
                          style={{ color: copied ? '#34d399' : 'rgba(255,255,255,0.5)' }}
                          title="Bülteni kopyala"
                        >
                          {copied ? <Check size={13} /> : <Copy size={13} />}
                          {copied ? 'Kopyalandı' : 'Kopyala'}
                        </button>
                      </div>
                      <p className="text-white/80 text-sm leading-relaxed mb-4">
                        {insights.haftalikOzet}
                      </p>
                      <div className="flex flex-wrap gap-4">
                        <div>
                          <div className="text-white/35 text-[10px] uppercase tracking-widest mb-0.5">Brüt Gider</div>
                          <div className="text-white font-black text-sm">{formatCurrency(reportData.totalExpense ?? reportData.totalSpent, reportData.currencySymbol)}</div>
                        </div>
                        {reportData.categories[0] && (
                          <div>
                            <div className="text-white/35 text-[10px] uppercase tracking-widest mb-0.5">En Büyük Kategori</div>
                            <div className="text-white font-black text-sm">{reportData.categories[0].categoryName}</div>
                          </div>
                        )}
                        {reportData.historicalMonthlyAverage !== undefined && reportData.historicalMonthlyAverage > 0 && (
                          <div>
                        <div className="text-white/35 text-[10px] uppercase tracking-widest mb-0.5">Önceki 3 Ay Ort.</div>
                            <div className="text-white font-black text-sm">{formatCurrency(reportData.historicalMonthlyAverage, reportData.currencySymbol)}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Anomali Uyarıları ── */}
                {insights.anomaliler.length > 0 && (
                  <div
                    className="fintech-card neo-glass rounded-2xl p-5"
                    style={{
                      border: '1px solid rgba(239,68,68,0.2)',
                      borderTop: '2px solid #ef4444',
                    }}
                  >
                    <SectionHeader
                      icon={<AlertTriangle size={16} className="text-white" />}
                      title="Anomali Uyarıları"
                      subtitle={`${insights.anomaliler.length} kategoride alışılmadık artış`}
                    />
                    <div className="space-y-3">
                      {insights.anomaliler.map((a, i) => (
                        <div
                          key={i}
                          className="rounded-xl p-3"
                          style={{
                            background: 'rgba(239,68,68,0.07)',
                            border: '1px solid rgba(239,68,68,0.15)',
                          }}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-white font-bold text-sm">{a.kategori}</span>
                            <span className="text-red-400 font-black text-sm">{a.artis}</span>
                          </div>
                          <p className="text-white/60 text-xs leading-relaxed">{a.aciklama}</p>
                          <p className="text-white/35 text-xs mt-1.5">💡 {a.oneri}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Harcama Özeti ── */}
                <div
                  className="fintech-card neo-glass rounded-2xl p-5"
                  style={{
                    border: '1px solid rgba(255,255,255,0.07)',
                    borderTop: '2px solid var(--theme-accent)',
                  }}
                >
                  <SectionHeader
                    icon={<Brain size={16} className="text-white" />}
                    title="Harcama Özeti"
                    subtitle="AI tarafından oluşturuldu"
                  />
                  <p className="text-white/80 text-sm leading-relaxed">{insights.ozet}</p>
                </div>

                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'var(--theme-accent)', opacity: 0.9 }}
                    >
                      <Lightbulb size={16} className="text-white" />
                    </div>
                    <div>
                      <h3 className="font-black tracking-tight text-white uppercase text-sm leading-tight">
                        Tasarruf Önerileri
                      </h3>
                      <p className="text-white/40 text-xs mt-0.5">En fazla 3 veri dayanaklı öneri; tutar tahmini içermez</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
                    {insights.oneriler.map((oneri, i) => (
                      <div
                        key={i}
                        className="fintech-card neo-glass rounded-2xl p-4 flex flex-col gap-3 group hover:bg-white/5 transition-colors"
                        style={{
                          border: '1px solid rgba(255,255,255,0.06)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className="text-xs font-black uppercase tracking-tight leading-tight"
                            style={{ color: 'var(--theme-accent)' }}
                          >
                            {oneri.baslik}
                          </span>
                          <ChevronRight
                            size={14}
                            className="text-white/20 flex-shrink-0 group-hover:text-white/50 transition-colors mt-0.5"
                          />
                        </div>
                        <p className="text-white/60 text-xs leading-relaxed flex-1">
                          {oneri.aciklama}
                        </p>
                        <div
                          className="rounded-lg px-3 py-1.5"
                          style={{
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.08)',
                          }}
                        >
                          <span className="text-white/40 text-xs">Veri dayanağı: </span>
                          <span className="text-white/75 text-xs">{oneri.kanıt}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="fintech-card neo-glass rounded-2xl p-5"
                  style={{
                    border: '1px solid rgba(255,255,255,0.07)',
                    borderLeft: '3px solid #f59e0b',
                  }}
                >
                  <SectionHeader
                    icon={<AlertCircle size={16} className="text-white" />}
                    title="Dikkat Çekici Hareketler"
                    subtitle="Alışılmadık örüntüler"
                  />
                  <p className="text-white/75 text-sm leading-relaxed">
                    {insights.dikkatCekici}
                  </p>
                </div>

                <div
                  className="fintech-card neo-glass rounded-2xl p-5"
                  style={{
                    border: '1px solid rgba(255,255,255,0.07)',
                    borderLeft: '3px solid #34d399',
                  }}
                >
                  <SectionHeader
                    icon={<TrendingUp size={16} className="text-white" />}
                    title="Dönem Yorumu"
                    subtitle="Bu dönemin finansal karakteri"
                  />
                  <p className="text-white/75 text-sm leading-relaxed">
                    {insights.aylikYorum}
                  </p>
                </div>

                {/* ── Kategori Analizi (Deep-Dive) ── */}
                {reportData.categories.length > 0 && (
                  <div
                    className="fintech-card neo-glass rounded-2xl p-5"
                    style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    <SectionHeader
                      icon={<BarChart2 size={16} className="text-white" />}
                      title="Kategori Analizi"
                      subtitle="Bir kategori seçerek detaylı AI analizi görün"
                    />
                    <div className="flex flex-wrap gap-2 mb-4">
                      {reportData.categories.slice(0, 12).map((cat) => (
                        <button
                          key={cat.categoryName}
                          onClick={() => handleDeepDive(cat.categoryName)}
                          className={`text-xs px-3 py-1.5 rounded-full font-semibold transition-all ${
                            deepDiveCategory === cat.categoryName
                              ? ''
                              : 'text-gray-700 dark:text-white/70'
                          }`}
                          style={
                            deepDiveCategory === cat.categoryName
                              ? {
                                  background: 'var(--theme-accent)',
                                  color: 'white',
                                  border: '1px solid transparent',
                                }
                              : {
                                  background: 'rgba(0,0,0,0.05)',
                                  border: '1px solid rgba(0,0,0,0.12)',
                                }
                          }
                        >
                          {cat.categoryName}
                        </button>
                      ))}
                    </div>

                    {deepDiveCategory && (
                      <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                        {deepDiveLoading ? (
                          <SkeletonCard lines={3} />
                        ) : deepDiveText ? (
                          <>
                            <div className="text-white/35 text-[10px] uppercase tracking-widest font-black mb-2">
                              {deepDiveCategory} — Detaylı Analiz
                            </div>
                            <p className="text-white/80 text-sm leading-relaxed">{deepDiveText}</p>
                          </>
                        ) : null}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="space-y-5 lg:sticky lg:top-6">
            {(insights || !loading) && (
              <div
                className="fintech-card neo-glass rounded-2xl p-5"
                style={{
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <SectionHeader
                  icon={<MessageSquare size={16} className="text-white" />}
                  title="Doğal Dil Sorgu"
                  subtitle="Harcamalarınız hakkında soru sorun"
                />

                {qaPairs.length > 0 && (
                  <div className="mx-auto mb-4 max-w-2xl space-y-3 lg:max-w-none">
                    {qaPairs.map((pair, i) => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-end">
                          <div
                            className="max-w-[92%] rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm font-medium text-white md:max-w-[88%]"
                            style={{
                              background:
                                'linear-gradient(135deg, var(--theme-accent) 0%, rgba(255,255,255,0.05) 100%)',
                            }}
                          >
                            {pair.soru}
                          </div>
                        </div>
                        <div className="flex justify-start">
                          <div
                            className="max-w-[92%] rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm leading-relaxed text-white/80 md:max-w-[88%]"
                            style={{
                              background: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(255,255,255,0.08)',
                            }}
                          >
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <Sparkles
                                size={11}
                                style={{ color: 'var(--theme-accent)' }}
                              />
                              <span
                                className="text-xs font-bold uppercase tracking-wide"
                                style={{ color: 'var(--theme-accent)' }}
                              >
                                AI
                              </span>
                            </div>
                            {pair.cevap}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  className="flex items-center gap-2 rounded-xl p-1"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <input
                    type="text"
                    className="flex-1 bg-transparent text-white placeholder-white/25 text-sm py-2.5 pl-3 outline-none"
                    placeholder="Geçen aya göre ne kadar fazla harcadım?"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleQuery();
                      }
                    }}
                    disabled={queryLoading}
                  />
                  <button
                    onClick={handleQuery}
                    disabled={queryLoading || !queryText.trim()}
                    className="flex items-center justify-center w-9 h-9 rounded-lg flex-shrink-0 transition-all hover:opacity-90 active:scale-95 disabled:opacity-30"
                    style={{ background: 'var(--theme-accent)' }}
                  >
                    {queryLoading ? (
                      <RefreshCw size={15} className="text-white animate-spin" />
                    ) : (
                      <Send size={15} className="text-white" />
                    )}
                  </button>
                </div>

                {qaPairs.length === 0 && !queryLoading && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {[
                      'En çok harcadığım kategori hangisi?',
                      'Geçen aya göre durumum nasıl?',
                      'Nerede tasarruf edebilirim?',
                    ].map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => setQueryText(suggestion)}
                        className="text-xs px-3 py-1.5 rounded-full text-white/50 hover:text-white/80 transition-colors"
                        style={{
                          background: 'rgba(255,255,255,0.04)',
                          border: '1px solid rgba(255,255,255,0.07)',
                        }}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

YapayZekaTab.displayName = 'YapayZekaTab';

export default YapayZekaTab;
