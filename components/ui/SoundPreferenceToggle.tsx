import React, { Suspense, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { getUISoundEnabled, playUISound, setUISoundEnabled } from '../../utils/uiSound';
import { LazyGlassSwitch } from './glass/LazyGlass';
import { CamGlassFallback, CamGlassSwitch } from './glass/CamGlass';

export const SoundPreferenceToggle: React.FC<{ camGlass?: boolean }> = ({ camGlass = false }) => {
  const [enabled, setEnabled] = useState(getUISoundEnabled);

  const setSound = (nextEnabled: boolean) => {
    if (nextEnabled === enabled) return;
    setEnabled(nextEnabled);
    setUISoundEnabled(nextEnabled);
    if (nextEnabled) playUISound('toggle-on');
  };

  // A plain row with a Liquid Glass switch (Glisse): the switch is the one
  // control a screen reader lands on, labelled by its aria-label.
  const fallback = (
    <div className="mt-3 flex w-full items-center gap-3 px-1 py-2" style={{ color: 'var(--ledger-ink-2)' }}>
      {enabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">Ses efektleri</span>
        <span className="mt-0.5 block text-[11px] opacity-70">Kısa arayüz tıklamaları ve durum geri bildirimleri</span>
      </span>
      <Suspense fallback={<span aria-hidden="true" style={{ width: 62, height: 26 }} />}>
        <LazyGlassSwitch aria-label="Ses efektleri" checked={enabled} onCheckedChange={setSound} />
      </Suspense>
    </div>
  );
  if (!camGlass) return fallback;

  return (
    <CamGlassFallback fallback={fallback}>
      <div className="mt-3 flex w-full items-center gap-3 px-1 py-2">
        {enabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
        <CamGlassSwitch label="Ses efektleri" description="Kısa arayüz tıklamaları ve durum geri bildirimleri" checked={enabled} onChange={setSound} size="lg" />
      </div>
    </CamGlassFallback>
  );

};
