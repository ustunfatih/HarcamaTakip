import React from 'react';
import { Shimmer } from './ui/Shimmer';

interface SkeletonProps {
    className?: string;
    variant?: 'text' | 'circular' | 'rectangular' | 'card';
    width?: string | number;
    height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', variant = 'rectangular', width, height }) => {
    const variantClasses = {
        text: 'rounded h-3',
        circular: 'rounded-full',
        rectangular: 'rounded-xl',
        card: 'rounded-[24px]',
    };
    const style: React.CSSProperties = {};
    if (width) style.width = typeof width === 'number' ? `${width}px` : width;
    if (height) style.height = typeof height === 'number' ? `${height}px` : height;

    return <Shimmer className={`${variantClasses[variant]} ${className}`} style={style as React.CSSProperties} />;
};

export const SkeletonStatCard = () => (
    <div className="fintech-card p-5 space-y-4">
        <Skeleton variant="circular" width={40} height={40} />
        <div className="space-y-2">
            <Skeleton variant="text" width="40%" />
            <Skeleton variant="text" width="80%" height={24} />
        </div>
    </div>
);

export const SkeletonCategoryCard = () => (
    <div className="fintech-card p-4 flex items-center gap-4">
        <Skeleton variant="circular" width={48} height={48} />
        <div className="flex-1 space-y-2">
            <Skeleton variant="text" width="60%" height={16} />
            <Skeleton variant="text" width="30%" height={10} />
        </div>
        <Skeleton variant="text" width={80} height={20} />
    </div>
);

export const SkeletonReport = () => (
    <div className="w-full max-w-xl px-4 animate-pulse space-y-8 mt-6">
        <div className="flex flex-col items-center py-8 space-y-4">
            <Skeleton variant="text" width={100} height={12} />
            <Skeleton variant="text" width={240} height={64} />
            <div className="flex gap-8">
                <Skeleton variant="circular" width={48} height={48} />
                <Skeleton variant="circular" width={48} height={48} />
                <Skeleton variant="circular" width={48} height={48} />
            </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
            <SkeletonStatCard />
            <SkeletonStatCard />
            <SkeletonStatCard />
            <SkeletonStatCard />
        </div>
        <div className="space-y-4">
            <SkeletonCategoryCard />
            <SkeletonCategoryCard />
            <SkeletonCategoryCard />
        </div>
    </div>
);

/** Skeleton for the 2×2 QuickStats card grid */
export const SkeletonQuickStats = () => (
    <div className="grid grid-cols-2 gap-2" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-[24px] bg-white/60 dark:bg-white/5 p-3 space-y-2 border border-black/5 dark:border-white/5">
                <Skeleton variant="circular" width={32} height={32} />
                <Skeleton variant="text" width="45%" height={9} />
                <Skeleton variant="text" width="70%" height={22} />
            </div>
        ))}
    </div>
);

/** Skeleton for a single pie/donut chart section */
export const SkeletonPieChart = () => (
    <div className="rounded-[24px] bg-white/60 dark:bg-white/5 p-4 border border-black/5 dark:border-white/5" aria-hidden="true">
        <div className="flex flex-col items-center py-4 gap-4">
            <Skeleton variant="circular" width={160} height={160} />
            <div className="w-full space-y-2 mt-2">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3">
                        <Skeleton variant="circular" width={12} height={12} />
                        <Skeleton variant="text" width={`${55 + i * 5}%`} height={11} />
                        <Skeleton variant="text" width={50} height={11} className="ml-auto" />
                    </div>
                ))}
            </div>
        </div>
    </div>
);

/** Skeleton for a horizontal bar/line chart section */
export const SkeletonChart = () => (
    <div className="rounded-[24px] bg-white/60 dark:bg-white/5 p-4 border border-black/5 dark:border-white/5" aria-hidden="true">
        <div className="space-y-3">
            <Skeleton variant="text" width={120} height={12} />
            <Skeleton variant="rectangular" width="100%" height={160} className="rounded-xl" />
        </div>
    </div>
);

/** Skeleton for a list of category cards */
export const SkeletonCategoryList = ({ count = 5 }: { count?: number }) => (
    <div className="space-y-2" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
            <SkeletonCategoryCard key={i} />
        ))}
    </div>
);

export default Skeleton;
