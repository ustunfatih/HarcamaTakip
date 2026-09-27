import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useModalOpen } from '../hooks/useModalOpen';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Brain,
  CalendarRange,
  Activity,
  Download,
  FileSearch,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { ReportBrief, ReportBriefComparison, ReportBriefDriver, ReportBriefSmallLeak } from '../types';
import { GlassButton } from './ui/GlassButton';
import { GlassEffect } from './ui/GlassEffect';
import { Heading, Text } from './ui/Typography';

type AiSummarySource = 'server' | 'client' | 'rule';
type AiSummaryCacheEntry = { text: string; source: AiSummarySource };

const aiSummaryCache = new Map<string, AiSummaryCacheEntry>();
const MAX_AI_SUMMARY_CACHE_ENTRIES = 12;
const ENV_GEMINI_KEY: string = import.meta.env.VITE_GEMINI_API_KEY ?? '';

type ReportBriefSheetProps = {
  brief: ReportBrief | null;
  isOpen: boolean;
  onClose: () => void;
};

type ReportBriefEntryCardProps = {
  brief: ReportBrief | null;
  onOpen: () => void;
};

const moneyFormatter = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const formatMoney = (amount: number, symbol = '₺') => `${symbol}${moneyFormatter.format(Math.round(amount))}`;

const toneLabel = {
  category: 'Kategori',
  merchant: 'Satıcı',
};

const getClientGeminiKey = (): string => {
  if (ENV_GEMINI_KEY) return ENV_GEMINI_KEY;
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem('gemini-api-key') ?? '';
};

const buildClientAiPrompt = (brief: ReportBrief): string => {
  const symbol = brief.currencySymbol || '₺';
  const growthDrivers = brief.growthDrivers
    .slice(0, 4)
    .map((driver) => `- ${driver.label}: ${formatMoney(driver.amountDelta, symbol)}`)
    .join('\n');
  const smallLeaks = brief.smallLeaks
    .slice(0, 3)
    .map((leak) => `- ${leak.merchantName}: seçili dönem hızının aylık eşdeğeri ${formatMoney(leak.monthlyImpact, symbol)}`)
    .join('\n');
  const budgetRisks = brief.budgetRiskCategories
    .slice(0, 3)
    .map((risk) => `- ${risk.categoryName}: tahmini kullanım %${Math.round(risk.projectedUsagePct)}`)
    .join('\n');
  const positiveHighlights = brief.positiveHighlights
    .slice(0, 3)
    .map((highlight) => `- ${highlight.title}: ${highlight.description}`)
    .join('\n');
  const monthlyNarrative = brief.monthlyNarrative
    ? [
        brief.monthlyNarrative.executiveSummary,
        brief.monthlyNarrative.keyTakeaway,
        brief.monthlyNarrative.spendingStory,
        brief.monthlyNarrative.actionFocus,
      ].map((line) => `- ${line}`).join('\n')
    : '- Aylık anlatı henüz yok.';

  return `Sen kişisel finans verisini açıklayan bir asistansın. Aşağıdaki harcama özeti için Türkçe 3 kısa cümlelik bir yönetici yorumu yaz.
Kurallar:
- Dil sade ve anlaşılır olsun.
- İlk cümle mevcut durumu anlatsın.
- İkinci cümle en büyük baskıyı veya fırsatı söylesin.
- Üçüncü cümle tek bir net aksiyon önerisi versin.
- Verinin göstermediği neden, alışkanlık, gereksiz harcama, tasarruf tutarı veya hedef uydurma.
- Harcama düşüşünü tasarruf diye adlandırma.
- Aylık eşdeğeri tahmin gibi sunma; seçili dönem hızının matematiksel uyarlaması olduğunu belirt.

Seçili dönem: ${brief.selectedRangeSummary.periodLabel}
Toplam harcama: ${formatMoney(brief.selectedRangeSummary.totalSpent, symbol)}
Günlük ortalama: ${formatMoney(brief.selectedRangeSummary.dailyAverage, symbol)}

Haftalık karşılaştırma:
- ${brief.fixedWeeklyComparison.summaryText}
- ${brief.fixedWeeklyComparison.driverSummary}

Aylık karşılaştırma:
- ${brief.fixedMonthlyComparison.summaryText}
- ${brief.fixedMonthlyComparison.driverSummary}

En büyük artış sürücüleri:
${growthDrivers || '- Belirgin artış sürücüsü yok'}

Sık küçük tutarlı işlem örüntüleri:
${smallLeaks || '- Bu ölçüte uyan işlem grubu yok'}

Bütçe riski:
${budgetRisks || '- Belirgin bütçe riski görünmüyor'}

Diğer gözlenen sinyaller:
${positiveHighlights || '- Ek sinyal bulunmuyor'}

Aylık anlatı:
${monthlyNarrative}`;
};

