import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Gauge,
  Landmark,
  ListChecks,
  Store,
  Users,
} from 'lucide-react';
import { MonthlyIntelligence } from '../types';
import { GlassEffect } from './ui/GlassEffect';

interface MonthlyIntelligencePanelProps {
  intelligence?: MonthlyIntelligence;
  compact?: boolean;
  selectedFlag?: string;
  currencySymbol?: string;
}

const moneyFormatter = new Intl.NumberFormat('tr-TR', {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const formatMoney = (value: number, symbol = '₺') => `${symbol}${moneyFormatter.format(Math.round(value))}`;

const severityClass = {
  info: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  watch: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
  high: 'bg-red-500/10 text-red-600 dark:text-red-300',
};

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string; subtitle?: string }> = ({ icon, title, subtitle }) => (
  <div className="flex items-start gap-3">
    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-black/5 text-gray-600 dark:bg-white/8 dark:text-gray-300">
      {icon}
    </div>
    <div className="min-w-0">
      <div className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-400">{title}</div>
      {subtitle ? <p className="mt-1 text-sm font-semibold leading-relaxed text-gray-600 dark:text-gray-300">{subtitle}</p> : null}
    </div>
  </div>
);

const Metric: React.FC<{ label: string; value: string; tone?: 'good' | 'warn' | 'bad' | 'neutral' }> = ({ label, value, tone = 'neutral' }) => {
  const color = tone === 'good' ? 'text-emerald-600 dark:text-emerald-300' : tone === 'warn' ? 'text-amber-600 dark:text-amber-300' : tone === 'bad' ? 'text-red-600 dark:text-red-300' : 'text-[#191919] dark:text-white';
  return (
    <div className="rounded-2xl bg-black/5 p-3 dark:bg-white/8">
      <div className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-400">{label}</div>
      <div className={`mt-1 text-lg font-black tracking-tight font-financial ${color}`}>{value}</div>
    </div>
  );
};

export const MonthlyIntelligencePanel: React.FC<MonthlyIntelligencePanelProps> = ({ intelligence, compact = false, selectedFlag = '', currencySymbol = '₺' }) => {
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);

  const topCategory = useMemo(() => {
    if (!intelligence?.categoryExplanations.length) return null;
    return intelligence.categoryExplanations[0];
  }, [intelligence]);

  if (!intelligence) {
    return (
      <GlassEffect variant="regular" className="rounded-[28px] border border-black/5 p-5 dark:border-white/10">
        <SectionHeader icon={<Activity size={16} />} title="Dönem Zekası" subtitle="Seçili dönem analizi hazırlanıyor..." />
      </GlassEffect>
    );
  }

  const visibleDrivers = intelligence.spendingDrivers.slice(0, compact ? 3 : 5);
  const visibleMerchants = intelligence.merchantBehavior.slice(0, compact ? 3 : 5);
  const visibleEvents = intelligence.anomalyTimeline.slice(0, compact ? 4 : 7);
  const visibleHousehold = intelligence.householdComparison.slice(0, 4);
  const visibleCategories = intelligence.categoryExplanations.slice(0, compact ? 4 : 8);

  return (
    <div className="space-y-4">
      <GlassEffect variant="prominent" className="rounded-[28px] border border-black/5 p-5 shadow-sm dark:border-white/10">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
          <div className="space-y-3">
            <SectionHeader
              icon={<ListChecks size={16} />}
              title="Dönem Anlatı Raporu"
              subtitle={intelligence.narrative.executiveSummary}
            />
            <div className="rounded-2xl bg-white/70 p-4 text-sm font-semibold leading-relaxed text-gray-700 dark:bg-zinc-900/60 dark:text-gray-300">
              <p>{intelligence.narrative.keyTakeaway}</p>
              <p className="mt-2">{intelligence.narrative.spendingStory}</p>
              <p className="mt-2 text-blue-600 dark:text-blue-300">{intelligence.narrative.actionFocus}</p>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <Metric
              label={intelligence.spendingTempo.elapsedDays > 0 ? 'Dönem Sonu Tempo' : 'Harcama Temposu'}
              value={intelligence.spendingTempo.elapsedDays > 0
                ? formatMoney(intelligence.spendingTempo.projectedTotal, currencySymbol)
                : 'Veri yok'}
              tone={intelligence.spendingTempo.status === 'fast' ? 'bad' : intelligence.spendingTempo.status === 'calm' ? 'good' : 'neutral'}
            />
            <Metric label="30 Günlük Sabit Gider" value={formatMoney(intelligence.scheduledCommand.next30DaysTotal, currencySymbol)} tone="warn" />
            <Metric label="Hesap Sağlığı" value={`${intelligence.accountHealth.warningCount} uyarı`} tone={intelligence.accountHealth.warningCount > 0 ? 'warn' : 'good'} />
          </div>
        </div>
      </GlassEffect>

      <div className="grid gap-4 xl:grid-cols-2">
        <GlassEffect variant="regular" className="rounded-[28px] border border-black/5 p-5 dark:border-white/10">
          <SectionHeader icon={<Gauge size={16} />} title="Harcama Sürücüleri" subtitle="Toplam farkı taşıyan kategori ve satıcılar." />
          <div className="mt-4 space-y-2">
            {visibleDrivers.length ? visibleDrivers.map((driver) => (
              <div key={driver.id} className="flex items-start justify-between gap-3 rounded-2xl bg-white/70 p-3 dark:bg-zinc-900/60">
                <div className="min-w-0">
                  <div className="text-sm font-black text-[#191919] dark:text-white">{driver.label}</div>
                  <div className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{driver.explanation}</div>
                </div>
                <div className={`shrink-0 text-right text-sm font-black font-financial ${driver.deltaAmount >= 0 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-300'}`}>
                  {driver.deltaAmount >= 0 ? '+' : '-'}{formatMoney(Math.abs(driver.deltaAmount), currencySymbol)}
                </div>
              </div>
            )) : (
              <div className="rounded-2xl bg-white/70 p-3 text-sm font-semibold text-gray-500 dark:bg-zinc-900/60 dark:text-gray-400">Belirgin sürücü bulunmadı.</div>
            )}
          </div>
        </GlassEffect>

        <GlassEffect variant="regular" className="rounded-[28px] border border-black/5 p-5 dark:border-white/10">
          <SectionHeader icon={<Store size={16} />} title="Satıcı Davranışı" subtitle="Yeni, sıklaşan veya düzenli hale gelen satıcılar." />
          <div className="mt-4 space-y-2">
            {visibleMerchants.length ? visibleMerchants.map((merchant) => (
              <div key={merchant.id} className="rounded-2xl bg-white/70 p-3 dark:bg-zinc-900/60">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-black text-[#191919] dark:text-white">{merchant.merchantName}</div>
                    <div className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{merchant.explanation}</div>
                  </div>
                  <div className="text-right text-sm font-black font-financial text-[#191919] dark:text-white">{formatMoney(merchant.totalAmount, currencySymbol)}</div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {merchant.categories.map((category) => (
                    <span key={category} className="rounded-full bg-black/5 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-gray-500 dark:bg-white/8 dark:text-gray-400">{category}</span>
                  ))}
                </div>
              </div>
            )) : (
              <div className="rounded-2xl bg-white/70 p-3 text-sm font-semibold text-gray-500 dark:bg-zinc-900/60 dark:text-gray-400">Satıcı davranışı için yeterli veri yok.</div>
            )}
          </div>
        </GlassEffect>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <GlassEffect variant="regular" className="rounded-[28px] border border-black/5 p-5 dark:border-white/10">
          <SectionHeader icon={<CalendarClock size={16} />} title="Sabit Gider Drift'i" subtitle={intelligence.scheduledCommand.pressureText} />
          <div className="mt-4 space-y-2">
            {intelligence.fixedCostDrift.slice(0, compact ? 4 : 6).map((item) => (
              <div key={item.id} className="rounded-2xl bg-white/70 p-3 dark:bg-zinc-900/60">
                <div className="flex justify-between gap-3">
                  <div>
                    <div className="text-sm font-black text-[#191919] dark:text-white">{item.merchantName}</div>
                    <div className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{item.explanation}</div>
                  </div>
                  <div className="text-right text-sm font-black font-financial text-amber-600 dark:text-amber-300">{formatMoney(item.currentAmount, currencySymbol)}</div>
                </div>
              </div>
            ))}
          </div>
        </GlassEffect>

        <GlassEffect variant="regular" className="rounded-[28px] border border-black/5 p-5 dark:border-white/10">
          <SectionHeader icon={<AlertTriangle size={16} />} title="Anomali Zaman Çizelgesi" subtitle="Seçili dönemde açıklama isteyen olaylar." />
          <div className="mt-4 space-y-2">
            {visibleEvents.map((event) => (
              <div key={event.id} className="rounded-2xl bg-white/70 p-3 dark:bg-zinc-900/60">
                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-wider ${severityClass[event.severity]}`}>{event.severity === 'high' ? 'Yüksek' : event.severity === 'watch' ? 'İzle' : 'Bilgi'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-black text-[#191919] dark:text-white">{event.title}</div>
                    <div className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{event.description}</div>
                  </div>
                  {event.amount ? <div className="shrink-0 text-xs font-black font-financial text-gray-500">{formatMoney(event.amount, currencySymbol)}</div> : null}
                </div>
              </div>
            ))}
          </div>
        </GlassEffect>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <GlassEffect variant="regular" className="rounded-[28px] border border-black/5 p-5 dark:border-white/10">
          <SectionHeader icon={<Users size={16} />} title="Hane Karşılaştırması" subtitle="YNAB flag bilgisine göre kişi dağılımı." />
          {selectedFlag ? (
            <p className="mt-4 rounded-2xl bg-white/70 p-3 text-sm font-semibold text-gray-500 dark:bg-zinc-900/60 dark:text-gray-400">
              Kişi filtresi açıkken hane payı hesaplanmıyor. Hane karşılaştırmasını görmek için kişi filtresini kaldırın.
            </p>
          ) : (
            <div className="mt-4 space-y-2">
              {visibleHousehold.map((member) => (
                <div key={member.id} className="rounded-2xl bg-white/70 p-3 dark:bg-zinc-900/60">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-black text-[#191919] dark:text-white">{member.label}</div>
                      <div className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{member.topCategoryName || 'Kategori yok'} · {member.transactionCount} işlem</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black font-financial text-[#191919] dark:text-white">{formatMoney(member.totalAmount, currencySymbol)}</div>
                      <div className="text-[11px] font-semibold text-gray-400">%{member.sharePct.toFixed(0)}</div>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/8">
                    <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.min(100, member.sharePct)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassEffect>

        <GlassEffect variant="regular" className="rounded-[28px] border border-black/5 p-5 dark:border-white/10">
          <SectionHeader icon={<Landmark size={16} />} title="Hesap Sağlığı" subtitle={intelligence.accountHealth.summary} />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Metric label="Toplam" value={formatMoney(intelligence.accountHealth.totalBalance, currencySymbol)} />
            <Metric label="Nakit" value={formatMoney(intelligence.accountHealth.cashBalance, currencySymbol)} tone="good" />
            <Metric label="Borç" value={formatMoney(intelligence.accountHealth.debtBalance, currencySymbol)} tone={intelligence.accountHealth.debtBalance > 0 ? 'warn' : 'good'} />
            <Metric label="Temizlenmemiş" value={formatMoney(intelligence.accountHealth.unclearedTotal, currencySymbol)} tone={intelligence.accountHealth.unclearedTotal > 500 ? 'warn' : 'neutral'} />
          </div>
        </GlassEffect>
      </div>

      <GlassEffect variant="regular" className="rounded-[28px] border border-black/5 p-5 dark:border-white/10">
        <SectionHeader icon={<Activity size={16} />} title="Kategoriyi Açıkla" subtitle={topCategory?.explanation || 'Kategori detayları hazırlanıyor.'} />
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {visibleCategories.map((category) => {
            const isOpen = expandedCategoryId === category.categoryId;
            return (
              <button
                key={category.categoryId}
                type="button"
                onClick={() => setExpandedCategoryId(isOpen ? null : category.categoryId)}
                className="rounded-2xl bg-white/70 p-3 text-left transition hover:bg-white dark:bg-zinc-900/60 dark:hover:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-black text-[#191919] dark:text-white">{category.categoryName}</div>
                    <div className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{category.explanation}</div>
                  </div>
                  {isOpen ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
                {isOpen ? (
                  <div className="mt-3 space-y-1.5 border-t border-black/5 pt-3 dark:border-white/10">
                    {category.topMerchants.map((merchant) => (
                      <div key={merchant.merchantName} className="flex justify-between gap-3 text-xs font-semibold text-gray-500 dark:text-gray-400">
                        <span>{merchant.merchantName} · {merchant.count} işlem</span>
                        <span className="font-financial">{formatMoney(merchant.amount, currencySymbol)}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>
      </GlassEffect>
    </div>
  );
};

export default MonthlyIntelligencePanel;
