import React from 'react';
import Loader from './Loader';

export const StartupScreen: React.FC<{ message?: string }> = (
  { message = 'Harcamaların hazırlanıyor…' },
) => (
  <main className='ht2-startup' aria-label='HarcamaTakip 3 açılıyor'>
    <div className='ht2-startup-content'>
      <div className='ht2-startup-logo'>
        <Loader size={84} />
        <b aria-hidden='true'>2</b>
      </div>
      <h1>
        Harcama<span>Takip 2</span>
      </h1>
      <p>
        Harcamaların bir bakışta.<br />Biraz merak, biraz tahmin.
      </p>
      <p className='ht2-startup-status' role='status'>{message}</p>
    </div>
  </main>
);
