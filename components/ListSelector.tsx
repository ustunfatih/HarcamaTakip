import React, { useState } from 'react';
import { ChevronRight, Check } from 'lucide-react';
import { getAdaptiveMutedTextClasses, getAdaptiveSurfaceClasses } from '../utils/ui/adaptiveSurface';

interface ListSelectorProps {
    label: string;
    value: string;
    displayValue: string;
    options: { id: string; label: string; sublabel?: React.ReactNode }[];
    onChange: (id: string) => void;
    icon?: React.ReactNode;
    disabled?: boolean;
}

export const ListSelector: React.FC<ListSelectorProps> = ({ label, value, displayValue, options, onChange, icon, disabled = false }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="space-y-2">
            <div className="px-1 flex items-center gap-2 text-gray-400 font-black text-hig-caption2 uppercase tracking-widest">
                {icon} <span>{label}</span>
            </div>

            <button
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className={`w-full flex items-center justify-between p-4 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 rounded-2xl group transition-all ${
                    disabled ? 'opacity-60 cursor-not-allowed' : 'active:scale-[0.98]'
                }`}
            >
                <div className="flex flex-col items-start">
                    <span className="text-[17px] font-black text-[#191919] dark:text-white tracking-tight leading-tight">{displayValue}</span>
                </div>
                <ChevronRight size={18} className={`text-gray-300 transition-transform ${isOpen ? 'rotate-90 text-blue-500' : ''}`} />
            </button>

            {isOpen && (
                <div className="pt-2 space-y-2 animate-spring-in">
                    {options.map((opt) => (
                        <button
                            key={opt.id}
                            onClick={() => { onChange(opt.id); setIsOpen(false); }}
                            className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all
                ${value === opt.id ? `${getAdaptiveSurfaceClasses('blue', 'soft')} shadow-lg shadow-blue-500/15` : 'bg-black/5 dark:bg-white/5 text-gray-400 hover:opacity-100 border border-transparent'}
              `}
                        >
                            <div className="flex flex-col items-start">
                                <span className={`text-sm font-black uppercase tracking-tight ${value === opt.id ? '' : 'text-[#191919] dark:text-white'}`}>{opt.label}</span>
                                {opt.sublabel && <span className={`text-hig-caption2 font-bold ${value === opt.id ? getAdaptiveMutedTextClasses('blue', 'soft') : 'text-gray-400'}`}>{opt.sublabel}</span>}
                            </div>
                            {value === opt.id && <Check size={18} />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
export default ListSelector;
