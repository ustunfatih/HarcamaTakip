import React, { useState, useRef, useEffect, useCallback } from 'react';

type FormatType = 'integer' | 'currency' | 'percentage' | 'decimal';

const formatParts = (value: number, format: FormatType) => {
  const absValue = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  switch (format) {
    case 'currency': {
      const formatted = new Intl.NumberFormat('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(absValue);
      const [int, dec] = formatted.split(',');
      return { integerPart: sign + int, decimalPart: dec ? `,${dec}` : '', symbolPart: '₺' };
    }
    case 'percentage': {
      const formatted = absValue.toFixed(1);
      const [int, dec] = formatted.split('.');
      return { integerPart: sign + int, decimalPart: dec ? `,${dec}` : '', symbolPart: '' };
    }
    case 'decimal': {
      const formatted = absValue.toFixed(2);
      const [int, dec] = formatted.split('.');
      return { integerPart: sign + int, decimalPart: dec ? `,${dec}` : '', symbolPart: '' };
    }
    default: {
      const formatted = new Intl.NumberFormat('tr-TR').format(Math.round(absValue));
      return { integerPart: sign + formatted, decimalPart: '', symbolPart: '' };
    }
  }
};

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  format?: FormatType;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  delay?: number;
  smallDecimals?: boolean;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value, duration = 800, format = 'integer', decimals = 2, prefix = '', suffix = '', className = '', delay = 0, smallDecimals = true
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const elementRef = useRef<HTMLSpanElement>(null);
  const animationRef = useRef<number>();
  const startTimeRef = useRef<number>(0);
  const fromValueRef = useRef<number>(0);
  const toValueRef = useRef<number>(0);

  // Smoother easing function - cubic bezier approximation
  const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

  const animate = useCallback((currentTime: number) => {
    if (startTimeRef.current === 0) startTimeRef.current = currentTime;

    const elapsed = currentTime - startTimeRef.current;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = easeOutCubic(progress);

    const current = fromValueRef.current + (toValueRef.current - fromValueRef.current) * easedProgress;
    setDisplayValue(current);

    if (progress < 1) {
      animationRef.current = requestAnimationFrame(animate);
    } else {
      setDisplayValue(toValueRef.current);
    }
  }, [duration]);

  const startAnimation = useCallback((from: number, to: number) => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    startTimeRef.current = 0;
    fromValueRef.current = from;
    toValueRef.current = to;
    animationRef.current = requestAnimationFrame(animate);
  }, [animate]);

  // Initial animation on visibility
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !hasStarted && value !== 0) {
          setHasStarted(true);
          setTimeout(() => startAnimation(0, value), delay);
        }
      });
    }, { threshold: 0.1 });

    if (elementRef.current) observer.observe(elementRef.current);
    return () => {
      observer.disconnect();
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [value, delay, hasStarted, startAnimation]);

  // Animate when value changes after initial animation
  useEffect(() => {
    if (hasStarted && Math.abs(value - displayValue) > 0.5) {
      startAnimation(displayValue, value);
    }
  }, [value, hasStarted, displayValue, startAnimation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const { integerPart, decimalPart, symbolPart } = isNaN(displayValue)
    ? { integerPart: '---', decimalPart: '', symbolPart: '' }
    : formatParts(displayValue, format);

  return (
    <span ref={elementRef} className={`${className} tabular-nums flex items-baseline gap-0.5 inline-flex`}>
      {prefix && <span className="mr-0.5 opacity-70 font-bold shrink-0">{prefix}</span>}
      {symbolPart && <span className="mr-0.5 opacity-70 font-bold shrink-0">{symbolPart}</span>}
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
