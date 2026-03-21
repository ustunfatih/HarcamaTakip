import React from 'react';
import { motion } from 'framer-motion';

interface AnimatedHeaderScrollViewProps {
  header: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
  isScrolled: boolean;
}

export const AnimatedHeaderScrollView: React.FC<AnimatedHeaderScrollViewProps> = ({
  header,
  children,
  className = '',
  headerClassName = '',
  isScrolled,
}) => {
  return (
    <div className={`relative min-h-screen ${className}`}>
      <motion.header
        className={`fixed left-0 right-0 top-0 z-50 ${headerClassName}`}
        animate={{
          backdropFilter: isScrolled ? 'blur(24px)' : 'blur(0px)',
          backgroundColor: isScrolled ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0)',
        }}
        transition={{ duration: 0.25 }}
      >
        {header}
      </motion.header>
      {children}
    </div>
  );
};

export default AnimatedHeaderScrollView;
