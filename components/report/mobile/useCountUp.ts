import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../../hooks/useAccessibility';

const DURATION = 550;

/**
 * Eases a numeric value up to `target` whenever it changes — the animated
 * numerals from the redesign prototype. Falls back to the raw value when the
 * user prefers reduced motion or when the component is disabled.
 */
export const useCountUp = (target: number, enabled = true): number => {
  const prefersReducedMotion = useReducedMotion();
  const animate = enabled && !prefersReducedMotion;
  const [value, setValue] = useState(() => (animate ? target * 0.4 : target));
  const frameRef = useRef<number | null>(null);
  const valueRef = useRef(value);

  valueRef.current = value;

  useEffect(() => {
    if (!animate) {
      setValue(target);
      return;
    }

    const from = valueRef.current;
    const start = performance.now();

    const step = (now: number) => {
      const k = Math.min(1, (now - start) / DURATION);
      const eased = 1 - Math.pow(1 - k, 3);
      setValue(from + (target - from) * eased);
      if (k < 1) {
        frameRef.current = requestAnimationFrame(step);
      }
    };

    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
    // valueRef is intentionally read once per target change so a new target
    // continues from wherever the previous animation landed.
  }, [animate, target]);

  return value;
};
