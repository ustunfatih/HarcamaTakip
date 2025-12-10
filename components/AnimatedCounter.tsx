import React, { useState, useEffect, useRef } from 'react';

/**
 * AnimatedCounter - iOS Design System
 *
 * Animates numbers counting up from 0 to target value.
 * Implements Doherty Threshold principle - creates perceived value
 * and engagement through smooth animations.
 *
 * Features:
 * - Easing function for natural feel
 * - Configurable duration
 * - Format support (currency, percentage, plain)
 * - Triggers on mount or value change
 */

interface AnimatedCounterProps {
  value: number;
  duration?: number; // in milliseconds
  format?: 'currency' | 'percentage' | 'plain' | 'decimal';
  prefix?: string;
  suffix?: string;
  className?: string;
  decimals?: number;
}

// Easing function for smooth animation (ease-out cubic)
const easeOutCubic = (t: number): number => {
  return 1 - Math.pow(1 - t, 3);
};

// Format number as Turkish Lira currency
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  duration = 1000,
  format = 'plain',
  prefix = '',
  suffix = '',
  className = '',
  decimals = 0,
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const elementRef = useRef<HTMLSpanElement>(null);
  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const startValueRef = useRef<number>(0);

  // Intersection Observer to trigger animation when visible
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated) {
            setHasAnimated(true);
            startAnimation();
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [hasAnimated]);

  // Re-animate when value changes significantly
  useEffect(() => {
    if (hasAnimated && Math.abs(value - displayValue) > value * 0.1) {
      startValueRef.current = displayValue;
      startAnimation();
    }
  }, [value]);

  const startAnimation = () => {
    startTimeRef.current = null;

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) {
        startTimeRef.current = timestamp;
      }

      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);

      const currentValue = startValueRef.current + (value - startValueRef.current) * easedProgress;
      setDisplayValue(currentValue);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayValue(value);
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  };

  // Format the display value
  const formattedValue = (): string => {
    let formatted: string;

    switch (format) {
      case 'currency':
        formatted = formatCurrency(displayValue);
        break;
      case 'percentage':
        formatted = `${displayValue.toFixed(decimals)}%`;
        break;
      case 'decimal':
        formatted = displayValue.toFixed(decimals);
        break;
      default:
        formatted = Math.round(displayValue).toLocaleString('tr-TR');
    }

    return `${prefix}${formatted}${suffix}`;
  };

  return (
    <span ref={elementRef} className={className}>
      {formattedValue()}
    </span>
  );
};

/**
 * useCountUp Hook - For more control over animation
 */
export const useCountUp = (
  targetValue: number,
  duration: number = 1000,
  startOnMount: boolean = true
) => {
  const [value, setValue] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const animate = () => {
    setIsAnimating(true);
    const startTime = performance.now();
    const startValue = value;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);

      setValue(startValue + (targetValue - startValue) * easedProgress);

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        setValue(targetValue);
        setIsAnimating(false);
      }
    };

    requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (startOnMount) {
      animate();
    }
  }, [targetValue]);

  return { value, isAnimating, animate };
};
