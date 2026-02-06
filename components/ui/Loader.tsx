import React from 'react';

interface LoaderProps {
  className?: string;
  size?: number;
}

const Loader: React.FC<LoaderProps> = ({ className = '', size = 48 }) => {
  const tailWidth = Math.max(14, Math.round(size * 0.52));
  const bodyHeight = Math.max(8, Math.round(size * 0.22));
  const eyeSize = Math.max(3, Math.round(size * 0.08));
  const finSize = Math.max(6, Math.round(size * 0.2));

  return (
    <div
      className={`relative ${className}`}
      style={{ width: size * 1.2, height: size, margin: 'auto' }}
      aria-label="Yükleniyor"
      role="status"
    >
      <style>
        {`
          @keyframes catfish-wave {
            0%, 100% { transform: translateX(0) scaleX(1); }
            50% { transform: translateX(2px) scaleX(0.93); }
          }

          @keyframes catfish-tail {
            0%, 100% { transform: rotate(-9deg) translateY(0); }
            50% { transform: rotate(12deg) translateY(-1px); }
          }

          @keyframes catfish-float {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-3px); }
          }

          @keyframes catfish-bubble {
            0% { transform: translateY(0) scale(0.6); opacity: 0.15; }
            45% { opacity: 0.45; }
            100% { transform: translateY(-18px) scale(1); opacity: 0; }
          }

          .catfish-loader {
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            animation: catfish-float 1.8s ease-in-out infinite;
          }

          .catfish-body {
            position: relative;
            width: ${size}px;
            height: ${bodyHeight}px;
            border-radius: 999px;
            background: linear-gradient(90deg, #00d0ce, #12b1ff);
            animation: catfish-wave 1.2s ease-in-out infinite;
            box-shadow: 0 6px 18px rgba(18, 177, 255, 0.26);
          }

          .catfish-tail {
            position: absolute;
            right: -${Math.round(tailWidth * 0.45)}px;
            top: -${Math.round(finSize * 0.2)}px;
            width: ${tailWidth}px;
            height: ${Math.round(bodyHeight + finSize * 0.35)}px;
            clip-path: polygon(0 50%, 100% 0, 100% 100%);
            border-radius: 2px;
            background: linear-gradient(180deg, #28e6d9, #0ea5ff);
            transform-origin: left center;
            animation: catfish-tail 0.9s ease-in-out infinite;
          }

          .catfish-eye {
            position: absolute;
            left: ${Math.round(size * 0.16)}px;
            top: ${Math.round(bodyHeight * 0.3)}px;
            width: ${eyeSize}px;
            height: ${eyeSize}px;
            border-radius: 999px;
            background: rgba(10, 20, 38, 0.82);
          }

          .catfish-whisker {
            position: absolute;
            left: -${Math.round(size * 0.12)}px;
            top: 50%;
            width: ${Math.round(size * 0.19)}px;
            height: 1.5px;
            border-radius: 999px;
            background: rgba(22, 149, 205, 0.55);
            transform-origin: right center;
          }

          .catfish-whisker.top {
            transform: translateY(-4px) rotate(-14deg);
          }

          .catfish-whisker.bottom {
            transform: translateY(4px) rotate(14deg);
          }

          .catfish-bubbles {
            position: absolute;
            left: ${Math.round(size * 0.24)}px;
            top: 0;
            display: flex;
            gap: 4px;
          }

          .catfish-bubble {
            width: ${Math.max(3, Math.round(size * 0.07))}px;
            height: ${Math.max(3, Math.round(size * 0.07))}px;
            border-radius: 999px;
            background: rgba(30, 159, 220, 0.35);
            animation: catfish-bubble 1.6s ease-out infinite;
          }

          .catfish-bubble:nth-child(2) {
            animation-delay: 0.35s;
          }

          .catfish-bubble:nth-child(3) {
            animation-delay: 0.7s;
          }

          @media (prefers-color-scheme: dark) {
            .catfish-body {
              box-shadow: 0 6px 18px rgba(34, 211, 238, 0.34);
            }
            .catfish-eye {
              background: rgba(4, 10, 18, 0.9);
            }
          }
        `}
      </style>
      <div className="catfish-loader">
        <div className="catfish-body">
          <div className="catfish-tail" />
          <div className="catfish-eye" />
          <div className="catfish-whisker top" />
          <div className="catfish-whisker bottom" />
          <div className="catfish-bubbles">
            <span className="catfish-bubble" />
            <span className="catfish-bubble" />
            <span className="catfish-bubble" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Loader;
