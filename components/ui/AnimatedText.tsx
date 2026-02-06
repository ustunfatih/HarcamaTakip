import React from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useAccessibility';

interface AnimatedTextProps {
  text: string;
  className?: string;
  mode?: 'word' | 'char';
}

export const AnimatedText: React.FC<AnimatedTextProps> = ({ text, className = '', mode = 'word' }) => {
  const prefersReducedMotion = useReducedMotion();
  const parts = mode === 'char' ? Array.from(text) : text.split(' ');

  if (prefersReducedMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={`inline-flex flex-wrap gap-x-1 ${className}`} aria-label={text}>
      {parts.map((part, index) => (
        <motion.span
          key={`${part}-${index}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.04, duration: 0.3, ease: 'easeOut' }}
          aria-hidden="true"
        >
          {part}
          {mode === 'char' ? '' : '\u00A0'}
        </motion.span>
      ))}
    </span>
  );
};

export default AnimatedText;
