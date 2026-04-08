import React, { useState, useRef, useEffect, useCallback } from 'react';
import { getCurrencySymbol } from '../utils';

const currencyDecimalFormatter = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
const integerFormatter = new Intl.NumberFormat('tr-TR');

const usePrefersReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setPrefersReducedMotion(media.matches);

    updatePreference();
    media.addEventListener('change', updatePreference);

    return () => media.removeEventListener('change', updatePreference);
  }, []);

  return prefersReducedMotion;
};

type FormatType = 'integer' | 'currency' | 'percentage' | 'decimal';

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  format?: FormatType;
  prefix?: string;
  suffix?: string;
  className?: string;
  delay?: number;
  smallDecimals?: boolean;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  duration = 900,
  format = 'integer',
  prefix = '',
  suffix = '',
  className = '',
  delay = 0,
  smallDecimals = true
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const elementRef = useRef<HTMLSpanElement>(null);
  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const startValueRef = useRef<number>(0);
  const targetValueRef = useRef<number>(value);
  const latestDisplayRef = useRef<number>(0);
  const prefersReducedMotion = usePrefersReducedMotion();

  // Smooth easing function - easeOutExpo for fast start, slow end
  const easeOutExpo = (t: number): number => {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  };

  const animate = useCallback((timestamp: number) => {
    if (startTimeRef.current === 0) {
      startTimeRef.current = timestamp;
    }

    const elapsed = timestamp - startTimeRef.current;
    const targetDuration = prefersReducedMotion ? Math.min(duration * 0.6, 450) : duration;
    const progress = Math.min(elapsed / targetDuration, 1);
    const easedProgress = easeOutExpo(progress);

    const currentValue = startValueRef.current +
      (targetValueRef.current - startValueRef.current) * easedProgress;

    setDisplayValue(currentValue);
    latestDisplayRef.current = currentValue;

    if (progress < 1) {
      animationRef.current = requestAnimationFrame(animate);
    } else {
      // Ensure we end exactly on the target value
      setDisplayValue(targetValueRef.current);
      animationRef.current = null;
    }
  }, [duration, prefersReducedMotion]);

  const startAnimation = useCallback((from: number, to: number) => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
    }

    // For reduced motion or zero-duration cases, jump to the target immediately
    const targetDuration = prefersReducedMotion ? Math.min(duration * 0.6, 450) : duration;
    if (targetDuration <= 0) {
      setDisplayValue(to);
      latestDisplayRef.current = to;
      return;
    }

    startTimeRef.current = 0;
    startValueRef.current = from;
    targetValueRef.current = to;

    animationRef.current = requestAnimationFrame(animate);
  }, [animate, duration, prefersReducedMotion]);

  // Observe visibility to avoid offscreen work, with a fallback for iOS WKWebView
  useEffect(() => {
    const node = elementRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      { threshold: 0.15 }
    );

    observer.observe(node);

    // iOS WKWebView can throttle observers; start after a short fallback delay.
    // Use requestIdleCallback where available so all 15+ counter fallbacks are
    // scheduled cooperatively during idle time instead of firing as a burst.
    let fallback: number;
    if (typeof requestIdleCallback !== 'undefined') {
      fallback = requestIdleCallback(() => setIsVisible(true), { timeout: 900 + delay });
    } else {
      fallback = window.setTimeout(() => setIsVisible(true), 900 + delay);
    }

    return () => {
      observer.disconnect();
      if (typeof cancelIdleCallback !== 'undefined') {
        cancelIdleCallback(fallback);
      } else {
        window.clearTimeout(fallback);
      }
    };
  }, [delay]);

  // Initial animation when visible
  useEffect(() => {
    if (!isVisible || hasStarted) return;
    setHasStarted(true);

    if (prefersReducedMotion || value === 0) {
      setDisplayValue(value);
      latestDisplayRef.current = value;
      return;
    }

    const startFrom = latestDisplayRef.current || 0;
    const timer = window.setTimeout(() => startAnimation(startFrom, value), delay);

    return () => window.clearTimeout(timer);
  }, [delay, hasStarted, isVisible, prefersReducedMotion, startAnimation, value]);

  // Animate when value changes after initial animation
  useEffect(() => {
    if (!hasStarted) return;
    if (prefersReducedMotion) {
      setDisplayValue(value);
      latestDisplayRef.current = value;
      return;
    }

    startAnimation(latestDisplayRef.current, value);
  }, [hasStarted, prefersReducedMotion, startAnimation, value]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  // Format the display value
  const formatValue = (val: number) => {
    const absValue = Math.abs(val);
    const sign = val < 0 ? '-' : '';

    switch (format) {
      case 'currency': {
        const formatted = currencyDecimalFormatter.format(absValue);
        const parts = formatted.split(',');
        return {
          integerPart: sign + parts[0],
          decimalPart: parts[1] ? `,${parts[1]}` : '',
          symbol: getCurrencySymbol()
        };
      }
      case 'percentage': {
        const formatted = absValue.toFixed(1);
        const parts = formatted.split('.');
        return {
          integerPart: sign + parts[0],
          decimalPart: parts[1] ? `,${parts[1]}` : '',
          symbol: ''
        };
      }
      case 'decimal': {
        const formatted = absValue.toFixed(2);
        const parts = formatted.split('.');
        return {
          integerPart: sign + parts[0],
          decimalPart: parts[1] ? `,${parts[1]}` : '',
          symbol: ''
        };
      }
      default: {
        const formatted = integerFormatter.format(Math.round(absValue));
        return {
          integerPart: sign + formatted,
          decimalPart: '',
          symbol: ''
        };
      }
    }
  };

  const { integerPart, decimalPart, symbol } = formatValue(displayValue);
  const counterClassName = [
    className,
    format === 'currency' ? 'font-financial' : '',
    'tabular-nums',
    'inline-flex',
    'items-baseline',
  ].filter(Boolean).join(' ');

  return (
    <span
      ref={elementRef}
      className={counterClassName}
    >
      {prefix && <span className="mr-0.5 opacity-70 font-bold shrink-0">{prefix}</span>}
      {symbol && <span className="mr-0.5 opacity-70 font-bold shrink-0">{symbol}</span>}
      <span className="shrink-0">{integerPart}</span>
      {decimalPart && (
        <span className={smallDecimals ? 'text-[0.55em] leading-none opacity-60 font-black' : ''}>
          {decimalPart}
        </span>
      )}
      {suffix && <span className="ml-0.5 opacity-70 font-bold shrink-0">{suffix}</span>}
    </span>
  );
};

export default AnimatedCounter;
