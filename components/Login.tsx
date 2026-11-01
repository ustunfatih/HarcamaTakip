import React, { useState } from 'react';
import { LockKeyhole, LoaderCircle } from 'lucide-react';

export const Login: React.FC<{ onLoginSuccess: () => void; initialError?: string | null }> = ({ onLoginSuccess, initialError }) => {
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState(initialError || '');
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!accessCode.trim() || loading) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ accessCode: accessCode.trim() }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || 'Giriş başarısız oldu.');
      onLoginSuccess();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Giriş sırasında bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-5" style={{ background: 'var(--ledger-bg)' }}>
      <form onSubmit={submit} className="w-full max-w-sm fintech-card p-7" aria-label="Giriş formu">
        <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: 'var(--theme-accent)', color: 'var(--theme-on-accent)' }}>
          <LockKeyhole size={20} />
        </div>
        <p className="text-[10px] font-black uppercase tracking-[0.22em]" style={{ color: 'var(--theme-accent)' }}>HarcamaTakip 3</p>
        <h1 className="mt-2 text-3xl font-black" style={{ color: 'var(--theme-text-primary)' }}>Hoş geldiniz</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--theme-text-secondary)' }}>Devam etmek için erişim kodunuzu girin.</p>
        <label className="mt-6 block text-xs font-bold" style={{ color: 'var(--ledger-ink-1)' }} htmlFor="access-code">Erişim kodu</label>
        <input id="access-code" type="password" autoComplete="current-password" autoFocus value={accessCode} onChange={(event) => setAccessCode(event.target.value)} disabled={loading} className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:ring-2" style={{ background: 'var(--ledger-sunken)', borderColor: 'var(--ledger-hairline)', color: 'var(--ledger-ink-1)', ['--tw-ring-color' as string]: 'var(--theme-accent)' }} />
        {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading || !accessCode.trim()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-bold disabled:opacity-50" style={{ background: 'var(--theme-accent)', color: 'var(--theme-on-accent)' }}>
          {loading && <LoaderCircle size={16} className="animate-spin" />} {loading ? 'Giriş yapılıyor…' : 'Giriş yap'}
        </button>
      </form>
    </main>
  );
};
