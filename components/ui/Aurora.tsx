import React from 'react';
import { useReducedMotion } from '../../hooks/useAccessibility';

interface AuroraProps {
  className?: string;
}

/**
 * CSS-only aurora background — no Framer Motion dependency.
 * Runs entirely on the compositor thread, freeing the JS main thread.
 * Replaces previous framer-motion rotate+opacity approach with equivalent @keyframes.
 */
export const Aurora: React.FC<AuroraProps> = ({ className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div
        className={`pointer-events-none absolute inset-0 opacity-70 ${className}`}
        style={{ background: 'var(--neo-glow)' }}
      />
    );
  }

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* Rotating radial gradient — pure CSS, compositor-only */}
      <div
        className="absolute -inset-[20%]"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(var(--theme-accent-rgb, 47, 107, 255), 0.22), transparent 45%), ' +
            'radial-gradient(circle at 80% 10%, rgba(32, 217, 255, 0.18), transparent 40%), ' +
            'radial-gradient(circle at 80% 85%, rgba(255, 90, 182, 0.16), transparent 44%)',
          animation: 'aurora-rotate 34s linear infinite',
        }}
      />
      {/* Pulse overlay — uses blur filter on element itself, not backdropFilter which
           forces expensive recomposition of underlying layers on every scroll frame */}
      <div
        className="absolute inset-0"
        style={{
          background: 'inherit',
          filter: 'blur(28px)',
          animation: 'aurora-pulse 6s ease-in-out infinite',
          willChange: 'opacity',
        }}
      />
    </div>
  );
};

export default Aurora;
