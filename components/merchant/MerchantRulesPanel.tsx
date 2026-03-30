import React, { useEffect, useMemo, useState } from 'react';
import { ReportData } from '../../types';
import { GlassEffect } from '../ui/GlassEffect';
import { createMerchantRule, loadMerchantRules, MerchantRule, MerchantMatchType, saveMerchantRules } from '../../utils/merchantRules';
import { Filter, Wand2, Trash2 } from 'lucide-react';

interface MerchantRulesPanelProps {
  reportData: ReportData;
  onRulesChanged?: () => void;
}

const normalize = (value: string | null | undefined) => (value || '').trim().toLowerCase();

const matchesRule = (payee: string | null | undefined, rule: MerchantRule) => {
  const target = normalize(payee);
  const pattern = normalize(rule.match);
  if (!target || !pattern) return false;
  if (rule.matchType === 'exact') return target === pattern;
  if (rule.matchType === 'startsWith') return target.startsWith(pattern);
  return target.includes(pattern);
};

export const MerchantRulesPanel: React.FC<MerchantRulesPanelProps> = ({ reportData, onRulesChanged }) => {
  const [rules, setRules] = useState<MerchantRule[]>([]);
  const [match, setMatch] = useState('');
  const [matchType, setMatchType] = useState<MerchantMatchType>('contains');
  const [categoryId, setCategoryId] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [merchantAlias, setMerchantAlias] = useState('');

  useEffect(() => {
    setRules(loadMerchantRules());
  }, []);

  const categoryOptions = useMemo(() => {
    const budgetCategories = reportData.budgetOverview?.categories.map((c) => ({
      id: c.id,
      name: c.name
    })) || [];
    if (budgetCategories.length > 0) return budgetCategories;
    return reportData.categories.map((c) => ({ id: c.categoryId, name: c.categoryName }));
  }, [reportData]);

  const handleAddRule = () => {
    if (!match.trim()) return;
    const newRule = createMerchantRule({
      match: match.trim(),
      matchType,
      categoryId: categoryId || undefined,
      categoryName: categoryName || undefined,
      merchantAlias: merchantAlias.trim() || undefined,
      enabled: true
    });
    const next = saveMerchantRules([newRule, ...rules]);
    setRules(next);
    setMatch('');
    setCategoryId('');
    setCategoryName('');
    setMerchantAlias('');
    onRulesChanged?.();
  };

  const handleToggleRule = (ruleId: string) => {
    const next = rules.map((rule) => rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule);
    setRules(saveMerchantRules(next));
    onRulesChanged?.();
  };

  const handleDeleteRule = (ruleId: string) => {
    const next = rules.filter((rule) => rule.id !== ruleId);
    setRules(saveMerchantRules(next));
    onRulesChanged?.();
  };

  const ruleMatches = useMemo(() => {
    const matches: Record<string, number> = {};
    rules.forEach((rule) => {
      let count = 0;
      reportData.categories.forEach((category) => {
        category.transactions.forEach((tx) => {
          if (matchesRule(tx.payee_name, rule)) count += 1;
        });
      });
      matches[rule.id] = count;
    });
    return matches;
  }, [reportData, rules]);

  return (
    <div className="space-y-4">
      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            KURAL EKLE
          </span>
        </div>
        <div className="space-y-3">
          <input
            type="text"
            value={match}
            onChange={(e) => setMatch(e.target.value)}
            placeholder="Ornek: spotify"
            className="w-full px-3 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 text-sm font-bold text-gray-900 dark:text-white border border-transparent focus:border-blue-500 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={matchType}
              onChange={(e) => setMatchType(e.target.value as MerchantMatchType)}
              className="w-full px-3 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 text-xs font-bold text-gray-900 dark:text-white border border-transparent focus:border-blue-500 focus:outline-none"
            >
              <option value="contains">Icerir</option>
              <option value="startsWith">Baslar</option>
              <option value="exact">Tam Eslesme</option>
            </select>
            <select
              value={categoryId}
              onChange={(e) => {
                const id = e.target.value;
                setCategoryId(id);
                const selected = categoryOptions.find((option) => option.id === id);
                setCategoryName(selected?.name || '');
              }}
              className="w-full px-3 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 text-xs font-bold text-gray-900 dark:text-white border border-transparent focus:border-blue-500 focus:outline-none"
            >
              <option value="">Kategori Sec</option>
              {categoryOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.name}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={merchantAlias}
            onChange={(e) => setMerchantAlias(e.target.value)}
            placeholder="Gorunen isim (opsiyonel)"
            className="w-full px-3 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 text-xs font-bold text-gray-900 dark:text-white border border-transparent focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddRule}
            className="w-full py-2 rounded-xl bg-blue-600 text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 active:scale-[0.98]"
          >
            <Wand2 className="w-4 h-4" />
            Kural Ekle
          </button>
        </div>
      </GlassEffect>

      <div className="space-y-2">
        {rules.length === 0 && (
          <GlassEffect className="p-5 text-center border border-black/5 dark:border-white/10">
            <p className="text-xs text-gray-400">Kayitli kural yok.</p>
          </GlassEffect>
        )}
        {rules.map((rule) => (
          <GlassEffect key={rule.id} className="p-4 border border-black/5 dark:border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">
                  "{rule.match}"
                </div>
                <div className="text-hig-caption2 text-gray-400 uppercase tracking-widest">
                  {rule.matchType} • {rule.categoryName || 'Kategori yok'}
                </div>
                {rule.merchantAlias && (
                  <div className="text-hig-caption2 text-gray-500">
                    Gorunen: {rule.merchantAlias}
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-hig-caption2 font-bold text-gray-400">
                  Eslesen: {ruleMatches[rule.id] || 0}
                </div>
                <div className="flex items-center gap-2 mt-2 justify-end">
                  <button
                    type="button"
                    onClick={() => handleToggleRule(rule.id)}
                    className={`px-2 py-1 rounded-full text-hig-caption2 font-black uppercase tracking-widest ${
                      rule.enabled ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {rule.enabled ? 'Aktif' : 'Kapali'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRule(rule.id)}
                    className="p-1 rounded-full bg-rose-50 text-rose-500 hover:bg-rose-100"
                    aria-label="Kural sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </GlassEffect>
        ))}
      </div>
    </div>
  );
};

export default MerchantRulesPanel;
