/**
 * UI Components Index
 *
 * Central export for all UI components implementing the iOS 26
 * Liquid Glass design system for web applications.
 *
 * @see iOS_26_Master_Design_Guide.md
 */

// Glass Effect Components
export { GlassEffect, GlassCard } from './GlassEffect';
export type { GlassEffectProps, GlassCardProps, GlassVariant, GlassTint } from './GlassEffect';

// Button Components
export { GlassButton, GlassButtonGroup } from './GlassButton';
export type { GlassButtonProps, GlassButtonGroupProps, ButtonVariant, ButtonSize } from './GlassButton';

// Typography Components
export {
  Text,
  Heading,
  Paragraph,
  Label,
  Currency,
  Percentage,
} from './Typography';
export type {
  TextProps,
  HeadingProps,
  ParagraphProps,
  LabelProps,
  CurrencyProps,
  PercentageProps,
  TextStyle,
  TextColor,
  TextAlign,
} from './Typography';

// Icon Components
export { AccessibleIcon, IconWithText, StatusIcon } from './AccessibleIcon';
export type {
  AccessibleIconProps,
  IconWithTextProps,
  StatusIconProps,
} from './AccessibleIcon';

// Loader Component
export { default as Loader } from './Loader';
export { SoundPreferenceToggle } from './SoundPreferenceToggle';

// Performance helpers
export { LazyRender } from './LazyRender';
