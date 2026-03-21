import React from 'react';

interface ShimmerProps {
  className?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'full';
  style?: React.CSSProperties;
}

const roundedMap: Record<NonNullable<ShimmerProps['rounded']>, string> = {
  sm: 'rounded-md',
  md: 'rounded-xl',
  lg: 'rounded-2xl',
  full: 'rounded-full',
};

export const Shimmer: React.FC<ShimmerProps> = ({ className = '', rounded = 'md', style }) => {
  return <div className={`reacticx-shimmer ${roundedMap[rounded]} ${className}`} style={style} aria-hidden="true" />;
};

export default Shimmer;
