import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface FlagOption {
  value: string;
  label: string;
  color: string;
  icon: string;
}

interface DateOption {
  id: string;
  label: string;
}

interface FilterBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  flags: FlagOption[];
  selectedFlag: string;
  onFlagChange: (flag: string) => void;
  dateOptions: DateOption[];
  selectedDatePreset: string;
  onDatePreset: (preset: string) => void;
}

export const FilterBottomSheet: React.FC<FilterBottomSheetProps> = ({
  isOpen,
  onClose,
  flags,
  selectedFlag,
  onFlagChange,
  dateOptions,
  selectedDatePreset,
  onDatePreset,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Sheet */}
          <motion.div
            className="fixed bottom-0 left-0 right-0 z-[70] bg-white dark:bg-zinc-900 rounded-t-[32px] pb-safe"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            drag="y"
            dragConstraints={{ top: 0 }}
            dragElastic={0.1}
            onDragEnd={(_, info) => {
              if (info.velocity.y > 400 || info.offset.y > 120) onClose();
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Filtre seçenekleri"
          >
            {/* Handle */}
            <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto mt-3 mb-4" aria-hidden="true" />

            {/* Header */}
            <div className="flex items-center justify-between px-6 mb-5">
              <h2 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">
                Filtrele
              </h2>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 transition-all active:scale-90"
                aria-label="Filtreyi kapat"
              >
                <X size={16} />
              </button>
            </div>

            {/* Date Presets */}
            <div className="px-6 mb-6">
              <p className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest mb-3">
                Dönem
              </p>
              <div className="grid grid-cols-3 gap-2">
                {dateOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if ('vibrate' in navigator) navigator.vibrate(10);
                      onDatePreset(opt.id);
                      onClose();
                    }}
                    aria-pressed={selectedDatePreset === opt.id}
                    className={`py-2.5 px-3 rounded-xl text-[12px] font-black uppercase tracking-tight transition-all
                      ${selectedDatePreset === opt.id
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                        : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Flag Selector */}
            <div className="px-6 mb-8">
              <p className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest mb-3">
                Kullanıcı
              </p>
              <div className="flex gap-4 justify-start flex-wrap">
                {flags.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => {
                      if ('vibrate' in navigator) navigator.vibrate(10);
                      onFlagChange(f.value);
                      onClose();
                    }}
                    aria-pressed={selectedFlag === f.value}
                    className="flex flex-col items-center gap-1.5 outline-none"
                  >
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl transition-all duration-300
                      ${selectedFlag === f.value
                        ? 'bg-blue-600 shadow-xl shadow-blue-500/40 scale-110 border-2 border-white dark:border-black'
                        : 'bg-gray-100 dark:bg-zinc-800 opacity-50 grayscale'
                      }`}
                    >
                      {f.icon}
                    </div>
                    <span className={`text-hig-caption2 font-black uppercase tracking-widest ${selectedFlag === f.value ? 'text-blue-600' : 'text-gray-400'}`}>
                      {f.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
