import React from 'react';

interface SkeletonProps {
    className?: string;
    variant?: 'text' | 'circular' | 'rectangular' | 'card' | 'chart' | 'stats';
    width?: string | number;
    height?: string | number;
    animated?: boolean;
}

/**
 * HIG-style Skeleton Loading component with shimmer animation
 */
export const Skeleton: React.FC<SkeletonProps> = ({
    className = '',
    variant = 'rectangular',
    width,
    height,
    animated = true,
}) => {
    const baseClasses = `
    relative overflow-hidden
    bg-[#E5E5EA] dark:bg-[#3A3A3C]
    ${animated ? 'after:absolute after:inset-0 after:-translate-x-full after:animate-[shimmer_1.5s_infinite] after:bg-gradient-to-r after:from-transparent after:via-white/20 after:to-transparent' : ''}
  `;

    const variantClasses: Record<typeof variant, string> = {
        text: 'rounded-md h-4',
        circular: 'rounded-full',
        rectangular: 'rounded-xl',
        card: 'rounded-2xl',
        chart: 'rounded-2xl',
        stats: 'rounded-xl',
    };

    const style: React.CSSProperties = {};
    if (width) style.width = typeof width === 'number' ? `${width}px` : width;
    if (height) style.height = typeof height === 'number' ? `${height}px` : height;

    return (
        <div
            className={`${baseClasses} ${variantClasses[variant]} ${className}`}
            style={style}
            aria-hidden="true"
        />
    );
};

/**
 * Skeleton for a stat card (2x2 grid item)
 */
export const SkeletonStatCard: React.FC = () => (
    <div className="p-4 rounded-2xl bg-white/80 dark:bg-zinc-800/80 backdrop-blur-xl border border-black/5 dark:border-white/10">
        <div className="flex justify-between items-start mb-3">
            <Skeleton variant="circular" width={40} height={40} />
            <Skeleton variant="text" width={48} height={20} />
        </div>
        <Skeleton variant="text" width="60%" height={12} className="mb-2" />
        <Skeleton variant="text" width="80%" height={24} />
    </div>
);

/**
 * Skeleton for a chart section
 */
export const SkeletonChart: React.FC<{ height?: number }> = ({ height = 200 }) => (
    <div className="p-5 rounded-2xl bg-white/80 dark:bg-zinc-800/80 backdrop-blur-xl border border-black/5 dark:border-white/10">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
            <div>
                <Skeleton variant="text" width={120} height={14} className="mb-2" />
                <Skeleton variant="text" width={80} height={12} />
            </div>
            <Skeleton variant="rectangular" width={60} height={28} className="rounded-full" />
        </div>

        {/* Chart area */}
        <Skeleton variant="chart" width="100%" height={height} />

        {/* Legend */}
        <div className="flex justify-center gap-4 mt-4">
            <div className="flex items-center gap-2">
                <Skeleton variant="circular" width={8} height={8} />
                <Skeleton variant="text" width={48} height={12} />
            </div>
            <div className="flex items-center gap-2">
                <Skeleton variant="circular" width={8} height={8} />
                <Skeleton variant="text" width={48} height={12} />
            </div>
        </div>
    </div>
);

/**
 * Skeleton for a category card
 */
export const SkeletonCategoryCard: React.FC = () => (
    <div className="p-4 rounded-2xl bg-white/80 dark:bg-zinc-800/80 backdrop-blur-xl border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-3 mb-3">
            <Skeleton variant="circular" width={44} height={44} />
            <div className="flex-1">
                <Skeleton variant="text" width="70%" height={16} className="mb-2" />
                <Skeleton variant="text" width="40%" height={12} />
            </div>
            <div className="text-right">
                <Skeleton variant="text" width={80} height={18} className="mb-2" />
                <Skeleton variant="text" width={48} height={12} />
            </div>
        </div>
        {/* Progress bar */}
        <Skeleton variant="rectangular" width="100%" height={8} className="rounded-full" />
    </div>
);

/**
 * Skeleton for a transaction row
 */
export const SkeletonTransactionRow: React.FC = () => (
    <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E]">
        <div className="flex items-center gap-3">
            <Skeleton variant="circular" width={36} height={36} />
            <div>
                <Skeleton variant="text" width={120} height={14} className="mb-1" />
                <Skeleton variant="text" width={80} height={11} />
            </div>
        </div>
        <Skeleton variant="text" width={72} height={16} />
    </div>
);

/**
 * Skeleton for a collapsible section
 */
export const SkeletonSection: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
    <div className="rounded-2xl bg-white/80 dark:bg-zinc-800/80 backdrop-blur-xl border border-black/5 dark:border-white/10 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/5">
            <div className="flex items-center gap-3">
                <Skeleton variant="circular" width={32} height={32} />
                <div>
                    <Skeleton variant="text" width={100} height={14} className="mb-1" />
                    <Skeleton variant="text" width={60} height={11} />
                </div>
            </div>
            <Skeleton variant="circular" width={24} height={24} />
        </div>
        {/* Content */}
        <div className="p-4">
            {children || (
                <div className="space-y-3">
                    <SkeletonTransactionRow />
                    <SkeletonTransactionRow />
                    <SkeletonTransactionRow />
                </div>
            )}
        </div>
    </div>
);

/**
 * Full skeleton report layout
 */
export const SkeletonReport: React.FC = () => (
    <div className="w-full max-w-[480px] mt-4 px-4 mx-auto space-y-4">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
            <SkeletonStatCard />
            <SkeletonStatCard />
            <SkeletonStatCard />
            <SkeletonStatCard />
        </div>

        {/* Chart */}
        <SkeletonChart height={180} />

        {/* Pie Chart */}
        <div className="p-5 rounded-2xl bg-white/80 dark:bg-zinc-800/80 backdrop-blur-xl border border-black/5 dark:border-white/10">
            <Skeleton variant="text" width={120} height={14} className="mb-4" />
            <div className="flex justify-center">
                <Skeleton variant="circular" width={180} height={180} />
            </div>
            <div className="mt-4 space-y-2">
                {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Skeleton variant="circular" width={12} height={12} />
                            <Skeleton variant="text" width={80} height={12} />
                        </div>
                        <Skeleton variant="text" width={60} height={12} />
                    </div>
                ))}
            </div>
        </div>

        {/* Category Cards */}
        <div className="space-y-4">
            <SkeletonCategoryCard />
            <SkeletonCategoryCard />
            <SkeletonCategoryCard />
        </div>
    </div>
);

/**
 * Skeleton pulse animation (alternative to shimmer)
 */
export const SkeletonPulse: React.FC<{ className?: string }> = ({ className = '' }) => (
    <div
        className={`
      bg-[#E5E5EA] dark:bg-[#3A3A3C]
      animate-pulse
      ${className}
    `}
        aria-hidden="true"
    />
);

export default Skeleton;
