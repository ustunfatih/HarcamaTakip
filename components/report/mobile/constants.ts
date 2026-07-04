import { Beaker, Clock, FileText, PieChart, Sparkles } from 'lucide-react';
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
  { id: 'ana', Icon: PieChart, label: 'Özet', subtitle: 'Genel görünüm' },
  { id: 'rapor', Icon: FileText, label: 'Rapor', subtitle: 'Aylık rapor' },
  { id: 'gelecek', Icon: Clock, label: 'Gelecek', subtitle: 'Yaklaşan akış' },
  { id: 'deneysel', Icon: Beaker, label: 'Analiz', subtitle: 'Finansal lab' },
  { id: 'yapayzeka', Icon: Sparkles, label: 'Yapay Zeka', subtitle: 'AI içgörüler' },
] as const;

export const TAB_ORDER: ReportTabId[] = ['ana', 'rapor', 'gelecek', 'deneysel', 'yapayzeka'];
