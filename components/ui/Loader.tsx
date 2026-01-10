import React from 'react';

interface LoaderProps {
  className?: string;
  size?: number;
}

const Loader: React.FC<LoaderProps> = ({ className = '', size = 48 }) => {
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size, margin: 'auto' }}>
      <style>
        {`
          @keyframes jump7456 {
            15% {
              border-bottom-right-radius: 3px;
            }
            25% {
              transform: translateY(9px) rotate(22.5deg);
            }
            50% {
              transform: translateY(18px) scale(1, 0.9) rotate(45deg);
              border-bottom-right-radius: 40px;
            }
            75% {
              transform: translateY(9px) rotate(67.5deg);
            }
            100% {
              transform: translateY(0) rotate(90deg);
            }
          }

          @keyframes shadow324 {
            0%, 100% {
              transform: scale(1, 1);
            }
            50% {
              transform: scale(1.2, 1);
            }
          }

          .loader-square::before {
            content: '';
            width: ${size}px;
            height: 5px;
            background: rgba(59, 130, 246, 0.3);
            position: absolute;
            top: 60px;
            left: 0;
            border-radius: 50%;
            animation: shadow324 0.5s linear infinite;
          }

          .loader-square::after {
            content: '';
            width: 100%;
            height: 100%;
            background: rgb(59, 130, 246);
            position: absolute;
            top: 0;
            left: 0;
            border-radius: 4px;
            animation: jump7456 0.5s linear infinite;
          }

          @media (prefers-color-scheme: dark) {
            .loader-square::before {
              background: rgba(96, 165, 250, 0.3);
            }
            .loader-square::after {
              background: rgb(96, 165, 250);
            }
          }
        `}
      </style>
      <div className="loader-square w-full h-full" />
    </div>
  );
};

export default Loader;
