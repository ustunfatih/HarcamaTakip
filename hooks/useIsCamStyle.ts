import { useSyncExternalStore } from 'react';

/**
 * Whether the "Cam" (Liquid Glass) style is active. utils/themes.ts writes the
 * style to `data-style` on <html>, so components deep in the tree (sheets,
 * toggles) can follow it without the style id being threaded through props.
 */
const subscribe = (onChange: () => void) => {
  if (typeof document === 'undefined') return () => {};
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-style'] });
  return () => observer.disconnect();
};

const getSnapshot = () => (
  typeof document !== 'undefined' && document.documentElement.getAttribute('data-style') === 'cam'
);

export const useIsCamStyle = (): boolean => useSyncExternalStore(subscribe, getSnapshot, () => false);
