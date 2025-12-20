import React, { useState, useRef, useEffect } from 'react';
import { getCurrencySymbol } from '../utils';

type FormatType = 'integer' | 'currency' | 'percentage' | 'decimal';

const formatNumber = (value: number, format: FormatType) => {
  const absValue = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  switch (format) {
    case 'currency': {
      const formatted = new Intl.NumberFormat('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(absValue);
      return { formatted: sign + formatted, symbol: getCurrencySymbol() };
    }
    case 'percentage': {
      return { formatted: sign + absValue.toFixed(1).replace('.', ','), symbol: '' };
    }
    case 'decimal': {
      return { formatted: sign + absValue.toFixed(2).replace('.', ','), symbol: '' };
    }
    default: {
      const formatted = new Intl.NumberFormat('tr-TR').format(Math.round(absValue));
      return { formatted: sign + formatted, symbol: '' };
    }
  }
};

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
  value, duration = 800, format = 'integer', prefix = '', suffix = '', className = '', delay = 0, smallDecimals = true
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const elementRef = useRef<HTMLSpanElement>(null);

  // Observe visibility
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !hasAnimated && value !== 0) {
          setTimeout(() => {
            setIsVisible(true);
            setHasAnimated(true);
          }, delay);
        }
      });
    }, { threshold: 0.1 });

    if (elementRef.current) observer.observe(elementRef.current);
    return () => observer.disconnect();
  }, [value, delay, hasAnimated]);

  // Re-animate when value changes significantly
  useEffect(() => {
    if (hasAnimated) {
      setIsVisible(true);
    }
  }, [value, hasAnimated]);

  const { formatted, symbol } = formatNumber(value, format);

  // Split into integer and decimal parts for styling
  const parts = formatted.split(',');
  const integerPart = parts[0] || '0';
  const decimalPart = parts[1] ? `,${parts[1]}` : '';

  // CSS custom properties for animation
  const animationStyle = {
    '--counter-duration': `${duration}ms`,
    '--counter-delay': `${delay}ms`,
  } as React.CSSProperties;

  return (
    <span
      ref={elementRef}
      className={`${className} tabular-nums inline-flex items-baseline gap-0.5`}
      style={animationStyle}
    >
      {prefix && <span className="mr-0.5 opacity-70 font-bold shrink-0">{prefix}</span>}
      {symbol && <span className="mr-0.5 opacity-70 font-bold shrink-0">{symbol}</span>}

      {/* Animated container */}
      <span
        className={`shrink-0 transition-all ease-out ${isVisible
          ? 'opacity-100 transform translate-y-0 blur-0'
          : 'opacity-0 transform translate-y-4 blur-sm'
          }`}
        style={{
          transitionDuration: `${duration}ms`,
          transitionDelay: `${delay}ms`,
        }}
      >
        {integerPart}
      </span>

      {decimalPart && (
        <span
          className={`transition-all ease-out ${smallDecimals ? 'text-[0.55em] leading-none opacity-60 font-black' : ''
            } ${isVisible
              ? 'opacity-60 transform translate-y-0'
              : 'opacity-0 transform translate-y-2'
            }`}
          style={{
            transitionDuration: `${duration}ms`,
            transitionDelay: `${delay + 100}ms`,
          }}
        >
          {decimalPart}
        </span>
      )}

      {suffix && <span className="ml-0.5 opacity-70 font-bold shrink-0">{suffix}</span>}
    </span>
  );
};

export default AnimatedCounter;