const generateClientAiSummary = async (brief: ReportBrief, signal: AbortSignal): Promise<string | null> => {
  const apiKey = getClientGeminiKey();
  if (!apiKey || signal.aborted) return null;

  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  if (signal.aborted) return null;

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const result = await model.generateContent(buildClientAiPrompt(brief));

  if (signal.aborted) return null;

  const text = result.response.text().trim();
  return text || null;
};

const buildRuleBasedAiSummary = (brief: ReportBrief): string => {
  const symbol = brief.currencySymbol || '₺';
  const trendSentence = `${brief.selectedRangeSummary.periodLabel} döneminde toplam ${formatMoney(brief.selectedRangeSummary.totalSpent, symbol)} harcama yapıldı ve günlük ortalama ${formatMoney(brief.selectedRangeSummary.dailyAverage, symbol)} seviyesinde.`;

  const topGrowth = brief.growthDrivers[0];
  const topLeak = brief.smallLeaks[0];
  const topRisk = brief.budgetRiskCategories[0];

  const pressureSentence = topGrowth
    ? `En belirgin artış ${topGrowth.label} tarafında ${formatMoney(topGrowth.amountDelta, symbol)} olarak ölçüldü.`
    : topLeak
      ? `${topLeak.merchantName} ile ilişkili ${topLeak.occurrenceCount} küçük tutarlı işlem görüldü; aylık eşdeğer ${formatMoney(topLeak.monthlyImpact, symbol)} seçili dönem hızının matematiksel uyarlamasıdır.`
      : topRisk
        ? `${topRisk.categoryName} kategorisi ay sonu için %${Math.round(topRisk.projectedUsagePct)} kullanım riski taşıyor.`
        : 'Bu özetin eşikleriyle belirgin bir artış veya bütçe sinyali bulunmadı.';

  const actionSentence = topLeak
    ? `${topLeak.actionText} İşlemlerin kategori ve satıcı eşleşmelerini gözden geçirin.`
    : topRisk
      ? `${topRisk.actionText} Projeksiyonun geçerli bütçe ayına ve seçili kişi kapsamına uyduğunu kontrol edin.`
      : 'Karar vermeden önce kategori ataması eksik işlemleri ve önceki eş dönem kapsamını kontrol edin.';

  return `${trendSentence} ${pressureSentence} ${actionSentence}`;
};

const directionCopy = (comparison: ReportBriefComparison) => {
  if (comparison.direction === 'flat') return 'Değişim çok sınırlı';
  if (comparison.direction === 'new') return 'Yeni harcama oluştu';
  return comparison.direction === 'up' ? 'Toplam harcama yükseldi' : 'Toplam harcama gevşedi';
};

