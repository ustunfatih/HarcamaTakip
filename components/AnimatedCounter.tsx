import React, { useState, useEffect, useRef } from 'react';

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  format?: 'currency' | 'percentage' | 'decimal' | 'integer';
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  delay?: number;
}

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
  duration = 1500,
  format = 'integer',
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
  delay = 0,
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const elementRef = useRef<HTMLSpanElement>(null);
  const animationRef = useRef<number>();

  const easeOutExpo = (t: number): number => {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  };

  const startAnimation = (fromValue: number, toValue: number) => {
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutExpo(progress);
      const currentValue = fromValue + (toValue - fromValue) * easedProgress;

      setDisplayValue(currentValue);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayValue(toValue);
        setHasAnimated(true);
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated && value > 0) {
            setTimeout(() => {
              startAnimation(0, value);
            }, delay);
          }
        });
      },
      { threshold: 0.1, rootMargin: '50px' }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    // Fallback: if value is set but displayValue is still 0 after delay, show value
    const fallbackTimer = setTimeout(() => {
      if (displayValue === 0 && value > 0 && !hasAnimated) {
        setDisplayValue(value);
        setHasAnimated(true);
      }
    }, 500 + delay);

    return () => {
      observer.disconnect();
      clearTimeout(fallbackTimer);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [value, delay]);

  // Update animation when value changes after initial animation
  useEffect(() => {
    if (hasAnimated && value !== displayValue) {
      const difference = Math.abs(value - displayValue);
      if (difference > 1) {
        startAnimation(displayValue, value);
      } else {
        setDisplayValue(value);
      }
    }
  }, [value, hasAnimated]);

  const getFormattedValue = (): string => {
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
      case 'integer':
      default:
        formatted = Math.round(displayValue).toLocaleString('tr-TR');
    }

    return `${prefix}${formatted}${suffix}`;
  };

  return (
    <span ref={elementRef} className={className}>
      {getFormattedValue()}
    </span>
  );
};

export default AnimatedCounter;
