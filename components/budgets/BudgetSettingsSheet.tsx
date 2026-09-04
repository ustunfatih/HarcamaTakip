import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useModalOpen } from '../../hooks/useModalOpen';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Trash2, X } from 'lucide-react';
import { ReportData, UserBudget } from '../../types';
import { useUserBudgets } from '../../hooks/useUserBudgets';
import { useStatementDays } from '../../hooks/useStatementDays';
import { computeEffectiveBudget } from '../../utils/budgets/computeEffectiveBudget';
import { updateStatementDays } from '../../services/familySettingsApi';

// ─── helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  n > 0 ? n.toLocaleString('tr-TR', { maximumFractionDigits: 0 }) : '';

const parseTR = (s: string): number => {
  // 25.000,50 → 25000.50  |  25000 → 25000
  const cleaned = s.replace(/\./g, '').replace(',', '.');
  const v = parseFloat(cleaned);
  return Number.isFinite(v) && v >= 0 ? v : 0;
};

// ─── CurrencyInput ─────────────────────────────────────────────────────────

const CurrencyInput: React.FC<{
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  autoFocus?: boolean;
}> = ({ value, onChange, placeholder = 'Örn: 25.000', autoFocus }) => {
  const [raw, setRaw] = useState(() => (value > 0 ? fmt(value) : ''));
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus && ref.current) ref.current.focus();
  }, [autoFocus]);

  // Keep raw in sync when value changes externally
  useEffect(() => {
    setRaw(value > 0 ? fmt(value) : '');
  }, [value]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        background: 'var(--ledger-sunken)',
        borderRadius: 12,
        padding: '10px 14px',
      }}
    >
      <span
        style={{
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: 15,
          fontWeight: 700,
          color: 'var(--ledger-ink-3)',
          flexShrink: 0,
        }}
      >
        ₺
      </span>
      <input
        ref={ref}
        type="text"
        inputMode="decimal"
        value={raw}
        placeholder={placeholder}
        onChange={(e) => setRaw(e.target.value)}
        onBlur={() => {
          const parsed = parseTR(raw);
          onChange(parsed);
          setRaw(parsed > 0 ? fmt(parsed) : '');
        }}
        style={{
          flex: 1,
          background: 'transparent',
          border: 'none',
          outline: 'none',
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: 15,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: 'var(--ledger-ink-1)',
        }}
      />
    </div>
  );
};

// ─── StatementDaySetting ───────────────────────────────────────────────────

const StatementDaySetting: React.FC<{
  value: number | undefined;
  onChange: (day: number | undefined) => void;
}> = ({ value, onChange }) => {
  const [raw, setRaw] = useState(value ? String(value) : '');

  useEffect(() => {
    setRaw(value ? String(value) : '');
  }, [value]);

  return (
    <div style={{ marginBottom: 20 }}>
      <label
        style={{
          display: 'block',
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          color: 'var(--ledger-ink-3)',
          marginBottom: 8,
        }}
      >
        Ekstre Kesim Günü
      </label>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={28}
        placeholder="Örn: 26"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        onBlur={() => {
          const parsed = parseInt(raw, 10);
          if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 28) {
            onChange(parsed);
            setRaw(String(parsed));
          } else {
            onChange(undefined);
            setRaw('');
          }
        }}
        style={{
          width: '100%',
          background: 'var(--ledger-sunken)',
          border: 'none',
          outline: 'none',
          borderRadius: 12,
          padding: '10px 14px',
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: 15,
          fontWeight: 700,
          color: 'var(--ledger-ink-1)',
        }}
      />
      <p style={{ marginTop: 6, fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink-3)' }}>
        Kartın hesap kesim günü (1-28). Banka değiştirirse buradan güncelle.
      </p>
    </div>
  );
};

// ─── CategoryPicker ────────────────────────────────────────────────────────

