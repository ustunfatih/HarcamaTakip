import { useEffect, useState } from 'react';
import { parseDate, type CalendarDate } from '@internationalized/date';
import {
  Autocomplete, Button, CalendarCell, CalendarGrid, DateInput, DateRangePicker, DateSegment, Dialog,
  DialogTrigger, Group, Heading, Input, Menu, MenuItem, Modal, ModalOverlay, Popover, RangeCalendar, SearchField,
} from 'react-aria-components';
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { StatementDays } from '../../services/familySettingsApi';
import type { ReportData } from '../../types';
import type { ReportFlagOption, ReportTabId } from '../report/mobile/types';
import { parseCalendarDateKey } from '../../utils/scheduledDate.js';
import { searchKey } from '../../utils/searchKey';
import { statementWindow, type StatementWindowRange } from '../../utils/statementWindow';
import { formatLabRange } from './approvedLabFormat';

type ShortcutPreset = 'thisMonth' | 'prevMonth' | 'lastWeek' | 'ekstre';

export interface LabReviewControls {
  flags: Pick<ReportFlagOption, 'value' | 'label'>[];
  activeFlag: string;
  statementDays: StatementDays;
  isRefreshing?: boolean;
  onApplyRange: (preset: 'custom' | 'ekstre', range: StatementWindowRange, flag: string) => void;
  onNavigate: (tab: ReportTabId, preset?: ShortcutPreset) => void;
}

type CalendarRange = { start: CalendarDate; end: CalendarDate };

function calendarRange(start: string, end: string): CalendarRange | null {
  return parseCalendarDateKey(start) && parseCalendarDateKey(end) && start <= end
    ? { start: parseDate(start), end: parseDate(end) }
    : null;
}

const validCutoff = (day: number | undefined) => day !== undefined && Number.isInteger(day) && day >= 1 && day <= 28;

export function StatementDatePicker({ report, controls }: { report: ReportData; controls: LabReviewControls }) {
  const initial = calendarRange(report.startDate, report.endDate);
  const scope = controls.activeFlag + ':' + report.startDate + ':' + report.endDate;
  const [edit, setEdit] = useState<{ scope: string; flag: string; range: CalendarRange | null }>();
  const flag = edit?.scope === scope ? edit.flag : controls.activeFlag;
  const draft = edit?.scope === scope ? edit.range : initial;
  const valid = draft !== null && draft.start.compare(draft.end) <= 0;
  const cutoff = controls.statementDays[flag];
  const cycle = validCutoff(cutoff) ? statementWindow(cutoff) : null;

  const selectProfile = (value: string) => {
    const day = controls.statementDays[value];
    const statement = validCutoff(day) ? statementWindow(day) : null;
    setEdit({ scope, flag: value, range: statement ? calendarRange(statement.start, statement.end) : initial });
  };
  const setDraft = (range: CalendarRange | null) => setEdit({ scope, flag, range });

  const apply = () => {
    if (!draft || !valid) return;
    const range = { start: String(draft.start), end: String(draft.end) };
    const isStatement = cycle?.start === range.start && cycle.end === range.end;
    controls.onApplyRange(isStatement ? 'ekstre' : 'custom', range, flag);
  };

  return (
    <div className='lab-review-stack'>
      <label className='lab-review-field'>
        Profil
        <select value={flag} onChange={(event) => selectProfile(event.target.value)}>
          {controls.flags.map((person) => <option key={person.value} value={person.value}>{person.label}</option>)}
        </select>
      </label>
      <DateRangePicker<CalendarDate> aria-label='Rapor tarih aralığı' value={draft} onChange={setDraft} className='lab-review-date-picker'>
        <Group className='lab-review-date-group'>
          <div className='lab-review-date-field'>
            <span aria-hidden='true'>Başlangıç</span>
            <DateInput slot='start'>{(segment) => <DateSegment segment={segment} />}</DateInput>
          </div>
          <div className='lab-review-date-field'>
            <span aria-hidden='true'>Bitiş</span>
            <DateInput slot='end'>{(segment) => <DateSegment segment={segment} />}</DateInput>
          </div>
          <Button className='lab-review-icon-button' aria-label='Takvimi aç'><CalendarDays size={18} aria-hidden='true' /></Button>
        </Group>
        <Popover className='lab-review-popover' placement='bottom start'>
          <Dialog className='lab-review-calendar-dialog'>
            <RangeCalendar>
              <header>
                <Button slot='previous' className='lab-review-icon-button' aria-label='Önceki ay'><ChevronLeft size={18} aria-hidden='true' /></Button>
                <Heading />
                <Button slot='next' className='lab-review-icon-button' aria-label='Sonraki ay'><ChevronRight size={18} aria-hidden='true' /></Button>
              </header>
              <CalendarGrid weekdayStyle='short'>
                {(date) => <CalendarCell date={date} className={'lab-review-calendar-cell' + (date.day === cutoff ? ' lab-review-cycle-cutoff' : '')} />}
              </CalendarGrid>
            </RangeCalendar>
            {cycle ? <p className='lab-review-muted'>Nokta, ekstre kapanış gününü gösterir.</p> : null}
          </Dialog>
        </Popover>
      </DateRangePicker>
      <p className='lab-review-muted'>
        {cycle ? 'Ekstre kapanışı her ayın ' + cutoff + '. günü' : 'Bu profil için ekstre kapanış günü tanımlı değil.'}
      </p>
      <div className='lab-review-options'>
        {cycle ? <button type='button' onClick={() => setDraft(calendarRange(cycle.start, cycle.end))}>Ekstreyi seç</button> : null}
        <button type='button' className='lab-review-primary' disabled={!valid || controls.isRefreshing} onClick={apply}>
          {controls.isRefreshing ? 'Güncelleniyor…' : 'Uygula'}
        </button>
      </div>
      {initial ? (
        <p className='lab-review-muted' role='status'>
          Uygulanan dönem · {formatLabRange(report.startDate, report.endDate)}
        </p>
      ) : null}
    </div>
  );
}

