import { Activity, CalendarClock, FileText, House, MessageCircle } from 'lucide-react';
import { ReportTabId } from './types';

export const INITIAL_CATEGORY_BATCH = 24;
export const CATEGORY_BATCH_SIZE = 20;
export const REDESIGN_CATEGORY_PREVIEW_COUNT = 8;

export const DATE_OPTIONS = [
  { id: 'thisMonth', label: 'Bu Ay', compact: 'BA', desc: 'Ayın 1\'inden bugüne' },
  { id: 'prevMonth', label: 'Geçen Ay', compact: 'GA', desc: 'Önceki ayın tamamı' },
  { id: 'thisYear', label: 'Bu Yıl', compact: 'BY', desc: '1 Ocak – bugün' },
  { id: 'lastYear', label: 'Son 1 Yıl', compact: '1Y', desc: 'Son 12 ay' },
  { id: 'ekstre', label: 'Ekstre Dönemi', compact: 'EK', desc: 'İçinde bulunulan ekstre kesimi' },
  { id: 'custom', label: 'Özel', compact: 'ÖZ', desc: 'Kendi tarih aralığını seç' },
] as const;

export const COMPACT_DATE_OPTIONS = DATE_OPTIONS.map((option) => ({
  id: option.id,
  label: option.compact,
}));

export const REPORT_TABS = [
  { id: 'ana', Icon: House, label: 'Özet', subtitle: 'Durumumuz nasıl?' },
  { id: 'rapor', Icon: FileText, label: 'Harcamalar', subtitle: 'Para nereye gitti?' },
  { id: 'analiz', Icon: Activity, label: 'Değişimler', subtitle: 'Ne değişti?' },
  { id: 'plan', Icon: CalendarClock, label: 'Ödemeler', subtitle: 'Sırada ne var?' },
  { id: 'zeka', Icon: MessageCircle, label: 'Asistan', subtitle: 'Bana açıkla' },
] as const;

export const TAB_ORDER: ReportTabId[] = ['ana', 'rapor', 'analiz', 'plan', 'zeka'];
