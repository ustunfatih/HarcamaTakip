import type { ReactNode } from 'react';
import { motion, type MotionStyle, type Variants } from 'framer-motion';
import type { DesktopReportMode } from './types';

interface DesktopReportShellProps {
    mode?: DesktopReportMode;
    leftRail?: ReactNode;
    hero?: ReactNode;
    toolbar?: ReactNode;
    content: ReactNode;
    rightRail?: ReactNode;
    className?: string;
    isLiteMode?: boolean;
    heroMotionStyle?: MotionStyle;
}

const HERO_VARIANTS: Variants = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0 },
};

export const DesktopReportShell = ({
    mode = 'ledger',
    leftRail,
    hero,
    toolbar,
    content,
    rightRail,
    className,
    isLiteMode = false,
    heroMotionStyle,
}: DesktopReportShellProps) => (
    <div className={['dashboard-shell', `report-desktop-shell report-desktop-shell--${mode}`, className].filter(Boolean).join(' ')}>
        {leftRail ? <aside className="dashboard-rail">{leftRail}</aside> : null}

        <section className="dashboard-main section-stack">
            {hero ? (
                <motion.div
                    className="relative overflow-hidden rounded-3xl mb-6"
                    variants={HERO_VARIANTS}
                    initial="hidden"
                    animate="show"
                    transition={isLiteMode ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 24 }}
                    style={heroMotionStyle}
                >
                    {hero}
                </motion.div>
            ) : null}

            {toolbar}
            {content}
        </section>

        {rightRail ? (
            <aside className="hidden 2xl:block w-[20rem] shrink-0">
                <div className="dashboard-panel-stack">{rightRail}</div>
            </aside>
        ) : null}
    </div>
);

export default DesktopReportShell;