type Shortcut = { id: string; name: string; detail: string; tab: ReportTabId; preset?: ShortcutPreset };

const reportShortcuts: Shortcut[] = [
  { id: 'overview', name: 'Özete git', detail: 'Mevcut profil ve dönem', tab: 'ana' },
  { id: 'week', name: 'Son 7 gün', detail: 'Özet · Haftalık görünüm', tab: 'ana', preset: 'lastWeek' },
  { id: 'month', name: 'Bu ay', detail: 'Özet · Ayın başından bugüne', tab: 'ana', preset: 'thisMonth' },
  { id: 'previous', name: 'Geçen ay', detail: 'Özet · Önceki ayın tamamı', tab: 'ana', preset: 'prevMonth' },
  { id: 'installments', name: 'Taksit takvimi', detail: 'Taksitler · Planlı ödemeler', tab: 'plan' },
  { id: 'forecast', name: 'Tahmin', detail: 'Harcama tahmin oyunu', tab: 'rapor' },
  { id: 'settings', name: 'Ayarlar', detail: 'Tema, ses ve bütçe', tab: 'ayarlar' },
];

const statementShortcut: Shortcut = { id: 'statement', name: 'Ekstre dönemi', detail: 'Özet · Seçili profilin ekstresi', tab: 'ana', preset: 'ekstre' };

export function ReportShortcuts({ controls }: { controls: LabReviewControls }) {
  const [open, setOpen] = useState(false);
  const platform = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const shortcut = /Macintosh|iPad|iPhone/.test(platform) ? '⌘ K' : 'Ctrl K';
  const actions = validCutoff(controls.statementDays[controls.activeFlag])
    ? [...reportShortcuts.slice(0, 2), statementShortcut, ...reportShortcuts.slice(2)]
    : reportShortcuts;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented || event.altKey || event.shiftKey ||
          !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      if (document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      setOpen(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className='lab-review-stack'>
      <DialogTrigger isOpen={open} onOpenChange={setOpen}>
        <Button className='lab-review-command-button'>
          <Search size={18} aria-hidden='true' />
          <span>Rapor veya dönem ara</span>
          <kbd>{shortcut}</kbd>
        </Button>
        <ModalOverlay isDismissable className='lab-review-command-overlay'>
          <Modal className='lab-review-command-modal'>
            <Dialog className='lab-review-command-dialog'>
              <header className='lab-review-value-row'>
                <Heading slot='title'>Rapor kısayolları</Heading>
                <Button slot='close' className='lab-review-icon-button' aria-label='Kısayolları kapat'><X size={18} aria-hidden='true' /></Button>
              </header>
              <Autocomplete<Shortcut> filter={(text, query) =>
                searchKey(query).trim().split(/\s+/).every((word) => searchKey(text).includes(word))
              }>
                <SearchField aria-label='Rapor veya dönem ara' autoFocus>
                  <Input placeholder='Rapor veya dönem ara…' className='lab-review-command-input' />
                </SearchField>
                <Menu aria-label='Rapor kısayolları' items={actions} className='lab-review-command-list'
                  renderEmptyState={() => <p className='lab-review-empty'>Eşleşen kısayol yok.</p>}
                  onAction={(id) => {
                    const action = actions.find((item) => item.id === id);
                    if (!action) return;
                    setOpen(false);
                    controls.onNavigate(action.tab, action.preset);
                  }}
                >
                  {(action) => (
                    <MenuItem id={action.id} textValue={action.name + ' ' + action.detail} className='lab-review-command-item'>
                      <span><strong>{action.name}</strong><small>{action.detail}</small></span>
                      <ArrowUpRight size={15} aria-hidden='true' />
                    </MenuItem>
                  )}
                </Menu>
              </Autocomplete>
            </Dialog>
          </Modal>
        </ModalOverlay>
      </DialogTrigger>
      <p className='lab-review-muted'>Özet, planlı ödemeler ve sık kullanılan dönemlere hızlı geçiş.</p>
    </div>
  );
}
