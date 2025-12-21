import React, { forwardRef } from 'react';

/**
 * GlassEffect Component
 *
 * A reusable container component that implements iOS 26 Liquid Glass
 * visual effects for web applications.
 *
 * @see iOS_26_Master_Design_Guide.md - Appendix C: Web Implementation
 */

export type GlassVariant = 'regular' | 'clear' | 'prominent';
export type GlassTint = 'none' | 'blue' | 'green' | 'red' | 'orange' | 'purple';

export interface GlassEffectProps extends React.HTMLAttributes<HTMLElement> {
  /** The glass variant to use */
  variant?: GlassVariant;
  /** Optional semantic tint color */
  tint?: GlassTint;
  /** Enable interactive hover/active states */
  interactive?: boolean;
  /** The HTML element to render as */
  as?: keyof JSX.IntrinsicElements;
  /** Additional CSS classes */
  className?: string;
  /** Child content */
  children: React.ReactNode;
}

/**
 * Maps variant to CSS class name
 */
const variantClasses: Record<GlassVariant, string> = {
  regular: 'glass',
  clear: 'glass-clear',
  prominent: 'glass-prominent',
};

/**
 * Maps tint to CSS class name
 */
const tintClasses: Record<GlassTint, string> = {
  none: '',
  blue: 'glass-tint-blue',
  green: 'glass-tint-green',
  red: 'glass-tint-red',
  orange: 'glass-tint-orange',
  purple: 'glass-tint-purple',
};

/**
 * GlassEffect - A container with iOS 26 Liquid Glass styling
 *
 * @example
 * ```tsx
 * // Basic usage
 * <GlassEffect>
 *   <p>Content with glass background</p>
 * </GlassEffect>
 *
 * // With tint for semantic meaning
 * <GlassEffect tint="green" variant="prominent">
 *   <p>Success message</p>
 * </GlassEffect>
 *
 * // Interactive element
 * <GlassEffect interactive onClick={handleClick}>
 *   <p>Clickable glass card</p>
 * </GlassEffect>
 * ```
 */
export const GlassEffect = forwardRef<HTMLElement, GlassEffectProps>(
  (
    {
      variant = 'regular',
      tint = 'none',
      interactive = false,
      as: Component = 'div',
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const classes = [
      variantClasses[variant],
      tintClasses[tint],
      interactive ? 'glass-interactive' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return React.createElement(
      Component,
      {
        ref,
        className: classes,
        ...props,
      },
      children
    );
  }
);

GlassEffect.displayName = 'GlassEffect';

/**
 * GlassCard - A pre-styled card variant of GlassEffect
 *
 * @example
 * ```tsx
 * <GlassCard
 *   title="Account Balance"
 *   subtitle="Updated just now"
 * >
 *   <p>$12,450.00</p>
 * </GlassCard>
 * ```
 */
export interface GlassCardProps extends Omit<GlassEffectProps, 'as'> {
  /** Card title */
  title?: string;
  /** Card subtitle */
  subtitle?: string;
  /** Footer content (typically buttons) */
  footer?: React.ReactNode;
  /** Heading level for accessibility (h2-h6) */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  (
    {
      title,
      subtitle,
      footer,
      headingLevel = 3,
      children,
      className = '',
      ...props
    },
    ref
  ) => {
    const HeadingTag = `h${headingLevel}` as keyof JSX.IntrinsicElements;

    return (
      <GlassEffect
        ref={ref}
        className={`glass-card ${className}`}
        {...props}
      >
        {(title || subtitle) && (
          <div className="glass-card-header">
            {title && (
              React.createElement(
                HeadingTag,
                { className: 'glass-card-title' },
                title
              )
            )}
            {subtitle && <p className="glass-card-subtitle">{subtitle}</p>}
          </div>
        )}
        {children && <div className="glass-card-content">{children}</div>}
        {footer && <div className="glass-card-footer">{footer}</div>}
      </GlassEffect>
    );
  }
);

GlassCard.displayName = 'GlassCard';

export default GlassEffect;
