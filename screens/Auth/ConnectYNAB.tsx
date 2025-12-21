import React, { ChangeEvent, FormEvent } from 'react';
import { AlertCircle, Info, Key, Loader2 } from 'lucide-react';
import HapticButton from '../../components/HapticButton';

interface ConnectYNABProps {
  token: string;
  error: string | null;
  isLoading: boolean;
  onTokenChange: (value: string) => void;
  onConnect: (token: string) => void;
}

const ConnectYNAB: React.FC<ConnectYNABProps> = ({
  token,
  error,
  isLoading,
  onTokenChange,
  onConnect,
}) => {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onConnect(token);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onTokenChange(event.target.value);
  };

  return (
    <div className="min-h-screen flex flex-col p-6 max-w-md mx-auto animate-spring-in">
      <div className="flex-1 flex flex-col justify-center pt-20">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-8 shadow-xl shadow-blue-500/20">
          <Key className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-4xl font-black tracking-tight mb-4 text-[#191919] dark:text-white">
          YNAB bağlantısını kurun
        </h1>
        <p className="text-gray-500 font-medium leading-relaxed mb-12">
          Kişisel erişim token'ınızı güvenle girin. Bilgiler yalnızca bu cihazda tutulur.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="relative">
            <input
              type="password"
              value={token}
              onChange={handleChange}
              className="w-full bg-transparent border-b-2 border-gray-200 dark:border-zinc-800 py-4 text-xl font-bold focus:border-blue-500 outline-none transition-colors placeholder:text-gray-300 text-[#191919] dark:text-white"
              placeholder="Erişim Token'ı"
              autoComplete="off"
              required
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-500 text-xs font-bold bg-red-50 dark:bg-red-500/10 p-4 rounded-xl">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-3 items-start p-4 bg-gray-100 dark:bg-zinc-900 rounded-2xl border border-black/5 dark:border-white/5">
            <div className="w-9 h-9 rounded-2xl bg-white dark:bg-black flex items-center justify-center shadow-sm">
              <Info className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
              <p className="font-semibold text-[#191919] dark:text-white">Token nasıl alınır?</p>
              <p>
                <a
                  href="https://app.ynab.com/settings/developer"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 font-semibold underline"
                >
                  YNAB geliştirici ayarları
                </a>
                'ndan yeni bir kişisel erişim token'ı oluşturun ve buraya yapıştırın.
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Token'ı istediğiniz zaman aynı sayfadan iptal ederek bağlantıyı güvenle kapatabilirsiniz.
              </p>
            </div>
          </div>
        </form>
      </div>

      <div className="pb-safe pt-8">
        <HapticButton
          onClick={() => onConnect(token)}
          disabled={isLoading || !token}
          className={`w-full h-14 rounded-full font-black text-lg transition-all flex justify-center items-center shadow-lg ${
            isLoading || !token
              ? 'bg-gray-100 dark:bg-zinc-800 text-gray-400'
              : 'bg-blue-600 text-white shadow-blue-500/20'
          }`}
        >
          {isLoading ? <Loader2 className="animate-spin" /> : 'YNAB\'e Bağlan'}
        </HapticButton>
        <p className="text-center text-[10px] text-gray-400 mt-4 uppercase font-bold tracking-widest">
          Verileriniz yerelde saklanır
        </p>
      </div>
    </div>
  );
};

export default ConnectYNAB;
