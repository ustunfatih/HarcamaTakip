import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { applyTheme, resolvePalette, resolveStyle, type PaletteId, type StyleId } from '../../utils/themes';
import { WebReportLayout } from '../report/v2/WebReportLayout';
import type { ReportTabId } from '../report/mobile/types';
import { report } from './demoData';

/*
 * Dev-only harness that renders the whole report layout with seeded sample
 * data, for working on the desktop layout without signing in.
 * `?style=terminal&palette=gece&tab=lab` pick the starting look and tab.
 */

const FLAGS = [
  { value: 'orange', label: 'Kişi 1', color: '#E0603A', icon: '🟠' },
  { value: 'purple', label: 'Kişi 2', color: '#8E4FD6', icon: '🟣' },
];
const demoReport = {
  ...report,
  spendByPerson: { orange: report.totalSpent * 0.54, purple: report.totalSpent * 0.31, none: report.totalSpent * 0.15 },
};

const Demo = () => {
  const params = new URLSearchParams(window.location.search);
  const [styleId, setStyleId] = useState<StyleId>(resolveStyle(params.get('style')));
  const [paletteId, setPaletteId] = useState<PaletteId>(resolvePalette(params.get('palette')));
  const [tab, setTab] = useState<ReportTabId>((params.get('tab') as ReportTabId) || 'ana');
  const [flag, setFlag] = useState('');
  const [preset, setPreset] = useState('thisMonth');
  useEffect(() => applyTheme(styleId, paletteId), [styleId, paletteId]);
  return (
    <WebReportLayout
      reportData={demoReport}
      activeTab={tab}
      setActiveTab={setTab}
      selectedFlag={flag}
      handleFlagChange={setFlag}
      FLAGS={FLAGS}
      setStep={() => {}}
      handleRefresh={() => {}}
      isRefreshing={false}
      isBackgroundRefreshing={false}
      selectedDatePreset={preset}
      handleDatePreset={setPreset}
      styleId={styleId}
      setStyleId={setStyleId}
      paletteId={paletteId}
      setPaletteId={setPaletteId}
      selectedBudget='demo'
      selectedAccount='demo'
      isSharedView={false}
    />
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<Demo />);
