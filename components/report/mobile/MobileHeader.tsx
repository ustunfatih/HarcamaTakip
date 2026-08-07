import React from 'react';
import { ArrowLeft, Bell, Palette, RefreshCw, Search, Settings } from 'lucide-react';
import { ReportData } from '../../../types';

const turkishMonth = (value: string | Date) =>
  new Date(value).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }).toUpperCase();

interface MobileHeaderProps {
  reportData: ReportData;
  setStep: (step: number) => void;
  onOpenThemeSheet: () => void;
  onOpenBudgetSettings?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenAlerts?: () => void;
  alertCount?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  /** Trims the header's vertical padding once the body scrolls. */
  isCompact?: boolean;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  reportData,
  setStep,
  onOpenThemeSheet,
  onOpenBudgetSettings,
  onOpenCommandPalette,
  onOpenAlerts,
  alertCount = 0,
  onRefresh,
  isRefreshing = false,
  isCompact = false,
}) => {
  return (
    <div
      className="px-4"
      style={{
        background: 'var(--ledger-bg)',
        paddingTop: isCompact ? 2 : 4,
        paddingBottom: isCompact ? 4 : 12,
        transition: 'padding 220ms ease',
      }}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setStep(2)}
          aria-label="Geri"
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'var(--ledger-surface)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <ArrowLeft size={16} color="var(--ledger-ink-2)" />
        </button>

        <div className="min-w-0 flex-1">
          <div
            style={{
              fontFamily: 'var(--font-title)',
              fontSize: 12,
              color: 'var(--ledger-ink-3)',
              fontWeight: 600,
              letterSpacing: 0.1,
            }}
          >
            {turkishMonth(reportData.startDate)}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-title)',
              fontSize: 20,
              fontWeight: 800,
              color: 'var(--ledger-ink-1)',
              letterSpacing: -0.3,
              lineHeight: 1.1,
            }}
          >
            Harcama
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Verileri yenile"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--ledger-surface)',
              display: 'grid',
              placeItems: 'center',
              opacity: isRefreshing ? 0.5 : 1,
            }}
          >
            <span className={isRefreshing ? 'animate-spin' : ''} style={{ display: 'flex' }}>
              <RefreshCw size={16} color="var(--ledger-ink-2)" />
            </span>
          </button>
        )}

        {onOpenBudgetSettings && (
          <button
            type="button"
            onClick={onOpenBudgetSettings}
            aria-label="Bütçe ayarları"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--ledger-surface)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Settings size={16} color="var(--ledger-ink-2)" />
          </button>
        )}

        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Komut ve işlem araması"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--ledger-surface)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Search size={16} color="var(--ledger-ink-2)" />
          </button>
        )}

        {onOpenAlerts && (
          <button
            type="button"
            onClick={onOpenAlerts}
            aria-label={alertCount > 0 ? `${alertCount} bildirim` : 'Bildirimler'}
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--ledger-surface)',
              display: 'grid',
              placeItems: 'center',
              position: 'relative',
            }}
          >
            <Bell size={16} color="var(--ledger-ink-2)" />
            {alertCount > 0 ? (
              <span aria-hidden="true" style={{ position: 'absolute', right: -2, top: -3, minWidth: 15, height: 15, padding: '0 3px', borderRadius: 999, background: 'var(--ledger-neg)', color: 'var(--ledger-bg)', fontFamily: 'var(--ledger-font-mono, var(--font-financial))', fontSize: 9, fontWeight: 800, display: 'grid', placeItems: 'center' }}>
                {alertCount > 9 ? '9+' : alertCount}
              </span>
            ) : null}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenThemeSheet}
          aria-label="Tema seçeneklerini aç"
          title="Tema"
          aria-haspopup="dialog"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: 'var(--ledger-surface)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Palette size={16} color="var(--ledger-ink-2)" />
        </button>
      </div>
    </div>
  );
};