const Sparkline: React.FC<{ values: Array<{ label: string; value: number }> }> = ({ values }) => {
  const points = useMemo(() => {
    if (!values.length) return '';
    const width = 220;
    const height = 54;
    const maxValue = Math.max(...values.map((value) => value.value), 1);
    const step = values.length === 1 ? 0 : width / (values.length - 1);
    return values
      .map((value, index) => {
        const x = index * step;
        const y = height - (value.value / maxValue) * height;
        return `${x},${y}`;
      })
      .join(' ');
  }, [values]);

  if (!values.length) return null;

  return (
    <svg viewBox="0 0 220 56" className="h-14 w-full overflow-visible" preserveAspectRatio="none" aria-hidden="true">
      <polyline
        fill="none"
        stroke="rgba(59,130,246,0.25)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      <polyline
        fill="none"
        stroke="rgb(37,99,235)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};

const ComparisonBars: React.FC<{ comparison: ReportBriefComparison; currencySymbol: string }> = ({ comparison, currencySymbol }) => {
  const maxValue = Math.max(
    comparison.previousTotal,
    comparison.currentTotal,
    1
  );

  return (
    <div className="space-y-3">
      {comparison.chart.map((bar) => (
        <div key={bar.label} className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
            <span>{bar.label}</span>
            <span className="font-financial">{formatMoney(bar.value, currencySymbol)}</span>
          </div>
          <div className="h-2 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full ${bar.tone === 'current' ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
              style={{ width: `${Math.max(8, (bar.value / maxValue) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

const DriverRow: React.FC<{ driver: ReportBriefDriver; currencySymbol: string }> = ({ driver, currencySymbol }) => (
  <div className="rounded-2xl border border-black/5 dark:border-white/10 bg-white/75 dark:bg-zinc-900/60 p-3">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-400">{toneLabel[driver.scope]}</span>
          <span className="text-[10px] font-black uppercase tracking-[0.18em] text-red-500">Artış Sürücüsü</span>
        </div>
        <div className="mt-1 text-sm font-black text-[#191919] dark:text-white">{driver.label}</div>
        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{driver.reason}</div>
      </div>
      <div className="shrink-0 text-right">
        <div className="text-sm font-black text-red-500 font-financial">+{formatMoney(driver.amountDelta, currencySymbol)}</div>
        <div className="text-[11px] text-gray-400">önce {formatMoney(driver.previousAmount, currencySymbol)}</div>
      </div>
    </div>
  </div>
);

const SmallLeakRow: React.FC<{ leak: ReportBriefSmallLeak; currencySymbol: string }> = ({ leak, currencySymbol }) => (
  <div className="rounded-2xl border border-black/5 dark:border-white/10 bg-white/75 dark:bg-zinc-900/60 p-3">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-sm font-black text-[#191919] dark:text-white">{leak.merchantName}</div>
        <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">{leak.categoryName}</div>
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">{leak.frequencyLabel} · {leak.occurrenceCount} işlem</div>
        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{leak.actionText}</div>
      </div>
      <div className="shrink-0 text-right">
        <div className="text-sm font-black text-amber-500 font-financial">{formatMoney(leak.monthlyImpact, currencySymbol)}</div>
        <div className="text-[11px] text-gray-400">aylık eşdeğer</div>
      </div>
    </div>
  </div>
);

export const ReportBriefEntryCard: React.FC<ReportBriefEntryCardProps> = ({ brief, onOpen }) => (
  <GlassEffect variant="prominent" className="p-4 rounded-[28px] border border-black/5 dark:border-white/10 shadow-sm">
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="space-y-2 min-w-0">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-blue-600 dark:text-blue-300">
          <FileSearch size={12} />
          Rapor Özeti
        </div>
        <div>
          <Heading level={2} variant="title3" className="font-black tracking-tight">
            Harcama hikayesini tek akışta gör
          </Heading>
          <Text as="p" variant="subheadline" color="secondary" className="mt-1 leading-relaxed">
            Yönetici özeti, dönem karşılaştırmaları, sık işlem örüntüleri ve uygun olduğunda bütçe hızı aynı yerde.
          </Text>
        </div>
        {brief ? (
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
            <span className="rounded-full bg-black/5 dark:bg-white/8 px-3 py-1">{brief.selectedRangeSummary.periodLabel}</span>
            <span className="rounded-full bg-black/5 dark:bg-white/8 px-3 py-1">{formatMoney(brief.selectedRangeSummary.totalSpent, brief.currencySymbol)} toplam</span>
            <span className="rounded-full bg-black/5 dark:bg-white/8 px-3 py-1">{brief.growthDrivers.length} artış sürücüsü</span>
          </div>
        ) : (
          <div className="text-xs font-semibold text-gray-400">Rapor özeti hazırlanıyor...</div>
        )}
      </div>
      <GlassButton
        variant="primary"
        icon={<ArrowUpRight size={16} />}
        onClick={onOpen}
        className="md:min-w-[180px]"
      >
        Özeti Aç
      </GlassButton>
    </div>
  </GlassEffect>
);

export const ReportBriefSheet: React.FC<ReportBriefSheetProps> = ({ brief, isOpen, onClose }) => {
  useModalOpen(isOpen);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [aiSource, setAiSource] = useState<AiSummarySource | null>(null);
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'previewing' | 'sharing'>('idle');
  const [pdfFeedback, setPdfFeedback] = useState<string>('');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef, isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !brief) return undefined;

    const cachedSummary = aiSummaryCache.get(brief.aiSummary.cacheKey);
    if (cachedSummary) {
      setAiSummary(cachedSummary.text);
      setAiSource(cachedSummary.source);
      setAiStatus('ready');
      return undefined;
    }

    setAiSummary(null);
    setAiSource(null);
    const controller = new AbortController();
    setAiStatus('loading');

    (async () => {
      let summary: string | null = null;
      let source: AiSummarySource | null = null;

      try {
        const response = await fetch('/api/reports/ai-summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ brief }),
          signal: controller.signal,
        });

        if (response.ok) {
          const payload = await response.json() as { summary?: string | null; source?: string };
          summary = payload.summary?.trim() || null;
          if (summary && (payload.source === 'server' || payload.source === 'rule')) source = payload.source;
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.warn('[ReportBrief] Server AI summary unavailable', error);
        }
      }

      if (!summary && !controller.signal.aborted) {
        try {
          summary = await generateClientAiSummary(brief, controller.signal);
          if (summary) {
            source = 'client';
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            console.warn('[ReportBrief] Client AI summary unavailable', error);
          }
        }
      }

      if (controller.signal.aborted) return;

      if (summary) {
        const resolvedSource = source || 'server';
        aiSummaryCache.set(brief.aiSummary.cacheKey, { text: summary, source: resolvedSource });
        if (aiSummaryCache.size > MAX_AI_SUMMARY_CACHE_ENTRIES) {
          aiSummaryCache.delete(aiSummaryCache.keys().next().value!);
        }
        setAiSummary(summary);
        setAiSource(resolvedSource);
        setAiStatus('ready');
        return;
      }

      const ruleSummary = buildRuleBasedAiSummary(brief);
      aiSummaryCache.set(brief.aiSummary.cacheKey, { text: ruleSummary, source: 'rule' });
      if (aiSummaryCache.size > MAX_AI_SUMMARY_CACHE_ENTRIES) {
        aiSummaryCache.delete(aiSummaryCache.keys().next().value!);
      }
      setAiSummary(ruleSummary);
      setAiSource('rule');
      setAiStatus('ready');
    })();

    return () => controller.abort();
  }, [brief, isOpen]);

  const handlePreviewPdf = async () => {
    if (!brief || pdfStatus !== 'idle') return;
    setPdfFeedback('PDF hazırlanıyor...');
    setPdfStatus('previewing');
    const previewWindow = typeof window !== 'undefined'
      ? window.open('', '_blank')
      : null;

    if (previewWindow) {
      previewWindow.document.title = 'PDF hazırlanıyor';
      previewWindow.document.body.innerHTML = '<div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 24px; color: #0f172a;">PDF hazırlanıyor...</div>';
    }

    try {
      const { previewReportBriefPdf } = await import('../services/reportBriefPdf');
      await previewReportBriefPdf(brief, previewWindow);
      setPdfFeedback('PDF önizlemesi açıldı.');
    } catch (error) {
      console.error('[ReportBrief] Failed to preview PDF:', error instanceof Error ? error.message : error, error);
      previewWindow?.close();
      setPdfFeedback('PDF önizlemesi açılamadı.');
    } finally {
      setPdfStatus('idle');
    }
  };

  const handleSharePdf = async () => {
    if (!brief || pdfStatus !== 'idle') return;
    setPdfFeedback('PDF hazırlanıyor...');
    setPdfStatus('sharing');
    const fallbackWindow = typeof window !== 'undefined'
      ? window.open('', '_blank')
      : null;

    if (fallbackWindow) {
      fallbackWindow.document.title = 'PDF hazırlanıyor';
      fallbackWindow.document.body.innerHTML = '<div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 24px; color: #0f172a;">PDF hazırlanıyor...</div>';
    }

    try {
      const { shareReportBriefPdf } = await import('../services/reportBriefPdf');
      const result = await shareReportBriefPdf(brief, fallbackWindow);
      setPdfFeedback(
        result === 'shared'
          ? 'PDF paylaşım sheet’i açıldı.'
          : result === 'downloaded'
            ? 'PDF indirildi.'
            : 'PDF açıldı.'
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        fallbackWindow?.close();
        setPdfFeedback('PDF paylaşımı iptal edildi.');
      } else {
        console.error('[ReportBrief] Failed to share PDF:', error instanceof Error ? error.message : error, error);
        fallbackWindow?.close();
        setPdfFeedback('PDF paylaşımı başarısız oldu.');
      }
    } finally {
      setPdfStatus('idle');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[110] flex items-end justify-center md:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            type="button"
            aria-label="Rapor özetini kapat"
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Rapor özeti"
            tabIndex={-1}
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="relative flex w-full max-w-[min(56rem,calc(100vw-1rem))] max-h-[92dvh] min-h-0 flex-col overflow-hidden rounded-t-[32px] md:rounded-[32px] outline-none"
          >
            <GlassEffect variant="prominent" className="flex h-full min-h-0 flex-1 flex-col rounded-inherit border border-white/15 bg-white/90 dark:bg-zinc-950/92">
              <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-black/5 dark:border-white/10 bg-white/85 px-5 py-4 backdrop-blur-xl dark:bg-zinc-950/85">
                <div className="min-w-0">
                  <Text variant="caption2" color="tertiary" className="font-black uppercase tracking-[0.24em]">
                    Rapor Özeti
                  </Text>
                  <Heading level={2} variant="title3" className="mt-1 truncate font-black tracking-tight">
                    {brief?.selectedRangeSummary.periodLabel || 'Rapor hazırlanıyor'}
                  </Heading>
                </div>
                <GlassButton
                  variant="secondary"
                  iconOnly
                  icon={<X size={16} />}
                  aria-label="Rapor özetini kapat"
                  onClick={onClose}
                />
              </div>

              <motion.div
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-4 [touch-action:pan-y] [-webkit-overflow-scrolling:touch] md:px-6"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.15 }}
              >
                {!brief ? (
                  <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white/80 dark:bg-zinc-900/60 p-6 text-center">
                    <div className="text-sm font-semibold text-gray-500 dark:text-gray-400">Rapor özeti hazırlanıyor...</div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)]">
                      <GlassEffect variant="regular" className="p-5 rounded-[28px] border border-black/5 dark:border-white/10">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0">
                            <Text variant="caption2" color="tertiary" className="font-black uppercase tracking-[0.24em]">
                              Yönetici Özeti
                            </Text>
                            <div className="mt-2 text-4xl font-black tracking-tighter text-[#191919] dark:text-white font-display">
                              {formatMoney(brief.selectedRangeSummary.totalSpent, brief.currencySymbol)}
                            </div>
                            <Text as="p" variant="subheadline" color="secondary" className="mt-2 max-w-2xl leading-relaxed">
                              {brief.selectedRangeSummary.summaryText}
                            </Text>
                          </div>
                          <div className="grid min-w-[180px] gap-2 sm:grid-cols-2 xl:grid-cols-1">
                            <div className="rounded-2xl bg-black/5 dark:bg-white/8 p-3">
                              <div className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-400">Günlük ortalama</div>
                              <div className="mt-1 text-lg font-black text-[#191919] dark:text-white font-financial">{formatMoney(brief.selectedRangeSummary.dailyAverage, brief.currencySymbol)}</div>
                            </div>
                            <div className="rounded-2xl bg-black/5 dark:bg-white/8 p-3">
                              <div className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-400">İşlem sayısı</div>
                              <div className="mt-1 text-lg font-black text-[#191919] dark:text-white">{brief.selectedRangeSummary.transactionCount}</div>
                            </div>
                          </div>
                        </div>
                        <div className="mt-5 rounded-2xl bg-blue-50/70 p-4 dark:bg-blue-500/10">
                          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-blue-600 dark:text-blue-300">
                            <CalendarRange size={13} />
                            Seçili dönem eğilimi
                          </div>
                          <div className="mt-3">
                            <Sparkline values={brief.selectedRangeSummary.dailyTrend} />
                          </div>
                        </div>
                        {brief.monthlyNarrative ? (
                          <div className="mt-4 rounded-2xl bg-emerald-50/70 p-4 dark:bg-emerald-500/10">
                            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
                              <FileSearch size={13} />
                              Aylık Anlatı
                            </div>
                            <div className="mt-3 space-y-2 text-sm font-semibold leading-relaxed text-gray-700 dark:text-gray-300">
                              <p>{brief.monthlyNarrative.keyTakeaway}</p>
                              <p>{brief.monthlyNarrative.spendingStory}</p>
                              <p className="text-emerald-700 dark:text-emerald-300">{brief.monthlyNarrative.actionFocus}</p>
                            </div>
                          </div>
                        ) : null}
                      </GlassEffect>

                      <GlassEffect variant="regular" className="p-5 rounded-[28px] border border-black/5 dark:border-white/10">
                        <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-violet-500">
                          <Brain size={14} />
                          AI Yorumu
                        </div>
                        <div className="mt-3 rounded-2xl bg-black/5 p-4 dark:bg-white/8 min-h-[180px]">
                          {aiStatus === 'ready' && aiSummary ? (
                            <Text as="p" variant="body" className="leading-relaxed">
                              {aiSummary}
                            </Text>
                          ) : (
                            <>
                              <Text as="p" variant="body" color="secondary" className="leading-relaxed">
                                {brief.aiSummary.fallbackText}
                              </Text>
                              <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-gray-400">
                                <Sparkles size={14} className={aiStatus === 'loading' ? 'animate-pulse' : ''} />
                                {aiStatus === 'error' ? 'AI yorumu şu an üretilemedi.' : 'AI yorumu arka planda hazırlanıyor.'}
                              </div>
                            </>
                          )}
                          {aiStatus === 'ready' && aiSource && (
                            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-gray-400">
                              <Sparkles size={14} />
                              {aiSource === 'server'
                                ? 'AI yorumu sunucuda üretildi.'
                                : aiSource === 'client'
                                  ? 'AI yorumu cihazda üretildi.'
                                  : 'AI servisi yanıt vermedi, akıllı özet otomatik üretildi.'}
                            </div>
                          )}
                        </div>
                      </GlassEffect>
                    </div>

                    <div className="grid gap-4 xl:grid-cols-2">
                      {[brief.fixedWeeklyComparison, brief.fixedMonthlyComparison].map((comparison) => (
                        <GlassEffect key={comparison.id} variant="regular" className="p-5 rounded-[28px] border border-black/5 dark:border-white/10">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <Text variant="caption2" color="tertiary" className="font-black uppercase tracking-[0.24em]">
                                {comparison.id === 'weekly' ? 'Sabit haftalık görünüm' : 'Sabit aylık görünüm'}
                              </Text>
                              <Heading level={3} variant="title3" className="mt-1 font-black tracking-tight">
                                {directionCopy(comparison)}
                              </Heading>
                            </div>
                            <div className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-black ${
                              comparison.direction === 'down'
                                ? 'bg-green-500/10 text-green-600 dark:text-green-300'
                                : comparison.direction === 'up'
                                  ? 'bg-red-500/10 text-red-500'
                                  : 'bg-black/5 text-gray-500 dark:bg-white/10 dark:text-gray-300'
                            }`}>
                              {comparison.direction === 'down' ? <TrendingDown size={13} /> : <TrendingUp size={13} />}
                              {comparison.deltaPct !== null ? `${comparison.deltaPct > 0 ? '+' : ''}%${comparison.deltaPct.toFixed(0)}` : 'Yeni'}
                            </div>
                          </div>
                          <Text as="p" variant="caption1" color="secondary" className="mt-3 leading-relaxed">
                            {comparison.comparisonLabel}
                          </Text>
                          <div className="mt-4">
                            <ComparisonBars comparison={comparison} currencySymbol={brief.currencySymbol} />
                          </div>
                          <div className="mt-4 rounded-2xl bg-black/5 p-4 dark:bg-white/8 space-y-2">
                            <div className="text-[11px] font-black uppercase tracking-[0.18em] text-gray-400">Bu farkın ana nedenleri</div>
                            <Text as="p" variant="caption1" className="leading-relaxed">{comparison.driverSummary}</Text>
                            <div className="text-[11px] font-black uppercase tracking-[0.18em] text-gray-400 pt-2">Ne yapmak mantıklı?</div>
                            <Text as="p" variant="caption1" className="leading-relaxed">{comparison.actionText}</Text>
                          </div>
                        </GlassEffect>
                      ))}
                    </div>

                    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                      <GlassEffect variant="regular" className="p-5 rounded-[28px] border border-black/5 dark:border-white/10">
                        <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-red-500">
                          <TrendingUp size={14} />
                          En Büyük Artış Sürücüleri
                        </div>
                        <div className="mt-4 space-y-3">
                          {brief.growthDrivers.length ? (
                            brief.growthDrivers.slice(0, 5).map((driver) => (
                              <DriverRow key={driver.id} driver={driver} currencySymbol={brief.currencySymbol} />
                            ))
                          ) : (
                            <div className="rounded-2xl bg-black/5 p-4 text-sm text-gray-500 dark:bg-white/8 dark:text-gray-400">
                              Belirgin bir artış sürücüsü görünmüyor.
                            </div>
                          )}
                        </div>
                      </GlassEffect>

                      <div className="space-y-4">
                        <GlassEffect variant="regular" className="p-5 rounded-[28px] border border-black/5 dark:border-white/10">
                          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-amber-500">
                            <Wallet size={14} />
                            Sık Küçük Tutarlı İşlemler
                          </div>
                          <div className="mt-4 space-y-3">
                            {brief.smallLeaks.length ? (
                              brief.smallLeaks.slice(0, 3).map((leak) => (
                                <SmallLeakRow key={leak.id} leak={leak} currencySymbol={brief.currencySymbol} />
                              ))
                            ) : (
                              <div className="rounded-2xl bg-black/5 p-4 text-sm text-gray-500 dark:bg-white/8 dark:text-gray-400">
                                Bu ölçüte uyan işlem grubu yok.
                              </div>
                            )}
                          </div>
                        </GlassEffect>

                        <GlassEffect variant="regular" className="p-5 rounded-[28px] border border-black/5 dark:border-white/10">
                          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-orange-500">
                            <ShieldAlert size={14} />
                            Bütçe Aşım Riski
                          </div>
                          <div className="mt-4 space-y-3">
                            {brief.budgetRiskCategories.length ? (
                              brief.budgetRiskCategories.map((risk) => (
                                <div key={risk.id} className="rounded-2xl border border-black/5 dark:border-white/10 bg-white/75 dark:bg-zinc-900/60 p-3">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <div className="text-sm font-black text-[#191919] dark:text-white">{risk.categoryName}</div>
                                      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{risk.actionText}</div>
                                    </div>
                                    <div className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${
                                      risk.riskLevel === 'high'
                                        ? 'bg-red-500/10 text-red-500'
                                        : risk.riskLevel === 'watch'
                                          ? 'bg-amber-500/10 text-amber-500'
                                          : 'bg-green-500/10 text-green-600 dark:text-green-300'
                                    }`}>
                                      %{Math.round(risk.projectedUsagePct)}
                                    </div>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <div className="rounded-2xl bg-black/5 p-4 text-sm text-gray-500 dark:bg-white/8 dark:text-gray-400">
                                Bütçe riski görünmüyor.
                              </div>
                            )}
                          </div>
                        </GlassEffect>

                        <GlassEffect variant="regular" className="p-5 rounded-[28px] border border-black/5 dark:border-white/10">
                          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-blue-600 dark:text-blue-300">
                            <Activity size={14} />
                            Dönem Sinyalleri
                          </div>
                          <div className="mt-4 space-y-3">
                            {brief.positiveHighlights.map((highlight) => (
                              <div key={highlight.id} className="rounded-2xl bg-blue-500/5 p-3">
                                <div className="text-sm font-black text-[#191919] dark:text-white">{highlight.title}</div>
                                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{highlight.description}</div>
                              </div>
                            ))}
                          </div>
                        </GlassEffect>
                      </div>
                    </div>

                    <GlassEffect variant="regular" className="p-5 rounded-[28px] border border-black/5 dark:border-white/10">
                      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div className="space-y-2 min-w-0">
                          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-blue-600 dark:text-blue-300">
                            <Download size={14} />
                            PDF Paylaşımı
                          </div>
                          <Heading level={3} variant="title3" className="font-black tracking-tight">
                            Mobil için optimize edilmiş PDF oluştur
                          </Heading>
                          <Text as="p" variant="subheadline" color="secondary" className="leading-relaxed">
                            İlk sayfada kısa yönetici özeti, devamında detay analiz yer alır. PDF mobil ekranlarda rahat okunacak dar sayfa oranıyla üretilir.
                          </Text>
                          {pdfFeedback && (
                            <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">{pdfFeedback}</div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <GlassButton
                            variant="secondary"
                            onClick={handlePreviewPdf}
                            loading={pdfStatus === 'previewing'}
                            icon={<FileSearch size={16} />}
                          >
                            PDF Önizle
                          </GlassButton>
                          <GlassButton
                            variant="primary"
                            onClick={handleSharePdf}
                            loading={pdfStatus === 'sharing'}
                            icon={<Download size={16} />}
                          >
                            PDF Paylaş
                          </GlassButton>
                        </div>
                      </div>
                    </GlassEffect>
                  </div>
                )}
              </motion.div>
            </GlassEffect>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ReportBriefSheet;
