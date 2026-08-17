import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { getUISoundEnabled, playUISound, setUISoundEnabled } from '../../utils/uiSound';

export const SoundPreferenceToggle: React.FC = () => {
  const [enabled, setEnabled] = useState(getUISoundEnabled);

  const toggle = () => {
    const nextEnabled = !enabled;
    setEnabled(nextEnabled);
    setUISoundEnabled(nextEnabled);
    if (nextEnabled) playUISound('toggle-on');
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={toggle}
      className="mt-3 flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left"
      style={{
        borderColor: 'var(--ledger-hairline)',
        background: 'var(--ledger-surface)',
        color: 'var(--ledger-ink-2)',
      }}
    >
      {enabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">Ses efektleri</span>
        <span className="mt-0.5 block text-[11px] opacity-70">Kısa arayüz tıklamaları ve durum geri bildirimleri</span>
      </span>
      <span
        aria-hidden="true"
        className="relative h-6 w-10 rounded-full p-0.5"
        style={{ background: enabled ? 'var(--theme-accent)' : 'var(--ledger-hairline)' }}
      >
        <span
          className="block h-5 w-5 rounded-full bg-white shadow-sm transition-transform"
          style={{ transform: enabled ? 'translateX(16px)' : 'translateX(0)' }}
        />
      </span>
    </button>
  );
};
