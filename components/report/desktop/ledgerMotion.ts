import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { Easing, Transition, Variants } from 'framer-motion';

// Motion scale from docs/design-system/06-motion.md, mirrored in index.css's
// --duration-*/--ease-* custom properties for CSS consumers. Framer Motion
// needs actual numbers/easing functions rather than CSS custom properties,
// so these are the same values kept in sync by hand (there is no generator).
export const DURATION = {
  micro: 0.12,
  standard: 0.2,
  sheet: 0.26,
  page: 0.28,
} as const;

export const EASE = {
  smooth: [0.16, 1, 0.3, 1] as Easing,
  bounce: [0.34, 1.56, 0.64, 1] as Easing,
  sheet: [0.32, 0.72, 0, 1] as Easing,
} as const;

// Shared choreography tokens for the desktop ledger: every entrance uses the
// same spring and rise distance so the page settles as one coordinated wave.
export const LEDGER_SPRING: Transition = { type: 'spring', stiffness: 260, damping: 24 };

export const ledgerStagger = (staggerChildren = 0.08, delayChildren = 0): Variants => ({
    hidden: {},
    show: { transition: { staggerChildren, delayChildren } },
});

// Exit used by view containers inside AnimatePresence: a quick upward fade so
// the outgoing view clears before the incoming one staggers in.
export const ledgerViewExit = { opacity: 0, y: -8, transition: { duration: 0.15, ease: 'easeIn' as const } };

export const ledgerItem: Variants = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: LEDGER_SPRING },
};

// An item that also orchestrates its own children (card frame lands first,
// then title → value → hint follow inside it).
export const ledgerItemStagger = (staggerChildren = 0.07, delayChildren = 0.04): Variants => ({
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { ...LEDGER_SPRING, staggerChildren, delayChildren } },
});

export const ledgerSubItem: Variants = {
    hidden: { opacity: 0, y: 8 },
    show: { opacity: 1, y: 0, transition: LEDGER_SPRING },
};

// Counts a number up from its previous value (0 on first mount) with an
// ease-out curve. Skips straight to the target when reduced motion is on.
export function useCountUp(target: number, opts?: { duration?: number; delay?: number; enabled?: boolean }) {
    const { duration = 700, delay = 0, enabled = true } = opts ?? {};
    const prefersReduced = useReducedMotion();
    const skip = !enabled || prefersReduced === true;
    const [value, setValue] = useState(skip ? target : 0);
    const fromRef = useRef(skip ? target : 0);

    useEffect(() => {
        if (skip) {
            fromRef.current = target;
            setValue(target);
            return;
        }
        const from = fromRef.current;
        if (from === target) return;
        let raf = 0;
        let start: number | null = null;
        const tick = (now: number) => {
            if (start === null) start = now;
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            const next = from + (target - from) * eased;
            fromRef.current = next;
            setValue(next);
            if (t < 1) raf = requestAnimationFrame(tick);
        };
        const timer = window.setTimeout(() => { raf = requestAnimationFrame(tick); }, delay);
        return () => {
            window.clearTimeout(timer);
            cancelAnimationFrame(raf);
        };
    }, [target, duration, delay, skip]);

    return value;
}
