import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CalendarRange,
  FileText,
  Keyboard,
  LayoutDashboard,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  WalletCards,
  X,
} from 'lucide-react';
import { ReportData } from '../types';
import { ReportTabId } from './report/mobile/types';
import { searchKey } from '../utils/searchKey';
import { useModalOpen } from '../hooks/useModalOpen';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  reportData: ReportData;
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  onOpenAlerts: () => void;
  onOpenBudgetSettings: () => void;
  onOpenReportBrief: () => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  onTransactionClick: (categoryId: string, transactionId: string) => void;
}

type PaletteAction = {
  id: string;
  label: string;
  hint?: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  run: () => void;
};

const TAB_ACTIONS: Array<{ id: ReportTabId; label: string; hint: string; icon: PaletteAction['icon'] }> = [
  { id: 'ana', label: 'Ana sayfayı aç', hint: 'Özet', icon: LayoutDashboard },
  { id: 'rapor', label: 'Raporu aç', hint: 'İşlemler', icon: FileText },
  { id: 'analiz', label: 'Analizi aç', hint: 'Nabız', icon: CalendarRange },
  { id: 'plan', label: 'Planı aç', hint: 'Gelecek', icon: WalletCards },
  { id: 'zeka', label: 'Zeka asistanını aç', hint: 'Asistan', icon: Sparkles },
];

