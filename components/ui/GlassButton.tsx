import React, { forwardRef } from 'react';

/**
 * GlassButton Component
 *
 * An accessible button component with iOS 26 Liquid Glass styling.
 * Supports primary, secondary, and destructive variants.
 *
 * Features:
 * - Minimum 44x44px touch target (iOS HIG)
 * - Full keyboard accessibility
 * - Screen reader support
 * - Respects reduced motion preferences
 *
 * @see iOS_26_Master_Design_Guide.md - Components & Controls: Buttons
 */

export type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Button style variant */
  variant?: ButtonVariant;
  /** Button size */
  size?: ButtonSize;
  /** Icon to display before the label */
  icon?: React.ReactNode;
  /** Icon to display after the label */
  iconAfter?: React.ReactNode;
  /** If true, renders as icon-only button (circular) */
  iconOnly?: boolean;
  /** Loading state */
  loading?: boolean;
  /** Accessible label for icon-only buttons */
  'aria-label'?: string;
  /** Full width button */
  fullWidth?: boolean;
}

/**
 * Maps variant to CSS class name
 */
const variantClasses: Record<ButtonVariant, string> = {
  primary: 'glass-button glass-button-primary',
  secondary: 'glass-button glass-button-secondary',
  destructive: 'glass-button glass-button-destructive',
  ghost: 'glass-button',
};

/**
 * Maps size to CSS class name
 */
const sizeClasses: Record<ButtonSize, string> = {
  sm: 'glass-button-sm',
  md: '',
  lg: 'glass-button-lg',
};

/**
 * Loading Spinner Component
 */
const LoadingSpinner: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    className={`animate-spin ${className}`}
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <circle
      cx="8"
      cy="8"
      r="6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="32"
      strokeDashoffset="8"
    />
  </svg>
);

/**
 * GlassButton - An accessible button with Liquid Glass styling
 *
 * @example
 * ```tsx
 * // Primary action button
 * <GlassButton variant="primary" onClick={handleSubmit}>
 *   Submit
 * </GlassButton>
 *
 * // Secondary button with icon
 * <GlassButton variant="secondary" icon={<PlusIcon />}>
 *   Add Item
 * </GlassButton>
 *
 * // Icon-only button
 * <GlassButton
 *   variant="secondary"
 *   iconOnly
 *   icon={<SettingsIcon />}
 *   aria-label="Settings"
 * />
 *
 * // Loading state
 * <GlassButton variant="primary" loading>
 *   Saving...
 * </GlassButton>
 * ```
 */
export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      icon,
      iconAfter,
      iconOnly = false,
      loading = false,
      disabled,
      fullWidth = false,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    const classes = [
      variantClasses[variant],
      sizeClasses[size],
      iconOnly ? 'glass-button-icon' : '',
      fullWidth ? 'w-full' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    // Ensure icon-only buttons have aria-label
    if (iconOnly && !props['aria-label'] && process.env.NODE_ENV === 'development') {
      console.warn(
        'GlassButton: Icon-only buttons should have an aria-label for accessibility'
      );
    }

    return (
      <button
        ref={ref}
        type="button"
        disabled={isDisabled}
        className={classes}
        aria-busy={loading}
        {...props}
      >
        {loading ? (
          <>
            <LoadingSpinner />
            {!iconOnly && <span className="sr-only">Loading</span>}
          </>
        ) : (
          <>
            {icon && (
              <span className="button-icon" aria-hidden="true">
                {icon}
              </span>
            )}
            {!iconOnly && children}
            {iconAfter && (
              <span className="button-icon" aria-hidden="true">
                {iconAfter}
              </span>
            )}
          </>
        )}
      </button>
    );
  }
);

GlassButton.displayName = 'GlassButton';

/**
 * GlassButtonGroup - Groups related buttons together
 *
 * @example
 * ```tsx
 * <GlassButtonGroup>
 *   <GlassButton variant="secondary">Cancel</GlassButton>
 *   <GlassButton variant="primary">Save</GlassButton>
 * </GlassButtonGroup>
 * ```
 */
export interface GlassButtonGroupProps {
  /** Button elements */
  children: React.ReactNode;
  /** Alignment of buttons */
  align?: 'start' | 'center' | 'end' | 'between';
  /** Gap between buttons */
  gap?: 'sm' | 'md' | 'lg';
  /** Stack buttons vertically on mobile */
  stackOnMobile?: boolean;
  /** Additional CSS classes */
  className?: string;
}

const alignClasses: Record<string, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
};

const gapClasses: Record<string, string> = {
  sm: 'gap-2',
  md: 'gap-3',
  lg: 'gap-4',
};

export const GlassButtonGroup: React.FC<GlassButtonGroupProps> = ({
  children,
  align = 'end',
  gap = 'md',
  stackOnMobile = false,
  className = '',
}) => {
  const classes = [
    'flex',
    'flex-wrap',
    alignClasses[align],
    gapClasses[gap],
    stackOnMobile ? 'flex-col sm:flex-row' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} role="group">
      {children}
    </div>
  );
};

GlassButtonGroup.displayName = 'GlassButtonGroup';

export default GlassButton;
