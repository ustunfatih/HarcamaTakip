import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, HelpCircle } from 'lucide-react';

interface MissingPayeeCardProps {
  count: number;
  onOpen: () => void;
}

export const MissingPayeeCard: React.FC<MissingPayeeCardProps> = ({ count, onOpen }) => {
  if (count === 0) return null;

  return (
    <motion.button
      type="button"
      onClick={onOpen}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '12px 14px',
        borderRadius: 16,
        background: 'color-mix(in srgb, var(--ledger-warn, #B7842A) 12%, transparent)',
        textAlign: 'left',
      }}
    >
      <HelpCircle size={18} color="var(--ledger-warn, #B7842A)" />
      <span
        style={{
          flex: 1,
          fontFamily: 'var(--font-body)',
          fontSize: 13,
          fontWeight: 700,
          color: 'var(--ledger-ink-1)',
        }}
      >
        {count} işlemin satıcı bilgisi eksik
      </span>
      <ChevronRight size={16} color="var(--ledger-ink-3)" />
    </motion.button>
  );
};

export default MissingPayeeCard;
