import React, { useEffect, useRef, useState } from 'react';

interface LazyRenderProps {
  children: React.ReactNode;
  minHeight?: number;
  className?: string;
  rootMargin?: string;
  once?: boolean;
  placeholder?: React.ReactNode;
  fillParent?: boolean;
}

/**
 * Mounts heavy UI blocks only when they are close to the viewport.
 * Helps defer chart rendering and reduce main-thread work on first paint.
 */
export const LazyRender: React.FC<LazyRenderProps> = ({
  children,
  minHeight = 220,
  className = '',
  rootMargin = '180px 0px',
  once = true,
  placeholder,
  fillParent = false,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    if (isVisible && once) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsVisible(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible, once, rootMargin]);

  return (
    <div
      ref={hostRef}
      className={className}
      style={isVisible
        ? (fillParent ? { height: '100%' } : undefined)
        : (fillParent ? { minHeight, height: '100%' } : { minHeight })}
      aria-busy={!isVisible}
    >
      {isVisible
        ? children
        : (placeholder ?? (
          <div
            className="rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse"
            style={{ minHeight }}
          />
        ))}
    </div>
  );
};

export default LazyRender;
