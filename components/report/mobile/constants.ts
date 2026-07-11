import { BarChart3, CalendarClock, FileText, House, MessageCircle } from 'lucide-react';
import { ReportTabId } from './types';

export const INITIAL_CATEGORY_BATCH = 24;
export const CATEGORY_BATCH_SIZE = 20;
export const REDESIGN_CATEGORY_PREVIEW_COUNT = 8;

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
  { id: 'ana', Icon: House, label: 'Özet', subtitle: 'Durumumuz nasıl?' },
  { id: 'rapor', Icon: FileText, label: 'Rapor', subtitle: 'Para nereye gitti?' },
  { id: 'analiz', Icon: BarChart3, label: 'Analiz', subtitle: 'Ne değişti?' },
  { id: 'plan', Icon: CalendarClock, label: 'Plan', subtitle: 'Sırada ne var?' },
  { id: 'zeka', Icon: MessageCircle, label: 'Zeka', subtitle: 'Bana açıkla' },
] as const;

export const TAB_ORDER: ReportTabId[] = ['ana', 'rapor', 'analiz', 'plan', 'zeka'];