const CategoryPicker: React.FC<{
  categories: Array<{ id: string; name: string }>;
  alreadyPicked: Set<string>;
  onPick: (id: string, name: string) => void;
  onClose: () => void;
}> = ({ categories, alreadyPicked, onPick, onClose }) => {
  const [query, setQuery] = useState('');
  const filtered = categories.filter(
    (c) => !alreadyPicked.has(c.id) && c.name.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'var(--ledger-surface)',
        borderRadius: 'inherit',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 10,
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '20px 20px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '0.5px solid var(--ledger-hairline)',
        }}
      >
        <span
          style={{
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 16,
            fontWeight: 700,
            color: 'var(--ledger-ink-1)',
          }}
        >
          Kategori Seç
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: 'var(--ledger-sunken)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={14} color="var(--ledger-ink-2)" />
        </button>
      </div>

      {/* Search */}
      <div style={{ padding: '10px 20px' }}>
        <input
          autoFocus
          type="text"
          placeholder="Kategori ara…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            width: '100%',
            background: 'var(--ledger-sunken)',
            border: 'none',
            outline: 'none',
            borderRadius: 10,
            padding: '9px 12px',
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 13,
            fontWeight: 500,
            color: 'var(--ledger-ink-1)',
          }}
        />
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 12px 16px' }}>
        {filtered.length === 0 ? (
          <p
            style={{
              padding: '20px 8px',
              textAlign: 'center',
              fontFamily: 'Plus Jakarta Sans',
              fontSize: 13,
              color: 'var(--ledger-ink-3)',
            }}
          >
            {query ? 'Sonuç bulunamadı.' : 'Tüm kategoriler zaten eklendi.'}
          </p>
        ) : (
          filtered.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onPick(c.id, c.name)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '10px 8px',
                borderBottom: '0.5px solid var(--ledger-hairline)',
                background: 'transparent',
                fontFamily: 'Plus Jakarta Sans',
                fontSize: 14,
                fontWeight: 600,
                color: 'var(--ledger-ink-1)',
              }}
            >
              {c.name}
            </button>
          ))
        )}
      </div>
    </div>
  );
};

// ─── UserBudgetEditor ──────────────────────────────────────────────────────

interface CategoryEntry {
  id: string;
  name: string;
  amount: number;
}

