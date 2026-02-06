import React from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useAccessibility';

interface AuroraProps {
  className?: string;
}

export const Aurora: React.FC<AuroraProps> = ({ className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={`pointer-events-none absolute inset-0 opacity-70 ${className}`} style={{ background: 'var(--neo-glow)' }} />;
  }

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <motion.div
        className="absolute -inset-[20%]"
        initial={{ rotate: 0, scale: 1 }}
        animate={{ rotate: 360, scale: [1, 1.05, 1] }}
        transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(47, 107, 255, 0.22), transparent 45%), radial-gradient(circle at 80% 10%, rgba(32, 217, 255, 0.18), transparent 40%), radial-gradient(circle at 80% 85%, rgba(255, 90, 182, 0.16), transparent 44%)',
        }}
      />
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0.5 }}
        animate={{ opacity: [0.45, 0.7, 0.45] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        style={{ backdropFilter: 'blur(28px)' }}
      />
    </div>
  );
};

export default Aurora;
