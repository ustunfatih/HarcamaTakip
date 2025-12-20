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
  smallDecimals?: boolean;
}

const formatParts = (value: number, type: 'currency' | 'integer' | 'decimal' | 'percentage') => {
  const options: Intl.NumberFormatOptions = {
    minimumFractionDigits: type === 'integer' ? 0 : 2,
    maximumFractionDigits: type === 'integer' ? 0 : 2,
  };

  if (type === 'currency') {
    options.style = 'currency';
    options.currency = 'TRY';
  }

  const formatter = new Intl.NumberFormat('tr-TR', options);
  const parts = formatter.formatToParts(value);

  let integerPart = "";
  let decimalPart = "";
  let symbolPart = "";

  parts.forEach(part => {
    if (part.type === 'integer' || part.type === 'group' || part.type === 'literal') {
      if (part.value === "₺") symbolPart = part.value;
      else integerPart += part.value;
    } else if (part.type === 'fraction' || part.type === 'decimal') {
      decimalPart += part.value;
    } else if (part.type === 'currency') {
      symbolPart = part.value;
    }
  });

  return { integerPart, decimalPart, symbolPart };
};

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value, duration = 1200, format = 'integer', decimals = 2, prefix = '', suffix = '', className = '', delay = 0, smallDecimals = true
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const elementRef = useRef<HTMLSpanElement>(null);
  const animationRef = useRef<number>();

  const easeOutExpo = (t: number): number => t === 1 ? 1 : 1 - Math.pow(2, -10 * t);

  const startAnimation = (fromValue: number, toValue: number) => {
    const startTime = performance.now();
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutExpo(progress);
      const currentValue = fromValue + (toValue - fromValue) * easedProgress;
      setDisplayValue(currentValue);
      if (progress < 1) animationRef.current = requestAnimationFrame(animate);
      else { setDisplayValue(toValue); setHasAnimated(true); }
    };
    animationRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !hasAnimated && value !== 0) {
          setTimeout(() => startAnimation(0, value), delay);
        }
      });
    }, { threshold: 0.1 });
    if (elementRef.current) observer.observe(elementRef.current);
    return () => observer.disconnect();
  }, [value, delay]);

  useEffect(() => {
    if (hasAnimated && value !== displayValue) {
      if (Math.abs(value - displayValue) > 0.01) startAnimation(displayValue, value);
      else setDisplayValue(value);
    }
  }, [value, hasAnimated]);

  const { integerPart, decimalPart, symbolPart } = isNaN(displayValue)
    ? { integerPart: '---', decimalPart: '', symbolPart: '' }
    : formatParts(displayValue, format);

  return (
    <span ref={elementRef} className={`${className} tabular-nums flex items-baseline gap-0.5 inline-flex`}>
      {prefix}
      {symbolPart && <span className="mr-0.5 opacity-70 font-bold shrink-0">{symbolPart}</span>}
      <span className="shrink-0">{integerPart}</span>
      {decimalPart && (
        <span className={smallDecimals ? 'text-[0.55em] leading-none opacity-60 font-black' : ''}>
          {decimalPart}
        </span>
      )}
      {suffix}
    </span>
  );
};
export default AnimatedCounter;
