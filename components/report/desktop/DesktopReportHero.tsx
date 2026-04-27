import type { CSSProperties, ReactNode } from 'react';
import { AnimatedCounter } from '../../AnimatedCounter';
import type { DesktopReportMode } from './types';

interface DesktopReportHeroProps {
    mode?: DesktopReportMode;
    totalSpent: number;
    dateLabel: string;
    flagLabel?: string;
    flagIcon?: ReactNode;
    insightSlot?: ReactNode;
    backgroundStyle?: CSSProperties;
}

export const DesktopReportHero = ({
    mode = 'ledger',
    totalSpent,
    dateLabel,
    flagLabel,
    flagIcon,
    insightSlot,
    backgroundStyle,
}: DesktopReportHeroProps) => (
    <>
        <div
            className="absolute inset-0"
            style={backgroundStyle ?? (mode === 'vault'
                ? { background: 'linear-gradient(140deg, #121216 0%, #21212a 55%, #2c2c36 100%)' }
                : { background: 'var(--theme-hero-gradient, linear-gradient(145deg,#0f766e 0%,#1d4ed8 100%))' })}
        />
        <div
            className="absolute inset-0 opacity-20"
            style={{
                backgroundImage: 'radial-gradient(circle at 20% 80%, rgba(255,255,255,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.1) 0%, transparent 50%)',
            }}
        />
        <div className="relative z-10 px-6 pt-7 pb-6 flex flex-col items-center text-center md:px-8 xl:min-h-[17rem] xl:items-start xl:justify-end xl:text-left">
            {flagLabel ? (
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 backdrop-blur-sm">
                    <span className="text-white/90 text-hig-caption2 font-black uppercase tracking-widest">
                        {flagIcon} {flagLabel}
                    </span>
                </div>
            ) : null}

            <span className="text-white/60 text-[10px] font-black uppercase tracking-[0.25em] mb-2">TOPLAM HARCAMA</span>

            <div className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tighter text-white font-display leading-none mb-1">
                <AnimatedCounter value={totalSpent} format="currency" smallDecimals={true} />
            </div>

            <span className="text-white/50 text-hig-caption2 font-semibold mt-2">{dateLabel}</span>

            {insightSlot ? <div className="mt-4 w-full xl:max-w-2xl">{insightSlot}</div> : null}
        </div>
    </>
);
