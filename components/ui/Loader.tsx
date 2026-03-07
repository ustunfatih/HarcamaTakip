import React from 'react';

interface LoaderProps {
  className?: string;
  size?: number;
}

const Loader: React.FC<LoaderProps> = ({ className = '', size = 48 }) => {
  const outerBorder = Math.max(2, size * 0.06);
  const innerSize = size * 0.52;
  const innerBorder = Math.max(2, size * 0.05);
  const spread = size * 0.22;
  const shadowBlur = size * 0.2;
  const styleVars = {
    '--loader-size': `${size}px`,
    '--loader-inner-size': `${innerSize}px`,
    '--loader-border': `${outerBorder}px`,
    '--loader-inner-border': `${innerBorder}px`,
    '--loader-spread': `${spread}px`,
    '--loader-shadow-blur': `${shadowBlur}px`,
  } as React.CSSProperties;

  return (
    <div
      className={`loader-shell relative inline-flex items-center justify-center ${className}`}
      style={styleVars}
      aria-label="Yükleniyor"
      role="status"
    >
      <style>
        {`
          @keyframes loader-rotate {
            to { transform: rotate(360deg); }
          }

          .loader-shell {
            width: var(--loader-size);
            height: var(--loader-size);
            margin: auto;
          }

          .loader-spinner {
            position: relative;
            width: var(--loader-size);
            height: var(--loader-size);
            border-radius: 9999px;
            border: var(--loader-border) solid rgba(47, 47, 53, 0.82);
            box-shadow:
              calc(var(--loader-spread) * -1) calc(var(--loader-spread) * -1) var(--loader-shadow-blur) rgba(99, 89, 248, 0.9),
              0 calc(var(--loader-spread) * -1) var(--loader-shadow-blur) rgba(156, 50, 226, 0.85),
              var(--loader-spread) calc(var(--loader-spread) * -1) var(--loader-shadow-blur) rgba(243, 104, 150, 0.9),
              var(--loader-spread) 0 var(--loader-shadow-blur) rgba(255, 11, 11, 0.9),
              var(--loader-spread) var(--loader-spread) var(--loader-shadow-blur) rgba(255, 85, 0, 0.95),
              0 var(--loader-spread) var(--loader-shadow-blur) rgba(255, 149, 0, 0.92),
              calc(var(--loader-spread) * -1) var(--loader-spread) var(--loader-shadow-blur) rgba(255, 183, 0, 0.9);
            animation: loader-rotate 0.8s linear infinite;
          }

          .loader-spinner::after {
            content: "";
            position: absolute;
            inset: 50%;
            width: var(--loader-inner-size);
            height: var(--loader-inner-size);
            transform: translate(-50%, -50%);
            border-radius: 9999px;
            border: var(--loader-inner-border) solid rgba(47, 47, 53, 0.82);
            background:
              radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.55), transparent 45%),
              rgba(255, 255, 255, 0.92);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.5),
              0 0 0 1px rgba(255, 255, 255, 0.35);
          }

          @media (prefers-reduced-motion: reduce) {
            .loader-spinner {
              animation: none !important;
            }
          }

          @media (prefers-color-scheme: dark) {
            .loader-spinner {
              border-color: rgba(218, 218, 224, 0.88);
              box-shadow:
                calc(var(--loader-spread) * -1) calc(var(--loader-spread) * -1) var(--loader-shadow-blur) rgba(132, 124, 255, 0.82),
                0 calc(var(--loader-spread) * -1) var(--loader-shadow-blur) rgba(196, 97, 255, 0.78),
                var(--loader-spread) calc(var(--loader-spread) * -1) var(--loader-shadow-blur) rgba(255, 124, 166, 0.84),
                var(--loader-spread) 0 var(--loader-shadow-blur) rgba(255, 96, 96, 0.82),
                var(--loader-spread) var(--loader-spread) var(--loader-shadow-blur) rgba(255, 134, 82, 0.86),
                0 var(--loader-spread) var(--loader-shadow-blur) rgba(255, 178, 90, 0.82),
                calc(var(--loader-spread) * -1) var(--loader-spread) var(--loader-shadow-blur) rgba(255, 212, 92, 0.8);
            }

            .loader-spinner::after {
              border-color: rgba(218, 218, 224, 0.88);
              background:
                radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.2), transparent 45%),
                rgba(12, 12, 14, 0.96);
              box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.08),
                0 0 0 1px rgba(255, 255, 255, 0.06);
            }
          }
        `}
      </style>
      <div className="loader-spinner" aria-hidden="true" />
    </div>
  );
};

export default Loader;