const formatAmount = (amount: number) => `₺${Math.round(Math.abs(amount / 1000)).toLocaleString('tr-TR')}`;

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  reportData,
  activeTab,
  setActiveTab,
  onOpenAlerts,
  onOpenBudgetSettings,
  onOpenReportBrief,
  onRefresh,
  isRefreshing = false,
  onTransactionClick,
}) => {
  useModalOpen(isOpen);
  // Panel only (not the outer overlay div, which also contains the
  // click-to-close backdrop button) so the trap's "first focusable
  // descendant" fallback lands on the search input, not the backdrop.
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap(panelRef, isOpen);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  useEffect(() => {
    if (!isOpen) return undefined;
    setQuery('');
    setHighlightedIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const actions = useMemo<PaletteAction[]>(() => [
    ...TAB_ACTIONS.map((tab) => ({
      id: `tab-${tab.id}`,
      label: tab.label,
      hint: tab.id === activeTab ? `${tab.hint} · Açık` : tab.hint,
      icon: tab.icon,
      run: () => {
        setActiveTab(tab.id);
        onClose();
      },
    })),
    {
      id: 'alerts',
      label: 'Uyarı merkezini aç',
      hint: 'Kontrol et',
      icon: Bell,
      run: () => {
        onClose();
        onOpenAlerts();
      },
    },
    {
      id: 'brief',
      label: 'Rapor özetini aç',
      hint: 'Kısa yorum',
      icon: FileText,
      run: () => {
        onClose();
        onOpenReportBrief();
      },
    },
    {
      id: 'budget-settings',
      label: 'Bütçe ayarlarını aç',
      hint: 'Kişisel limitler',
      icon: Settings,
      run: () => {
        onClose();
        onOpenBudgetSettings();
      },
    },
    {
      id: 'refresh',
      label: 'Verileri yenile',
      hint: isRefreshing ? 'Yenileniyor' : 'Son verileri getir',
      icon: RefreshCw,
      run: () => {
        if (!isRefreshing) onRefresh();
        onClose();
      },
    },
  ], [activeTab, isRefreshing, onClose, onOpenAlerts, onOpenBudgetSettings, onOpenReportBrief, onRefresh, setActiveTab]);

  const matchingActions = useMemo(() => {
    const normalizedQuery = searchKey(query.trim());
    if (!normalizedQuery) return actions;
    return actions.filter((action) => searchKey(`${action.label} ${action.hint || ''}`).includes(normalizedQuery));
  }, [actions, query]);

  const matchingTransactions = useMemo(() => {
    const normalizedQuery = searchKey(query.trim());
    if (!normalizedQuery || !reportData.searchIndex) return [];
    return reportData.searchIndex
      .filter((entry) => [entry.payeeKey, entry.memoKey, entry.categoryKey].some((value) => value.includes(normalizedQuery)))
      .sort((left, right) => Math.abs(right.transaction.amount) - Math.abs(left.transaction.amount))
      .slice(0, 8);
  }, [query, reportData.searchIndex]);

  const items = useMemo(() => [
    ...matchingActions.map((action) => ({ type: 'action' as const, action })),
    ...matchingTransactions.map((entry) => ({ type: 'transaction' as const, entry })),
  ], [matchingActions, matchingTransactions]);

  useEffect(() => {
    setHighlightedIndex((current) => Math.min(current, Math.max(0, items.length - 1)));
  }, [items.length]);

  if (!isOpen) return null;

  const runHighlighted = () => {
    const item = items[highlightedIndex];
    if (!item) return;
    if (item.type === 'action') {
      item.action.run();
      return;
    }
    onTransactionClick(item.entry.categoryId, item.entry.transaction.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[230] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Komut merkezi">
      <button type="button" className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={onClose} aria-label="Komut merkezini kapat" />
      <div
        ref={panelRef}
        className="relative w-full max-w-xl overflow-hidden rounded-[24px] border shadow-2xl"
        style={{ background: 'var(--ledger-surface)', borderColor: 'var(--ledger-hairline)', color: 'var(--ledger-ink-1)' }}
      >
        <div className="flex items-center gap-3 border-b px-4" style={{ borderColor: 'var(--ledger-hairline)' }}>
          <Search size={18} style={{ color: 'var(--ledger-ink-3)' }} aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setHighlightedIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setHighlightedIndex((current) => Math.min(current + 1, Math.max(0, items.length - 1)));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setHighlightedIndex((current) => Math.max(0, current - 1));
              } else if (event.key === 'Enter') {
                event.preventDefault();
                runHighlighted();
              }
            }}
            placeholder="İşlem, satıcı veya komut ara…"
            className="min-h-14 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:opacity-50"
            aria-label="Komut veya işlem ara"
          />
          <span className="hidden items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold sm:flex" style={{ borderColor: 'var(--ledger-hairline)', color: 'var(--ledger-ink-3)' }}>
            <Keyboard size={12} /> ESC
          </span>
          <button type="button" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: 'var(--ledger-sunken)', color: 'var(--ledger-ink-2)' }} aria-label="Kapat">
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2" role="listbox" aria-label="Komutlar ve arama sonuçları">
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm" style={{ color: 'var(--ledger-ink-3)' }}>
              Bu aramayla eşleşen komut veya işlem yok.
            </div>
          ) : items.map((item, index) => {
            const active = index === highlightedIndex;
            if (item.type === 'action') {
              const Icon = item.action.icon;
              return (
                <button
                  key={item.action.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onClick={item.action.run}
                  className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left"
                  style={{ background: active ? 'color-mix(in srgb, var(--theme-accent) 12%, transparent)' : 'transparent' }}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: 'var(--ledger-sunken)', color: 'var(--theme-accent)' }}><Icon size={16} /></span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.action.label}</span>
                  <span className="text-xs" style={{ color: 'var(--ledger-ink-3)' }}>{item.action.hint}</span>
                </button>
              );
            }
            const entry = item.entry;
            return (
              <button
                key={`tx-${entry.transaction.id}`}
                type="button"
                role="option"
                aria-selected={active}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => {
                  onTransactionClick(entry.categoryId, entry.transaction.id);
                  onClose();
                }}
                className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 text-left"
                style={{ background: active ? 'color-mix(in srgb, var(--theme-accent) 12%, transparent)' : 'transparent' }}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: 'var(--ledger-sunken)', color: 'var(--ledger-ink-2)' }}><Search size={15} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{entry.transaction.payee_name || 'Bilinmeyen'}</span>
                  <span className="block truncate text-xs" style={{ color: 'var(--ledger-ink-3)' }}>{entry.categoryName} · {entry.transaction.date}</span>
                </span>
                <span className="shrink-0 text-xs font-bold" style={{ color: entry.transaction.amount > 0 ? 'var(--ledger-pos)' : 'var(--ledger-ink-2)', fontFamily: 'var(--font-financial)' }}>
                  {entry.transaction.amount > 0 ? '+' : ''}{formatAmount(entry.transaction.amount)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t px-4 py-3 text-[11px]" style={{ borderColor: 'var(--ledger-hairline)', color: 'var(--ledger-ink-3)' }}>
          <span>Komutlar ve işlemler tek yerde.</span>
          <span className="font-semibold">↑↓ seç · Enter aç</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
