import React from 'react';
import {
  PALETTE_IDS,
  PALETTES,
  STYLE_IDS,
  STYLES,
  type PaletteId,
  type StyleId,
} from '../../../utils/themes';

/** A tiny drawing of each style, painted in the active palette. */
const StylePreview: React.FC<{ styleId: StyleId }> = ({ styleId }) => {
  switch (styleId) {
    case 'defter':
      return (
        <span className='ht3-th ht3-th-defter' aria-hidden='true'>
          <small>Toplam harcama</small>
          <b>48.320</b>
          <i style={{ width: '88%' }} />
          <i style={{ width: '64%' }} />
        </span>
      );
    case 'pano':
      return (
        <span className='ht3-th ht3-th-pano' aria-hidden='true'>
          <b>₺48K</b>
          <span><i style={{ flex: 3 }} /><i style={{ flex: 2 }} /><i style={{ flex: 1.4 }} /></span>
        </span>
      );
    case 'yumusak':
      return (
        <span className='ht3-th ht3-th-yumusak' aria-hidden='true'>
          <span className='ht3-th-ring' />
          <b>₺48.320</b>
        </span>
      );
    case 'terminal':
      return (
        <span className='ht3-th ht3-th-terminal' aria-hidden='true'>
          <small>// toplam</small>
          <b>₺48.320</b>
          <span>██████<span>░░░</span></span>
        </span>
      );
    case 'dergi':
      return (
        <span className='ht3-th ht3-th-dergi' aria-hidden='true'>
          <b>Ekim pahalı gidiyor.</b>
          <i />
        </span>
      );
    case 'bento':
      return (
        <span className='ht3-th ht3-th-bento' aria-hidden='true'>
          <i className='ht3-th-accent'>48K</i>
          <i />
          <i />
        </span>
      );
    case 'kokpit':
      return (
        <span className='ht3-th ht3-th-kokpit' aria-hidden='true'>
          <span className='ht3-th-side'><i /><i /><i /></span>
          <span className='ht3-th-kpis'><b>48K</b><b>%74</b><b>79K</b><b>2,5K</b></span>
        </span>
      );
    case 'cam':
      return (
        <span className='ht3-th ht3-th-cam' aria-hidden='true'>
          <b>₺48.320</b>
          <span className='ht3-th-cam-bar'><i /><i /><i /></span>
        </span>
      );
  }
};

export const ThemePicker: React.FC<{
  styleId: StyleId;
  paletteId: PaletteId;
  onStyleChange: (styleId: StyleId) => void;
  onPaletteChange: (paletteId: PaletteId) => void;
}> = ({ styleId, paletteId, onStyleChange, onPaletteChange }) => (
  <>
    <div className='ht2-card'>
      <h2>Tema</h2>
      <p className='ht2-muted'>Yazı karakterini ve ekranın biçimini değiştirir.</p>
      <div className='ht3-style-list' role='group' aria-label='Tema'>
        {STYLE_IDS.map((id) => {
          const style = STYLES[id];
          return (
            <button
              key={id}
              type='button'
              className='ht3-style-option'
              aria-pressed={id === styleId}
              onClick={() => onStyleChange(id)}
            >
              <StylePreview styleId={id} />
              <span className='ht3-style-text'>
                <span className={`ht3-style-name ht3-style-name-${id}`}>{style.label}</span>
                <span className='ht3-style-fonts'>
                  {style.fontSamples.map((sample, index) => (
                    <React.Fragment key={sample.label}>
                      {index ? ' + ' : null}
                      <span style={{ fontFamily: sample.fontFamily, fontStretch: sample.fontStretch, fontWeight: sample.fontWeight }}>
                        {sample.label}
                      </span>
                    </React.Fragment>
                  ))}
                </span>
              </span>
              <span className='ht3-radio' aria-hidden='true' />
            </button>
          );
        })}
      </div>
    </div>
    <div className='ht2-card'>
      <h2>Renk</h2>
      <p className='ht2-muted'>
        Önerilen: {PALETTES[STYLES[styleId].suggestedPalette].label}. Antrasit, Gece ve Orman koyu renklerdir.
      </p>
      <div className='ht3-swatches' role='group' aria-label='Renk'>
        {PALETTE_IDS.map((id) => {
          const colors = PALETTES[id].colors;
          return (
            <button
              key={id}
              type='button'
              className='ht3-swatch'
              aria-pressed={id === paletteId}
              onClick={() => onPaletteChange(id)}
            >
              <span className='ht3-swatch-chips' aria-hidden='true'>
                {[colors.bg, colors.sunken, colors.accent, colors.accent2].map((color) => (
                  <i key={color} style={{ background: color }} />
                ))}
              </span>
              {PALETTES[id].label}
            </button>
          );
        })}
      </div>
    </div>
  </>
);
