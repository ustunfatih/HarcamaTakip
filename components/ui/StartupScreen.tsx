import React from 'react';
import './loader.css';

export const StartupScreen: React.FC<{ message?: string }> = (
  { message = 'Harcamaların hazırlanıyor…' },
) => (
  <main className='ht2-startup' aria-label='HarcamaTakip 3 açılıyor'>
    <div className='ht2-startup-content'>
      <div className='ht2-startup-logo'>
        <div className='ht2-startup-liquid' aria-hidden='true'>
          <div className='ht2-startup-liquid-level'>
            <svg className='ht2-startup-wave ht2-startup-wave-back' viewBox='0 0 200 100' preserveAspectRatio='none'>
              <path d='M0 48 C12.5 36 37.5 36 50 48 S87.5 60 100 48 C112.5 36 137.5 36 150 48 S187.5 60 200 48 V100 H0 Z' />
            </svg>
            <svg className='ht2-startup-wave ht2-startup-wave-front' viewBox='0 0 200 100' preserveAspectRatio='none'>
              <path d='M0 48 C12.5 36 37.5 36 50 48 S87.5 60 100 48 C112.5 36 137.5 36 150 48 S187.5 60 200 48 V100 H0 Z' />
            </svg>
            <span className='ht2-startup-bubble' />
            <span className='ht2-startup-bubble' />
            <span className='ht2-startup-bubble' />
          </div>
        </div>
        <b aria-hidden='true'>3</b>
      </div>
      <h1>
        Harcama<span>Takip 3</span>
      </h1>
      <p>
        Harcamaların bir bakışta.<br />Biraz merak, biraz tahmin.
      </p>
      <p className='ht2-startup-status' role='status'>{message}</p>
    </div>
  </main>
);
