import React, { useRef, useEffect, useState } from 'react';

interface Option {
    id: string;
    label: string;
}

interface SegmentedControlProps {
    options: Option[];
    selectedId: string;
    onChange: (id: string) => void;
    className?: string;
    ariaLabel?: string;
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({ options, selectedId, onChange, className = "", ariaLabel = "Sekme seçici" }) => {
    const [indicatorStyle, setIndicatorStyle] = useState({});
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const selectedElement = container.querySelector(`[data-id="${selectedId}"]`) as HTMLElement;
        if (selectedElement) {
            setIndicatorStyle({
                width: `${selectedElement.offsetWidth}px`,
                transform: `translateX(${selectedElement.offsetLeft}px)`,
                height: `${selectedElement.offsetHeight}px`,
                top: `${selectedElement.offsetTop}px`,
            });
        }
    }, [selectedId, options]);

    const focusById = (id: string) => {
        const container = containerRef.current;
        if (!container) return;
        const target = container.querySelector(`[data-id="${id}"]`) as HTMLElement | null;
        target?.focus();
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
        if (options.length === 0) return;
        const currentIndex = options.findIndex((opt) => opt.id === selectedId);
        if (currentIndex === -1) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
            event.preventDefault();
            const nextIndex = (currentIndex + 1) % options.length;
            const nextId = options[nextIndex].id;
            onChange(nextId);
            focusById(nextId);
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
            event.preventDefault();
            const prevIndex = (currentIndex - 1 + options.length) % options.length;
            const prevId = options[prevIndex].id;
            onChange(prevId);
            focusById(prevId);
        }
    };

    return (
        <div
            ref={containerRef}
            role="tablist"
            aria-label={ariaLabel}
            className={`relative flex items-center p-1 bg-white/70 dark:bg-zinc-900/50 border border-white/60 dark:border-white/10 rounded-2xl overflow-hidden no-scrollbar ${className}`}
            style={{ WebkitOverflowScrolling: 'touch' }}
        >
            <div
                className="absolute bg-white/90 dark:bg-zinc-800/80 rounded-xl shadow-sm transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]"
                style={indicatorStyle}
            />
            {options.map((opt) => (
                <button
                    key={opt.id}
                    data-id={opt.id}
                    onClick={() => onChange(opt.id)}
                    type="button"
                    role="tab"
                    aria-selected={selectedId === opt.id}
                    tabIndex={selectedId === opt.id ? 0 : -1}
                    onKeyDown={handleKeyDown}
                    className={`relative z-10 flex-1 flex items-center justify-center px-4 py-2.5 text-[11px] font-black uppercase transition-colors duration-200 whitespace-nowrap font-display
            ${selectedId === opt.id ? 'text-[#2F6BFF]' : 'text-gray-400'}
          `}
                >
                    {opt.label}
                </button>
            ))}
        </div>
    );
};
export default SegmentedControl;
