import { useEffect, useState } from 'react';

/**
 * Keeps an element mounted long enough for a CSS exit transition to finish.
 * `visible` flips one frame after mount so the enter transition runs.
 */
export const usePresence = (isOpen: boolean, exitMs = 200) => {
  const [mounted, setMounted] = useState(isOpen);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    setVisible(false);
    const timer = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(timer);
  }, [isOpen, exitMs]);

  return { mounted: mounted || isOpen, visible: isOpen && visible };
};
