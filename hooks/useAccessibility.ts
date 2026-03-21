import { useState, useEffect, useCallback } from 'react';

/**
 * Accessibility Hooks
 *
 * A collection of React hooks for respecting user accessibility preferences.
 * These hooks enable your application to adapt to system-level accessibility
 * settings for motion, transparency, contrast, and color scheme.
 *
 * @see iOS_26_Master_Design_Guide.md - Foundations: Accessibility
 */

/**
 * useReducedMotion
 *
 * Returns true if the user prefers reduced motion.
 * Use this to disable or simplify animations.
 *
 * @example
 * ```tsx
 * function AnimatedComponent() {
 *   const prefersReducedMotion = useReducedMotion();
 *
 *   return (
 *     <div
 *       className={prefersReducedMotion ? '' : 'animate-bounce'}
 *     >
 *       Content
 *     </div>
 *   );
 * }
 * ```
 */
export function useReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    // Check if we're in a browser environment
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    // Modern browsers
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    // Legacy browsers
    else if (mediaQuery.addListener) {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, []);

  return prefersReducedMotion;
}

/**
 * useReducedTransparency
 *
 * Returns true if the user prefers reduced transparency.
 * Use this to provide solid backgrounds instead of glass effects.
 *
 * @example
 * ```tsx
 * function GlassCard() {
 *   const prefersReducedTransparency = useReducedTransparency();
 *
 *   return (
 *     <div
 *       className={prefersReducedTransparency ? 'bg-white' : 'glass'}
 *     >
 *       Content
 *     </div>
 *   );
 * }
 * ```
 */
export function useReducedTransparency(): boolean {
  const [prefersReducedTransparency, setPrefersReducedTransparency] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(prefers-reduced-transparency: reduce)');

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedTransparency(event.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, []);

  return prefersReducedTransparency;
}

/**
 * useHighContrast
 *
 * Returns true if the user prefers high contrast.
 * Use this to provide higher contrast colors and thicker borders.
 *
 * @example
 * ```tsx
 * function Button() {
 *   const prefersHighContrast = useHighContrast();
 *
 *   return (
 *     <button
 *       className={prefersHighContrast ? 'border-2 border-black' : 'border border-gray-300'}
 *     >
 *       Click me
 *     </button>
 *   );
 * }
 * ```
 */
export function useHighContrast(): boolean {
  const [prefersHighContrast, setPrefersHighContrast] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-contrast: more)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(prefers-contrast: more)');

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersHighContrast(event.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, []);

  return prefersHighContrast;
}

/**
 * useColorScheme
 *
 * Returns the user's preferred color scheme ('light' or 'dark').
 *
 * @example
 * ```tsx
 * function ThemedComponent() {
 *   const colorScheme = useColorScheme();
 *
 *   return (
 *     <div className={colorScheme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}>
 *       Content
 *     </div>
 *   );
 * }
 * ```
 */
export function useColorScheme(): 'light' | 'dark' {
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (event: MediaQueryListEvent) => {
      setColorScheme(event.matches ? 'dark' : 'light');
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, []);

  return colorScheme;
}

/**
 * useFocusVisible
 *
 * Returns whether focus should be visible (keyboard navigation vs mouse click).
 * Helps implement :focus-visible behavior for older browsers.
 *
 * @example
 * ```tsx
 * function FocusableElement() {
 *   const { isFocused, isFocusVisible, focusProps } = useFocusVisible();
 *
 *   return (
 *     <button
 *       {...focusProps}
 *       className={isFocusVisible ? 'ring-2 ring-blue-500' : ''}
 *     >
 *       Click or Tab to me
 *     </button>
 *   );
 * }
 * ```
 */
export function useFocusVisible() {
  const [isFocused, setIsFocused] = useState(false);
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const [hadKeyboardEvent, setHadKeyboardEvent] = useState(false);

  useEffect(() => {
    const handleKeyDown = () => setHadKeyboardEvent(true);
    const handleMouseDown = () => setHadKeyboardEvent(false);

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('mousedown', handleMouseDown, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('mousedown', handleMouseDown, true);
    };
  }, []);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    setIsFocusVisible(hadKeyboardEvent);
  }, [hadKeyboardEvent]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    setIsFocusVisible(false);
  }, []);

  const focusProps = {
    onFocus: handleFocus,
    onBlur: handleBlur,
  };

  return { isFocused, isFocusVisible, focusProps };
}

/**
 * useAnnounce
 *
 * Returns a function to announce messages to screen readers using ARIA live regions.
 *
 * @example
 * ```tsx
 * function Form() {
 *   const announce = useAnnounce();
 *
 *   const handleSubmit = async () => {
 *     await saveData();
 *     announce('Data saved successfully');
 *   };
 *
 *   return <button onClick={handleSubmit}>Save</button>;
 * }
 * ```
 */
export function useAnnounce() {
  const [message, setMessage] = useState('');

  const announce = useCallback((text: string, priority: 'polite' | 'assertive' = 'polite') => {
    // Clear the message first to ensure the same message can be announced again
    setMessage('');
    // Use setTimeout to ensure the DOM updates
    setTimeout(() => setMessage(text), 100);
  }, []);

  // Create the live region element
  useEffect(() => {
    const existingRegion = document.getElementById('aria-live-region');
    if (existingRegion) return;

    const liveRegion = document.createElement('div');
    liveRegion.id = 'aria-live-region';
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.className = 'sr-only';
    document.body.appendChild(liveRegion);

    return () => {
      const region = document.getElementById('aria-live-region');
      if (region) {
        document.body.removeChild(region);
      }
    };
  }, []);

  // Update the live region content
  useEffect(() => {
    const liveRegion = document.getElementById('aria-live-region');
    if (liveRegion && message) {
      liveRegion.textContent = message;
    }
  }, [message]);

  return announce;
}

/**
 * useAccessibilityPreferences
 *
 * A combined hook that returns all accessibility preferences at once.
 *
 * @example
 * ```tsx
 * function App() {
 *   const { reducedMotion, reducedTransparency, highContrast, colorScheme } = useAccessibilityPreferences();
 *
 *   return (
 *     <div className={colorScheme === 'dark' ? 'dark' : ''}>
 *       <GlassCard
 *         disableGlass={reducedTransparency}
 *         disableAnimation={reducedMotion}
 *         highContrast={highContrast}
 *       />
 *     </div>
 *   );
 * }
 * ```
 */
export function useAccessibilityPreferences() {
  const reducedMotion = useReducedMotion();
  const reducedTransparency = useReducedTransparency();
  const highContrast = useHighContrast();
  const colorScheme = useColorScheme();

  return {
    reducedMotion,
    reducedTransparency,
    highContrast,
    colorScheme,
  };
}

export default {
  useReducedMotion,
  useReducedTransparency,
  useHighContrast,
  useColorScheme,
  useFocusVisible,
  useAnnounce,
  useAccessibilityPreferences,
};
