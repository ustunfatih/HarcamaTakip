import { Beaker, FileText, Lightbulb, Sparkles, WalletCards } from 'lucide-react';
import { ReportTabId } from './types';

export const INITIAL_CATEGORY_BATCH = 24;
export const CATEGORY_BATCH_SIZE = 20;

export const DATE_OPTIONS = [
  { id: 'thisMonth', label: 'Bu Ay', compact: 'BA' },
  { id: 'prevMonth', label: 'Geçen Ay', compact: 'GA' },
  { id: 'thisYear', label: 'Bu Yıl', compact: 'BY' },
  { id: 'lastYear', label: 'Son 1 Yıl', compact: '1Y' },
  { id: 'ekstre', label: 'Ekstre Dönemi', compact: 'EK' },
  { id: 'custom', label: 'Özel', compact: 'ÖZ' },
] as const;

export const COMPACT_DATE_OPTIONS = DATE_OPTIONS.map((option) => ({
  id: option.id,
  label: option.compact,
}));

export const REPORT_TABS = [
  { id: 'ana', Icon: Lightbulb, label: 'Özet', subtitle: 'İlk bakış' },
  { id: 'rapor', Icon: FileText, label: 'Rapor', subtitle: 'Aylık rapor' },
  { id: 'analiz', Icon: Beaker, label: 'Analiz', subtitle: 'Finansal lab' },
  { id: 'plan', Icon: WalletCards, label: 'Plan', subtitle: 'Yaklaşan akış' },
  { id: 'zeka', Icon: Sparkles, label: 'Zeka', subtitle: 'AI içgörüler' },
] as const;

export const TAB_ORDER: ReportTabId[] = ['ana', 'rapor', 'analiz', 'plan', 'zeka'];
