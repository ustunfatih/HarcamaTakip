import React, { forwardRef } from 'react';

/**
 * AccessibleIcon Component
 *
 * A wrapper component that ensures icons are properly accessible.
 * Handles both decorative icons (hidden from screen readers) and
 * meaningful icons (with proper labels).
 *
 * @see iOS_26_Master_Design_Guide.md - Accessibility: VoiceOver Support
 */

export interface AccessibleIconProps {
  /** The icon component or element */
  children: React.ReactNode;
  /**
   * Accessible label for the icon.
   * If provided, the icon is treated as meaningful and announced to screen readers.
   * If not provided, the icon is treated as decorative and hidden from screen readers.
   */
  label?: string;
  /** Icon size in pixels */
  size?: number;
  /** Icon color (uses currentColor if not specified) */
  color?: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * AccessibleIcon - Ensures icons are properly accessible
 *
 * @example
 * ```tsx
 * // Decorative icon (hidden from screen readers)
 * <AccessibleIcon>
 *   <SearchIcon />
 * </AccessibleIcon>
 *
 * // Meaningful icon (announced to screen readers)
 * <AccessibleIcon label="Search">
 *   <SearchIcon />
 * </AccessibleIcon>
 *
 * // With custom size and color
 * <AccessibleIcon label="Settings" size={24} color="#007AFF">
 *   <SettingsIcon />
 * </AccessibleIcon>
 * ```
 */
export const AccessibleIcon = forwardRef<HTMLSpanElement, AccessibleIconProps>(
  ({ children, label, size = 20, color, className = '' }, ref) => {
    const style: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: size,
      height: size,
      color: color || 'currentColor',
      flexShrink: 0,
    };

    // Clone the icon element to apply size props if it's a React element
    const icon = React.isValidElement(children)
      ? React.cloneElement(children as React.ReactElement<any>, {
          width: size,
          height: size,
          'aria-hidden': 'true',
        })
      : children;

    if (label) {
      // Meaningful icon - visible to screen readers with label
      return (
        <span
          ref={ref}
          role="img"
          aria-label={label}
          className={className}
          style={style}
        >
          {icon}
        </span>
      );
    }

    // Decorative icon - hidden from screen readers
    return (
      <span
        ref={ref}
        aria-hidden="true"
        className={className}
        style={style}
      >
        {icon}
      </span>
    );
  }
);

AccessibleIcon.displayName = 'AccessibleIcon';

/**
 * IconWithText - Icon paired with text for better accessibility
 *
 * @example
 * ```tsx
 * <IconWithText icon={<CalendarIcon />} text="December 21, 2025" />
 * ```
 */
export interface IconWithTextProps {
  /** The icon to display */
  icon: React.ReactNode;
  /** The text to display */
  text: string;
  /** Icon position relative to text */
  iconPosition?: 'before' | 'after';
  /** Gap between icon and text */
  gap?: 'sm' | 'md' | 'lg';
  /** Icon size */
  iconSize?: number;
  /** Additional CSS classes */
  className?: string;
}

const gapClasses: Record<string, string> = {
  sm: 'gap-1',
  md: 'gap-2',
  lg: 'gap-3',
};

export const IconWithText: React.FC<IconWithTextProps> = ({
  icon,
  text,
  iconPosition = 'before',
  gap = 'md',
  iconSize = 16,
  className = '',
}) => {
  const classes = [
    'inline-flex',
    'items-center',
    gapClasses[gap],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes}>
      {iconPosition === 'before' && (
        <AccessibleIcon size={iconSize}>{icon}</AccessibleIcon>
      )}
      <span>{text}</span>
      {iconPosition === 'after' && (
        <AccessibleIcon size={iconSize}>{icon}</AccessibleIcon>
      )}
    </span>
  );
};

IconWithText.displayName = 'IconWithText';

/**
 * StatusIcon - Icon with semantic color for status indication
 *
 * @example
 * ```tsx
 * <StatusIcon status="success" label="Completed" />
 * <StatusIcon status="error" label="Failed" />
 * <StatusIcon status="warning" label="Pending review" />
 * ```
 */
export interface StatusIconProps {
  /** The status type */
  status: 'success' | 'error' | 'warning' | 'info' | 'neutral';
  /** Accessible label for the status */
  label: string;
  /** Icon size */
  size?: number;
  /** Additional CSS classes */
  className?: string;
}

const statusColors: Record<string, string> = {
  success: 'text-green-500',
  error: 'text-red-500',
  warning: 'text-orange-500',
  info: 'text-blue-500',
  neutral: 'text-gray-500',
};

const StatusIcons: Record<string, React.FC<{ size: number }>> = {
  success: ({ size }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  ),
  error: ({ size }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
  warning: ({ size }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  info: ({ size }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
  neutral: ({ size }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  ),
};

export const StatusIcon: React.FC<StatusIconProps> = ({
  status,
  label,
  size = 16,
  className = '',
}) => {
  const IconComponent = StatusIcons[status];
  const colorClass = statusColors[status];

  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex ${colorClass} ${className}`}
    >
      <IconComponent size={size} />
    </span>
  );
};

StatusIcon.displayName = 'StatusIcon';

export default AccessibleIcon;