const UserBudgetEditor: React.FC<{
  draft: UserBudget;
  onChange: (updated: UserBudget) => void;
  availableCategories: Array<{ id: string; name: string }>;
}> = ({ draft, onChange, availableCategories }) => {
  const [showPicker, setShowPicker] = useState(false);

  const categoryEntries: CategoryEntry[] = useMemo(() => {
    return Object.entries(draft.categories).map(([id, amount]) => {
      const meta = availableCategories.find((c) => c.id === id);
      return { id, name: meta?.name ?? 'Bilinmiyor', amount };
    });
  }, [draft.categories, availableCategories]);

  const alreadyPicked = useMemo(
    () => new Set(Object.keys(draft.categories)),
    [draft.categories],
  );

  const setMonthlyTotal = (v: number) => onChange({ ...draft, monthlyTotal: v });

  const setCatAmount = (catId: string, v: number) => {
    onChange({ ...draft, categories: { ...draft.categories, [catId]: v } });
  };

  const removeCat = (catId: string) => {
    const next = { ...draft.categories };
    delete next[catId];
    onChange({ ...draft, categories: next });
  };

  const addCat = (id: string) => {
    onChange({ ...draft, categories: { ...draft.categories, [id]: 0 } });
    setShowPicker(false);
  };

  const catTotal = Object.values(draft.categories).reduce((s, v) => s + v, 0);
  const isOverAllocated = draft.monthlyTotal > 0 && catTotal > draft.monthlyTotal;

  return (
    <div style={{ position: 'relative' }}>
      {/* Monthly total */}
      <div style={{ marginBottom: 20 }}>
        <label
          style={{
            display: 'block',
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
            color: 'var(--ledger-ink-3)',
            marginBottom: 8,
          }}
        >
          Aylık Toplam Hedef
        </label>
        <CurrencyInput value={draft.monthlyTotal} onChange={setMonthlyTotal} />
      </div>

      {/* Category targets */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <span
            style={{
              fontFamily: 'Plus Jakarta Sans',
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              color: 'var(--ledger-ink-3)',
            }}
          >
            Kategori Hedefleri
          </span>
          <button
            type="button"
            onClick={() => setShowPicker(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '5px 10px',
              borderRadius: 999,
              background: 'color-mix(in srgb, var(--theme-accent) 16%, transparent)',
              color: 'var(--theme-accent)',
              fontFamily: 'Plus Jakarta Sans',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <Plus size={12} />
            Ekle
          </button>
        </div>

        {categoryEntries.length === 0 ? (
          <p
            style={{
              padding: '14px 0',
              fontFamily: 'Plus Jakarta Sans',
              fontSize: 13,
              color: 'var(--ledger-ink-3)',
              textAlign: 'center',
            }}
          >
            Henüz kategori hedefi yok.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {categoryEntries.map((entry) => (
              <div key={entry.id}>
                <div
                  style={{
                    fontFamily: 'Plus Jakarta Sans',
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--ledger-ink-2)',
                    marginBottom: 5,
                  }}
                >
                  {entry.name}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <CurrencyInput
                      value={entry.amount}
                      onChange={(v) => setCatAmount(entry.id, v)}
                      placeholder="0"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCat(entry.id)}
                    aria-label={`${entry.name} hedefini kaldır`}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: 'color-mix(in srgb, var(--ledger-neg) 12%, transparent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Trash2 size={15} color="var(--ledger-neg)" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preview summary */}
      {(draft.monthlyTotal > 0 || catTotal > 0) && (
        <div
          style={{
            marginTop: 18,
            padding: '12px 14px',
            borderRadius: 12,
            background: isOverAllocated
              ? 'color-mix(in srgb, var(--ledger-warn) 12%, transparent)'
              : 'var(--ledger-sunken)',
          }}
        >
          <p
            style={{
              fontFamily: 'Plus Jakarta Sans',
              fontSize: 12,
              fontWeight: 600,
              color: isOverAllocated ? 'var(--ledger-warn)' : 'var(--ledger-ink-3)',
            }}
          >
            {draft.monthlyTotal > 0 && (
              <>Toplam hedef: ₺{fmt(draft.monthlyTotal)}</>
            )}
            {catTotal > 0 && (
              <> · Kategori toplamı: ₺{fmt(catTotal)}</>
            )}
            {isOverAllocated && (
              <><br />Kategori hedefleri aylık toplamı aştı.</>
            )}
          </p>
        </div>
      )}

      {/* Category picker overlay */}
      {showPicker && (
        <CategoryPicker
          categories={availableCategories}
          alreadyPicked={alreadyPicked}
          onPick={addCat}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
};

// ─── TumuReadOnly ──────────────────────────────────────────────────────────

const TumuReadOnly: React.FC<{ budgets: UserBudget[]; availableCategories: Array<{ id: string; name: string }> }> = ({
  budgets,
  availableCategories,
}) => {
  const effective = computeEffectiveBudget(budgets, '');
  if (!effective.hasData) {
    return (
      <p style={{ padding: '24px 0', textAlign: 'center', fontFamily: 'Plus Jakarta Sans', fontSize: 13, color: 'var(--ledger-ink-3)' }}>
        Hiçbir kullanıcı için hedef belirlenmemiş.
        <br />Düzenlemek için kullanıcı seçin.
      </p>
    );
  }
  const catEntries = Object.entries(effective.categoryTargets);
  return (
    <div>
      <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--ledger-sunken)', marginBottom: 16 }}>
        <p style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--ledger-ink-3)', marginBottom: 4 }}>Toplam Aylık Hedef</p>
        <p style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 22, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: 'var(--ledger-ink-1)' }}>
          ₺{fmt(effective.monthlyTotal)}
        </p>
        <p style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink-3)', marginTop: 4 }}>
          {budgets.filter((b) => b.monthlyTotal > 0).map((b) => `${b.label}: ₺${fmt(b.monthlyTotal)}`).join(' · ')}
        </p>
      </div>
      {catEntries.length > 0 && (
        <div>
          <p style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--ledger-ink-3)', marginBottom: 10 }}>Kategori Toplamları</p>
          {catEntries.map(([catId, total]) => {
            const name = availableCategories.find((c) => c.id === catId)?.name ?? 'Bilinmiyor';
            return (
              <div key={catId} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                <span style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 13, fontWeight: 600, color: 'var(--ledger-ink-2)' }}>{name}</span>
                <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 13, fontWeight: 700, color: 'var(--ledger-ink-1)' }}>₺{fmt(total)}</span>
              </div>
            );
          })}
        </div>
      )}
      <p style={{ marginTop: 14, fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink-3)' }}>
        Düzenlemek için kullanıcı seçin.
      </p>
    </div>
  );
};

