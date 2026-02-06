import React from 'react';

interface LoaderProps {
  className?: string;
  size?: number;
}

const Loader: React.FC<LoaderProps> = ({ className = '', size = 48 }) => {
  const baseSize = 200;
  const scale = Math.max(0.18, size / baseSize);

  return (
    <div
      className={`relative ${className}`}
      style={{ width: baseSize * scale, height: baseSize * scale, margin: 'auto' }}
      aria-label="Yükleniyor"
      role="status"
    >
      <style>
        {`
          @keyframes goo-rotate-move {
            55% { transform: rotate(0deg); }
            80% { transform: rotate(360deg); }
            100% { transform: rotate(360deg); }
          }

          @keyframes goo-dot-3-move {
            20% { transform: scale(1); }
            45% { transform: translateY(-18px) scale(0.45); }
            60% { transform: translateY(-90px) scale(0.45); }
            80% { transform: translateY(-90px) scale(0.45); }
            100% { transform: translateY(0px) scale(1); }
          }

          @keyframes goo-dot-2-move {
            20% { transform: scale(1); }
            45% { transform: translate(-16px, 12px) scale(0.45); }
            60% { transform: translate(-80px, 60px) scale(0.45); }
            80% { transform: translate(-80px, 60px) scale(0.45); }
            100% { transform: translateY(0px) scale(1); }
          }

          @keyframes goo-dot-1-move {
            20% { transform: scale(1); }
            45% { transform: translate(16px, 12px) scale(0.45); }
            60% { transform: translate(80px, 60px) scale(0.45); }
            80% { transform: translate(80px, 60px) scale(0.45); }
            100% { transform: translateY(0px) scale(1); }
          }

          @keyframes goo-index {
            0%, 100% { z-index: 3; }
            33.3% { z-index: 2; }
            66.6% { z-index: 1; }
          }

          .goo-loader-container {
            position: absolute;
            inset: 0;
            margin: auto;
            filter: url("#goo-loader-filter");
            animation: goo-rotate-move 2s ease-in-out infinite;
          }

          .goo-loader-dot {
            position: relative;
            width: ${70 * scale}px;
            height: ${70 * scale}px;
            border-radius: 50%;
            margin: auto;
            top: 0;
            bottom: 0;
            left: 0;
            right: 0;
          }

          .goo-loader-dot-3 {
            background-color: #ff1717;
            animation: goo-dot-3-move 2s ease infinite, goo-index 6s ease infinite;
          }

          .goo-loader-dot-2 {
            background-color: #0051ff;
            animation: goo-dot-2-move 2s ease infinite, goo-index 6s -4s ease infinite;
          }

          .goo-loader-dot-1 {
            background-color: #ffc400;
            animation: goo-dot-1-move 2s ease infinite, goo-index 6s -2s ease infinite;
          }

          @media (prefers-reduced-motion: reduce) {
            .goo-loader-container,
            .goo-loader-dot-1,
            .goo-loader-dot-2,
            .goo-loader-dot-3 {
              animation: none !important;
            }
          }

          @media (prefers-color-scheme: dark) {
            .goo-loader-dot-3 { background-color: #ff5555; }
            .goo-loader-dot-2 { background-color: #5f8eff; }
            .goo-loader-dot-1 { background-color: #ffd449; }
          }

          .goo-loader-svg {
            position: absolute;
            width: 0;
            height: 0;
          }
        `}
      </style>
      <div className="goo-loader-container">
        <div className="goo-loader-dot goo-loader-dot-1" />
        <div className="goo-loader-dot goo-loader-dot-2" />
        <div className="goo-loader-dot goo-loader-dot-3" />
      </div>
      <svg className="goo-loader-svg" aria-hidden="true" focusable="false">
        <defs>
          <filter id="goo-loader-filter">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8"
              result="goo"
            />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>
    </div>
  );
};

export default Loader;
