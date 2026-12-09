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
import { SelectionAvatar } from '../../ui/SelectionAvatar';
import { DataStatusDot } from '../DataQualityStrip';
import { GuessingGamePhraseSettings } from './GuessingGamePhraseSettings';
import { ReportNavigationDock } from './ReportNavigationDock';
import { CamGlassButton, CamGlassFallback, CamGlassSurface, CamGlassTabs } from '../../ui/glass/CamGlass';
import './web-v2.css';
import './styles-v3.css';
import { LazyGlassButton, LazyGlassSegmented, LazyGlassTabBar } from '../../ui/glass/LazyGlass';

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
  const camControls = isCam && !isSharedView;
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

  const goBack = () => setStep(2);
  const openPerson = () => setPersonOpen(true);
  const refresh = () => {
    handleRefresh();
    setRefreshVersion((value) => value + 1);
  };
  const profileLabel = `Seçili profil: ${personLabel}. Profili değiştir`;
  const profileContent = (
    <>
      <span data-glass-skip className='inline-flex'><SelectionAvatar kind='profile' selectionId={selectedFlag} size={32} /></span>
      <strong data-glass-skip>{personLabel}</strong>
      {!isSharedView ? <ChevronDown size={16} aria-hidden='true' /> : null}
    </>
  );
  const refreshIcon = <RefreshCw size={20} className={pending ? 'animate-spin' : ''} aria-hidden='true' />;
  // Shown while the glass chunk loads (first visit only), so the toolbar is
  // never empty.
  const backClassic = (
    <button className='ht2-icon-button' onClick={goBack} aria-label='Geri dön'>
      <ArrowLeft size={20} aria-hidden='true' />
    </button>
  );
  const profileClassic = (
    <button className='ht2-profile' onClick={openPerson} disabled={isSharedView} aria-label={profileLabel} aria-haspopup='dialog'>
      {profileContent}
    </button>
  );
  const refreshClassic = (
    <button className='ht2-icon-button' onClick={refresh} disabled={pending || isSharedView} aria-label='Verileri yenile'>
      {refreshIcon}
    </button>
  );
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
          {camControls ? (
            <CamGlassFallback fallback={backClassic}>
              <CamGlassButton className='ht3-cam-icon' pull={false} size='lg' icon={<ArrowLeft size={20} aria-hidden='true' />} onClick={goBack} aria-label='Geri dön' />
            </CamGlassFallback>
          ) : (
            <Suspense fallback={backClassic}>
              <LazyGlassButton
                className='ht3-glass-icon'
                icon={<ArrowLeft size={20} aria-hidden='true' />}
                onClick={goBack}
                aria-label='Geri dön'
              />
            </Suspense>
          )}
          {camControls ? (
            <CamGlassFallback fallback={profileClassic}>
              <CamGlassButton className='ht2-profile ht3-cam-profile' pull={false} size='lg' onClick={openPerson} aria-label={profileLabel} aria-haspopup='dialog'>
                {profileContent}
              </CamGlassButton>
            </CamGlassFallback>
          ) : (
            <Suspense fallback={profileClassic}>
              <LazyGlassButton
                className='ht2-profile ht3-glass-profile'
                onClick={openPerson}
                disabled={isSharedView}
                aria-label={profileLabel}
                aria-haspopup='dialog'
              >
                {profileContent}
              </LazyGlassButton>
            </Suspense>
          )}
          <div className='ht2-header-actions'>
            <DataStatusDot reportData={reportData} />
            {camControls ? (
              <CamGlassFallback fallback={refreshClassic}>
                <CamGlassButton className='ht3-cam-icon' pull={false} size='lg' icon={refreshIcon} onClick={refresh} disabled={pending} aria-label='Verileri yenile' />
              </CamGlassFallback>
            ) : (
              <Suspense fallback={refreshClassic}>
                <LazyGlassButton
                  className='ht3-glass-icon'
                  icon={refreshIcon}
                  onClick={refresh}
                  disabled={pending || isSharedView}
                  aria-label='Verileri yenile'
                />
              </Suspense>
            )}
          </div>
        </div>
        {currentTab === 'ana' && !isSharedView
          ? (
            camControls ? (
              <CamGlassFallback fallback={periodChipsClassic}>
                <div className='ht3-cam-period-scroll'>
                  <CamGlassTabs
                    aria-label='Dönem'
                    className='ht3-cam-period-tabs'
                    options={periodChips.map((option) => ({
                      value: option.id,
                      label: option.id === 'ekstre' ? 'Ekstre' : option.label,
                    }))}
                    value={selectedDatePreset}
                    onValueChange={pickPeriod}
                    size='md'
                  />
                </div>
              </CamGlassFallback>
            ) : (
              <Suspense fallback={periodChipsClassic}>
                <LazyGlassSegmented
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
          )
          : null}
        <div className='ht2-progress' data-active={pending} aria-hidden='true' />
      </header>
      <main
        ref={mainRef}
        tabIndex={-1}
        aria-busy={pending}
        data-glass-skip={isCam ? '' : undefined}
        className={`ht2-content ht2-content-${currentTab}`}
        id={`ht2-panel-${currentTab}`}
        aria-label={isSharedView ? 'Harcama özeti' : tabs.find((tab) => tab.id === currentTab)?.label}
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
                camGlass={camControls}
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
                <CamGlassSurface enabled={camControls}>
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
                </CamGlassSurface>
                <ThemePicker
                  styleId={styleId}
                  paletteId={paletteId}
                  onStyleChange={setStyleId}
                  onPaletteChange={setPaletteId}
                />
                <CamGlassSurface enabled={camControls}>
                  <div className='ht2-card'>
                    <h2>Ses</h2>
                    <SoundPreferenceToggle camGlass={camControls} />
                  </div>
                </CamGlassSurface>
                <GuessingGamePhraseSettings />
                <p className='ht2-version'>HarcamaTakip 3 · Web 3.0.0</p>
              </section>
            )
            : null}
        </Suspense>
      </main>
      {!isSharedView
        ? (
          <ReportNavigationDock>
            <Suspense fallback={navigationClassic}>
              <LazyGlassTabBar
                items={tabs.map((tab) => {
                  const Icon = tab.icon;
                  return { value: tab.id, label: tab.label, icon: <Icon size={22} aria-hidden='true' /> };
                })}
                value={currentTab}
                onValueChange={(value) => changeTab(value as ReportTabId)}
              />
            </Suspense>
          </ReportNavigationDock>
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