// ─── Main sheet ────────────────────────────────────────────────────────────

interface BudgetSettingsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  reportData: ReportData | null;
}

const USER_TABS = [
  { id: 'baris',  label: 'Barış' },
  { id: 'sengul', label: 'Şengül' },
  { id: 'fatih',  label: 'Fatih' },
  { id: 'tumu',   label: 'Tümü' },
];

export const BudgetSettingsSheet: React.FC<BudgetSettingsSheetProps> = ({
  isOpen,
  onClose,
  reportData,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalOpen(isOpen);
  useFocusTrap(dialogRef, isOpen);
  const { budgets, setBudget } = useUserBudgets();
  const statementDays = useStatementDays();
  const [activeUserId, setActiveUserId] = useState('baris');
  const [drafts, setDrafts] = useState<Record<string, UserBudget>>({});
  const [statementDayDrafts, setStatementDayDrafts] = useState<Record<string, number | undefined>>({});
  const [hasUnsaved, setHasUnsaved] = useState(false);

  // Reset drafts when sheet opens
  useEffect(() => {
    if (isOpen) {
      const map: Record<string, UserBudget> = {};
      for (const b of budgets) map[b.id] = { ...b, categories: { ...b.categories } };
      setDrafts(map);
      setStatementDayDrafts({ ...statementDays });
      setHasUnsaved(false);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const availableCategories = useMemo(() => {
    const fromReport = reportData?.categories.map((c) => ({ id: c.categoryId, name: c.categoryName })) ?? [];
    const fromBudget = reportData?.budgetOverview?.categories.map((c) => ({ id: c.id, name: c.name })) ?? [];
    const seen = new Set<string>();
    const merged: Array<{ id: string; name: string }> = [];
    for (const c of [...fromReport, ...fromBudget]) {
      if (!seen.has(c.id)) { seen.add(c.id); merged.push(c); }
    }
    return merged;
  }, [reportData]);

  const handleDraftChange = useCallback((updated: UserBudget) => {
    setDrafts((prev) => ({ ...prev, [updated.id]: updated }));
    setHasUnsaved(true);
  }, []);

  const handleStatementDayChange = useCallback((flag: string, day: number | undefined) => {
    setStatementDayDrafts((prev) => ({ ...prev, [flag]: day }));
    setHasUnsaved(true);
  }, []);

  const handleSave = () => {
    for (const b of Object.values(drafts)) setBudget(b);
    const changedStatementDays = Object.fromEntries(
      Object.entries(statementDayDrafts).filter(([flag, day]) => day !== undefined && day !== statementDays[flag])
    ) as Record<string, number>;
    if (Object.keys(changedStatementDays).length > 0) {
      void updateStatementDays(changedStatementDays);
    }
    setHasUnsaved(false);
    onClose();
  };

  const handleClose = () => {
    if (hasUnsaved) {
      if (!window.confirm('Kaydedilmemiş değişiklikler var. Çıkmak istiyor musun?')) return;
    }
    onClose();
  };

  const activeDraft = drafts[activeUserId];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-end xl:items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0"
            style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
            onClick={handleClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />

          {/* Sheet / Modal */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Bütçe ayarları"
            tabIndex={-1}
            className="relative w-full xl:max-w-[640px] xl:mx-4"
            style={{
              background: 'var(--ledger-surface)',
              borderRadius: '24px 24px 0 0',
              maxHeight: '88dvh',
              display: 'flex',
              flexDirection: 'column',
              // Only the body scrolls. This used to also be `overflowY: auto`,
              // which left the sheet and its body competing for the same
              // gesture — on iOS the inner list took it, the outer never
              // moved, and the footer below it stayed permanently offscreen.
              overflow: 'hidden',
              outline: 'none',
            }}
            // On desktop override to rounded modal
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          >
            {/* Drag handle (mobile only) */}
            <div className="xl:hidden">
              <div
                style={{
                  width: 40, height: 4, borderRadius: 2,
                  background: 'var(--ledger-hairline)',
                  margin: '14px auto 0',
                }}
              />
            </div>

            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                padding: '16px 20px 12px',
                borderBottom: '0.5px solid var(--ledger-hairline)',
              }}
            >
              <div>
                <p
                  style={{
                    fontFamily: 'Plus Jakarta Sans',
                    fontSize: 18,
                    fontWeight: 800,
                    color: 'var(--ledger-ink-1)',
                    letterSpacing: -0.3,
                  }}
                >
                  Bütçe
                </p>
                <p
                  style={{
                    fontFamily: 'Plus Jakarta Sans',
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                    color: 'var(--ledger-ink-3)',
                    marginTop: 1,
                  }}
                >
                  Aylık harcama hedefleri
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Bütçe ayarlarını kapat"
                style={{
                  width: 32, height: 32, borderRadius: 10,
                  background: 'var(--ledger-sunken)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <X size={16} color="var(--ledger-ink-2)" />
              </button>
            </div>

            {/* User tabs */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                padding: '12px 20px',
                overflowX: 'auto',
              }}
              className="no-scrollbar"
            >
              {USER_TABS.map((tab) => {
                const isActive = activeUserId === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveUserId(tab.id)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 999,
                      background: isActive ? 'var(--ledger-ink-1)' : 'var(--ledger-sunken)',
                      color: isActive ? 'var(--ledger-bg)' : 'var(--ledger-ink-2)',
                      fontFamily: 'Plus Jakarta Sans',
                      fontSize: 13,
                      fontWeight: 600,
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Body — the sheet's only scroll container */}
            <div style={{ flex: 1, minHeight: 0, padding: '0 20px 20px', overflowY: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>
              {activeUserId === 'tumu' ? (
                <TumuReadOnly budgets={budgets} availableCategories={availableCategories} />
              ) : (activeDraft ? (
                <>
                  <StatementDaySetting
                    value={statementDayDrafts[activeDraft.flagValue]}
                    onChange={(day) => handleStatementDayChange(activeDraft.flagValue, day)}
                  />
                  <UserBudgetEditor
                    key={activeUserId}
                    draft={activeDraft}
                    onChange={handleDraftChange}
                    availableCategories={availableCategories}
                  />
                </>
              ) : (
                <p style={{ padding: '24px 0', textAlign: 'center', color: 'var(--ledger-ink-3)', fontFamily: 'Plus Jakarta Sans', fontSize: 13 }}>
                  Yükleniyor…
                </p>
              ))}
            </div>

            {/* Footer — pinned so Kaydet is reachable without scrolling the
                category list to its end, and padded past the home indicator. */}
            {activeUserId !== 'tumu' && (
              <div
                style={{
                  flex: 'none',
                  display: 'flex',
                  gap: 10,
                  padding: '12px 20px calc(12px + max(0px, env(safe-area-inset-bottom)))',
                  borderTop: '0.5px solid var(--ledger-hairline)',
                  background: 'var(--ledger-surface)',
                }}
              >
                <button
                  type="button"
                  onClick={handleClose}
                  style={{
                    flex: 1,
                    padding: '13px',
                    borderRadius: 14,
                    background: 'var(--ledger-sunken)',
                    fontFamily: 'Plus Jakarta Sans',
                    fontSize: 14,
                    fontWeight: 700,
                    color: 'var(--ledger-ink-2)',
                  }}
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  style={{
                    flex: 2,
                    padding: '13px',
                    borderRadius: 14,
                    background: 'var(--theme-accent)',
                    fontFamily: 'Plus Jakarta Sans',
                    fontSize: 14,
                    fontWeight: 700,
                    color: '#fff',
                  }}
                >
                  Kaydet
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
