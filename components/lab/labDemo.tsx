import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { applyTheme, PALETTE_IDS, STYLE_IDS, type PaletteId, type StyleId } from '../../utils/themes';
import { ChartLab } from './ChartLab';
import { budget, demoPriceHistory, report } from './demoData';
import '../report/v2/web-v2.css';
import '../report/v2/styles-v3.css';

/* Dev-only harness that renders the chart lab with seeded sample data. */

const Demo = () => {
  const params = new URLSearchParams(window.location.search);
  const [style, setStyle] = useState<StyleId>((params.get('style') as StyleId) || 'defter');
  const [palette, setPalette] = useState<PaletteId>((params.get('palette') as PaletteId) || 'kobalt');
  const [range, setRange] = useState({ start: report.startDate, end: report.endDate });
  const [flag, setFlag] = useState('');
  const [target, setTarget] = useState('');
  useEffect(() => applyTheme(style, palette), [style, palette]);
  return (
    <div className='ht2-app mobile-ledger-root'>
      <main className='ht2-content'>
        <div style={{ display: 'flex', gap: 8, padding: '12px 0' }}>
          <select value={style} onChange={(event) => setStyle(event.target.value as StyleId)}>
            {STYLE_IDS.map((id) => <option key={id}>{id}</option>)}
          </select>
          <select value={palette} onChange={(event) => setPalette(event.target.value as PaletteId)}>
            {PALETTE_IDS.map((id) => <option key={id}>{id}</option>)}
          </select>
        </div>
        {target ? <p role='status'>Örnek hedef · {target}</p> : null}
        <ChartLab
          reportData={{ ...report, startDate: range.start, endDate: range.end }}
          effectiveBudget={budget}
          sampleHistory={demoPriceHistory}
          reviewControls={{
            flags: [{ value: '', label: 'Aile' }, { value: 'orange', label: 'Deniz' }, { value: 'purple', label: 'Ece' }],
            activeFlag: flag,
            statementDays: { orange: 20, purple: 27 },
            onApplyRange: (_preset, dates, profile) => { setRange(dates); setFlag(profile); },
            onNavigate: (tab, preset) => setTarget([tab, preset].filter(Boolean).join(' · ')),
          }}
        />
      </main>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<Demo />);
