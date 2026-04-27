import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';

interface LedgerMobileCustomDateSheetProps {
  isOpen: boolean;
  isLiteMode: boolean;
  startDate: string;
  endDate: string;
  setStartDate: (date: string) => void;
  setEndDate: (date: string) => void;
  handleDatePreset: (preset: string) => void;
  onGenerateReport: () => void;
}

export const LedgerMobileCustomDateSheet: React.FC<LedgerMobileCustomDateSheetProps> = ({
  isOpen,
  isLiteMode,
  startDate,
  endDate,
  setStartDate,
  setEndDate,
  handleDatePreset,
  onGenerateReport,
}) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        className="fixed inset-0 z-[100] flex items-end justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={() => handleDatePreset('custom')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: isLiteMode ? 0 : 0.2 }}
        />

        <motion.div
          className="relative w-full max-w-[min(28rem,calc(100vw-2rem))] bg-white dark:bg-zinc-900 rounded-t-[32px] p-6 pb-10 shadow-2xl"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={isLiteMode ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 24 }}
        >
          <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto mb-6" />

          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-black text-[#191919] dark:text-white">Özel Tarih Aralığı</h3>
            <button
              onClick={() => handleDatePreset('custom')}
              aria-label="Özel tarih aralığını kapat"
              className="w-8 h-8 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 transition-all active:scale-90"
            >
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-hig-caption2 font-black text-gray-400 uppercase tracking-widest mb-2">
                Başlangıç Tarihi
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="w-full px-4 py-3 bg-gray-100 dark:bg-zinc-800 rounded-xl text-[#191919] dark:text-white font-bold text-base border-2 border-transparent focus:border-blue-500 focus:outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-hig-caption2 font-black text-gray-400 uppercase tracking-widest mb-2">
                Bitiş Tarihi
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="w-full px-4 py-3 bg-gray-100 dark:bg-zinc-800 rounded-xl text-[#191919] dark:text-white font-bold text-base border-2 border-transparent focus:border-blue-500 focus:outline-none transition-all"
              />
            </div>
          </div>

          <button
            onClick={() => {
              handleDatePreset('custom');
              onGenerateReport();
            }}
            className="w-full mt-6 py-4 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-blue-500/30"
          >
            <Check size={18} />
            Uygula
          </button>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);
