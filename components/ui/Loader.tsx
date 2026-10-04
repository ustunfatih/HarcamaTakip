import React from 'react';
import './loader.css';

interface LoaderProps {
  className?: string;
  size?: number;
}

const Loader: React.FC<LoaderProps> = ({ className = '', size = 48 }) => {
  return (
    <div
      className={`ht2-loader ${className}`}
      style={{
        '--loader-size': `${size}px`,
        padding: `${size * 0.14}px ${size * 0.08}px`,
      } as React.CSSProperties}
      aria-label='Yükleniyor'
      role='status'
    >
      <span aria-hidden='true' />
      <span aria-hidden='true' />
      <span aria-hidden='true' />
    </div>
  );
};

export default Loader;
