import React, { forwardRef, useCallback } from 'react';
import { GlassButton, GlassButtonProps } from './ui/GlassButton';
import { playUISound } from '../utils/uiSound';

/**
 * HapticButton Component
 *
 * A button component that provides haptic feedback on touch devices.
 * Extends GlassButton with haptic vibration support.
 */

type HapticImpact = 'light' | 'medium' | 'heavy';

interface HapticButtonProps extends Omit<GlassButtonProps, 'ref'> {
  /** Intensity of haptic feedback */
  impact?: HapticImpact;
}

/**
 * Maps impact level to vibration duration in milliseconds
 */
const impactDurations: Record<HapticImpact, number> = {
  light: 10,
  medium: 20,
  heavy: 30,
};

/**
 * Triggers haptic feedback if the browser supports vibration
 */
function triggerHaptic(impact: HapticImpact): void {
  if ('vibrate' in navigator) {
    navigator.vibrate(impactDurations[impact]);
  }
}

/**
 * HapticButton - A glass-styled button with haptic feedback
 *
 * @example
 * ```tsx
 * <HapticButton
 *   variant="primary"
 *   impact="medium"
 *   onClick={() => console.log('Clicked!')}
 * >
 *   Submit
 * </HapticButton>
 * ```
 */
const HapticButton = forwardRef<HTMLButtonElement, HapticButtonProps>(
  ({ impact = 'light', onClick, children, ...props }, ref) => {
    const handleClick = useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        triggerHaptic(impact);
        playUISound('press', { cooldownMs: 60 });
        onClick?.(e);
      },
      [impact, onClick]
    );

    return (
      <GlassButton
        ref={ref}
        onClick={handleClick}
        {...props}
      >
        {children}
      </GlassButton>
    );
  }
);

HapticButton.displayName = 'HapticButton';

export default HapticButton;

// Also export as named export for consistency
export { HapticButton };
export type { HapticButtonProps, HapticImpact };
