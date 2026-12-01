import React, { lazy, Suspense, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  FlaskConical,
  House,
  RefreshCw,
  Settings,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { ReportData } from '../../../types';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import type { ReportViewProps } from '../../ReportView';
import { ReportTabId } from '../mobile/types';
import { MobilePersonSheet } from '../mobile/MobilePersonSheet';
import { MobileDateRangeSheet } from '../mobile/MobileDateRangeSheet';
import { DATE_OPTIONS } from '../mobile/constants';
import { useStatementDays } from '../../../hooks/useStatementDays';
import { statementWindow } from '../../../utils/statementWindow';
import { ThemePicker } from './ThemePicker';
import { SoundPreferenceToggle } from '../../ui/SoundPreferenceToggle';
import Loader from '../../ui/Loader';
import { DataStatusDot } from '../DataQualityStrip';
import { GuessingGamePhraseSettings } from './GuessingGamePhraseSettings';
import './web-v2.css';
import './styles-v3.css';
import { LazyCamSegmented, LazyCamTabBar } from './cam/lazy';

const SpendingSummary = lazy(() =>
  import('./SpendingSummary').then((module) => ({
    default: module.SpendingSummary,
  }))
);
const GuessingGame = lazy(() =>
  import('./GuessingGame').then((module) => ({ default: module.GuessingGame }))
);
const Installments = lazy(() =>
  import('./Installments').then((module) => ({ default: module.Installments }))
);
const ChartLab = lazy(() =>
  import('../../lab/ChartLab').then((module) => ({ default: module.ChartLab }))
);
const BudgetSettingsSheet = lazy(() =>
  import('../../budgets/BudgetSettingsSheet').then((module) => ({
    default: module.BudgetSettingsSheet,
  }))
);

const tabs = [
  { id: 'ana', label: 'Özet', icon: House },
  { id: 'rapor', label: 'Tahmin', icon: Sparkles },
  { id: 'plan', label: 'Taksitler', icon: CalendarDays },
  { id: 'lab', label: 'Lab', icon: FlaskConical },
  { id: 'ayarlar', label: 'Ayarlar', icon: Settings },
] as const;

type WebReportLayoutProps =
  & Pick<
    ReportViewProps,
    | 'activeTab'
    | 'setActiveTab'
    | 'selectedFlag'
    | 'handleFlagChange'
    | 'FLAGS'
    | 'setStep'
    | 'handleRefresh'
    | 'isRefreshing'
    | 'isBackgroundRefreshing'
    | 'selectedDatePreset'
    | 'handleDatePreset'
    | 'styleId'
    | 'setStyleId'
    | 'paletteId'
    | 'setPaletteId'
    | 'selectedBudget'
    | 'selectedAccount'
    | 'isSharedView'
  >
  & { reportData: ReportData };

export const WebReportLayout: React.FC<WebReportLayoutProps> = ({
  reportData,
  activeTab,
  setActiveTab,
  selectedFlag,
  handleFlagChange,
  FLAGS,
  setStep,
  handleRefresh,
  isRefreshing,
  isBackgroundRefreshing,
  selectedDatePreset,
  handleDatePreset,
  styleId,
  setStyleId,
  paletteId,
  setPaletteId,
  selectedBudget,
  selectedAccount,
  isSharedView,
}) => {
  const effectiveBudget = useEffectiveBudget(selectedFlag);
  const isCam = styleId === 'cam';
  const [personOpen, setPersonOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const mainRef = useRef<HTMLElement | null>(null);
  const currentTab = isSharedView || !tabs.some((tab) => tab.id === activeTab)
    ? 'ana'
    : activeTab;
  const person = FLAGS.find((flag) => flag.value === selectedFlag);
  const personLabel = selectedFlag ? person?.label || 'Seçili kişi' : 'Aile';
  const dateLabel = `${
    new Date(`${reportData.startDate}T12:00:00`).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
    })
  } – ${
    new Date(`${reportData.endDate}T12:00:00`).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }`;
  const changeTab = (tab: ReportTabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
    // Move keyboard/screen-reader focus to the new page so the change is announced.
    mainRef.current?.focus({ preventScroll: true });
  };
  const pending = Boolean(isRefreshing || isBackgroundRefreshing);
  const statementDays = useStatementDays();
  const statementDay = selectedFlag ? statementDays[selectedFlag] : undefined;
  const periodChips = DATE_OPTIONS.filter((option) => option.id !== 'ekstre' || statementDay !== undefined);
  const pickPeriod = (id: string) => {
    if (id === 'custom') setDateOpen(true);
    else if (id === 'ekstre' && statementDay !== undefined) handleDatePreset('ekstre', statementWindow(statementDay));
    else handleDatePreset(id);
  };

  const periodChipsClassic = (
    <div className='ht3-period-chips' role='group' aria-label='Dönem'>
      {periodChips.map((option) => (
        <button
          key={option.id}
          type='button'
          aria-pressed={option.id === selectedDatePreset}
          onClick={() => pickPeriod(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
  const navigationClassic = (
    <nav
      className='ht2-navigation'
      aria-label='Ana navigasyon'
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            id={`ht2-tab-${tab.id}`}
            aria-current={currentTab === tab.id ? 'page' : undefined}
            data-key={tabs.indexOf(tab) + 1}
            onClick={() => changeTab(tab.id)}
          >
            <span>
              <Icon size={21} aria-hidden='true' />
            </span>
            {tab.label}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className='ht2-app mobile-ledger-root'>
      {isCam ? <div className='ht3-cam-backdrop' data-glisse-backdrop aria-hidden='true' /> : null}
      <header className='ht2-header'>
        <div className='ht2-header-inner'>
          <button
            className='ht2-icon-button'
            onClick={() => setStep(2)}
            aria-label='Geri dön'
          >
            <ArrowLeft size={20} />
          </button>
          <button
            className='ht2-profile'
            onClick={() => setPersonOpen(true)}
            disabled={isSharedView}
            aria-label={`Seçili profil: ${personLabel}. Profili değiştir`}
            aria-haspopup='dialog'
          >
            <span className='ht2-avatar' aria-hidden='true'>
              {person?.icon || '●'}
            </span>
            <strong>{personLabel}</strong>
            {!isSharedView ? <ChevronDown size={16} /> : null}
          </button>
          <div className='ht2-header-actions'>
            <DataStatusDot reportData={reportData} />
            <button
              className='ht2-icon-button'
              onClick={() => {
                handleRefresh();
                setRefreshVersion((value) => value + 1);
              }}
              disabled={pending || isSharedView}
              aria-label='Verileri yenile'
            >
              <RefreshCw size={20} className={pending ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
        {currentTab === 'ana' && !isSharedView
          ? (
            isCam
              ? (
                <Suspense fallback={periodChipsClassic}>
                  <LazyCamSegmented
                    ariaLabel='Dönem'
                    items={periodChips.map((option) => ({
                      value: option.id,
                      label: option.id === 'ekstre' ? 'Ekstre' : option.label,
                    }))}
                    value={selectedDatePreset}
                    onValueChange={pickPeriod}
                  />
                </Suspense>
              )
              : periodChipsClassic
          )
          : null}
        <div className='ht2-progress' data-active={pending} aria-hidden='true' />
      </header>
      <main
        ref={mainRef}
        tabIndex={-1}
        aria-busy={pending}
        className={`ht2-content ht2-content-${currentTab}`}
        id={`ht2-panel-${currentTab}`}
        aria-labelledby={isSharedView || isCam ? undefined : `ht2-tab-${currentTab}`}
        aria-label={isSharedView ? 'Harcama özeti' : isCam ? tabs.find((tab) => tab.id === currentTab)?.label : undefined}
      >
        {currentTab === 'ana'
          ? (
            <div className='ht2-period-row'>
              <span>Özet</span>
              <button
                className='ht2-button'
                disabled={isSharedView}
                onClick={() => setDateOpen(true)}
                aria-haspopup='dialog'
              >
                <CalendarDays size={15} />
                <span>{dateLabel}</span>
                <ChevronDown size={14} />
              </button>
            </div>
          )
          : null}
        <p className='ht2-sr-only' role='status' aria-live='polite'>
          {pending ? 'Veriler güncelleniyor' : ''}
        </p>
        <Suspense
          fallback={
            <div className='ht2-empty' role='status' aria-live='polite'>
              <Loader size={42} />
              <p>Hazırlanıyor…</p>
            </div>
          }
        >
          {currentTab === 'ana'
            ? (
              <SpendingSummary
                key={`${selectedFlag}-${reportData.startDate}-${reportData.endDate}`}
                reportData={reportData}
                selectedFlag={selectedFlag}
                flags={FLAGS}
                effectiveBudget={effectiveBudget}
                hideDetails={isSharedView &&
                  reportData.sharedMode === 'summary'}
              />
            )
            : null}
          {currentTab === 'rapor'
            ? (
              <GuessingGame
                key={`${selectedFlag}-${selectedBudget}-${selectedAccount}-${refreshVersion}`}
                budgetId={selectedBudget}
                accountId={selectedAccount}
                flag={selectedFlag}
                personLabel={personLabel}
                currencySymbol={reportData.currencySymbol || '₺'}
                onSelectPerson={() => setPersonOpen(true)}
              />
            )
            : null}
          {currentTab === 'lab'
            ? (
              <ChartLab
                reportData={reportData}
                effectiveBudget={effectiveBudget}
                history={{ budgetId: selectedBudget, accountId: selectedAccount, flag: selectedFlag }}
              />
            )
            : null}
          {currentTab === 'plan'
            ? <Installments key={selectedFlag} reportData={reportData} />
            : null}
          {currentTab === 'ayarlar'
            ? (
              <section className='ht2-settings'>
                <div className='ht2-page-heading'>
                  <p className='ht2-eyebrow'>SANA GÖRE</p>
                  <h1>Ayarlar</h1>
                </div>
                <div className='ht2-card'>
                  <h2>Bütçe ve ekstre</h2>
                  <p className='ht2-muted'>
                    Kişisel bütçeler, kategori hedefleri ve ekstre günleri.
                  </p>
                  <button
                    className='ht2-button'
                    onClick={() => setBudgetOpen(true)}
                  >
                    <Wallet size={18} /> Bütçe ayarlarını düzenle
                  </button>
                </div>
                <ThemePicker
                  styleId={styleId}
                  paletteId={paletteId}
                  onStyleChange={setStyleId}
                  onPaletteChange={setPaletteId}
                />
                <div className='ht2-card'>
                  <h2>Ses</h2>
                  <SoundPreferenceToggle />
                </div>
                <GuessingGamePhraseSettings />
                <p className='ht2-version'>HarcamaTakip 3 · Web 3.0.0</p>
              </section>
            )
            : null}
        </Suspense>
      </main>
      {!isSharedView
        ? (
          isCam
            ? (
              <Suspense fallback={navigationClassic}>
                <LazyCamTabBar
                  items={tabs.map((tab) => {
                    const Icon = tab.icon;
                    return { value: tab.id, label: tab.label, icon: <Icon size={22} aria-hidden='true' /> };
                  })}
                  value={currentTab}
                  onValueChange={(value) => changeTab(value as ReportTabId)}
                />
              </Suspense>
            )
            : navigationClassic
        )
        : null}
      <MobilePersonSheet
        isOpen={personOpen && !isSharedView}
        onClose={() => setPersonOpen(false)}
        selectedFlag={selectedFlag}
        handleFlagChange={handleFlagChange}
        flags={FLAGS}
      />
      <MobileDateRangeSheet
        isOpen={dateOpen && !isSharedView}
        onClose={() => setDateOpen(false)}
        selectedFlag={selectedFlag}
        selectedDatePreset={selectedDatePreset}
        handleDatePreset={handleDatePreset}
        startDate={reportData.startDate}
        endDate={reportData.endDate}
      />
      {budgetOpen
        ? (
          <Suspense fallback={null}>
            <BudgetSettingsSheet
              isOpen={budgetOpen}
              onClose={() => setBudgetOpen(false)}
              reportData={reportData}
            />
          </Suspense>
        )
        : null}
    </div>
  );
};
