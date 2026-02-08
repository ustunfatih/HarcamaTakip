import React, { forwardRef } from 'react';

/**
 * Typography Component
 *
 * Semantic typography components following the iOS 26 HIG type scale.
 * These components ensure consistent typography hierarchy and proper
 * accessibility with semantic HTML elements.
 *
 * @see iOS_26_Master_Design_Guide.md - Foundations: Typography
 */

/**
 * HIG Text Style names mapping to CSS classes
 */
export type TextStyle =
  | 'largeTitle'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'headline'
  | 'body'
  | 'callout'
  | 'subheadline'
  | 'footnote'
  | 'caption1'
  | 'caption2';

/**
 * Text color variants
 */
export type TextColor =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'inherit';

/**
 * Text alignment options
 */
export type TextAlign = 'left' | 'center' | 'right';

/**
 * Base typography props
 */
interface BaseTypographyProps {
  /** Text style from HIG scale */
  variant?: TextStyle;
  /** Text color */
  color?: TextColor;
  /** Text alignment */
  align?: TextAlign;
  /** Use monospaced digits (for numbers) */
  monospacedDigits?: boolean;
  /** Use monospaced font (for code) */
  monospace?: boolean;
  /** Truncate with ellipsis */
  truncate?: boolean;
  /** Maximum number of lines (requires truncate) */
  maxLines?: number;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Maps text style to CSS class
 */
const styleClasses: Record<TextStyle, string> = {
  largeTitle: 'text-largeTitle',
  title1: 'text-title1',
  title2: 'text-title2',
  title3: 'text-title3',
  headline: 'text-headline',
  body: 'text-body',
  callout: 'text-callout',
  subheadline: 'text-subheadline',
  footnote: 'text-footnote',
  caption1: 'text-caption1',
  caption2: 'text-caption2',
};

/**
 * Maps color to CSS class
 */
const colorClasses: Record<TextColor, string> = {
  primary: 'text-gray-900 dark:text-gray-100',
  secondary: 'text-gray-700 dark:text-gray-300',
  tertiary: 'text-gray-500 dark:text-gray-400',
  accent: 'text-blue-600 dark:text-blue-400',
  success: 'text-green-600 dark:text-green-400',
  warning: 'text-orange-600 dark:text-orange-400',
  danger: 'text-red-600 dark:text-red-400',
  inherit: '',
};

/**
 * Maps alignment to CSS class
 */
const alignClasses: Record<TextAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

/**
 * Builds the class string from props
 */
function buildClasses(props: BaseTypographyProps): string {
  const {
    variant = 'body',
    color = 'primary',
    align,
    monospacedDigits,
    monospace,
    truncate,
    maxLines,
    className = '',
  } = props;

  const classes = [
    styleClasses[variant],
    colorClasses[color],
    align ? alignClasses[align] : '',
    monospacedDigits ? 'tabular-nums' : '',
    monospace ? 'font-mono' : '',
    truncate && !maxLines ? 'truncate' : '',
    maxLines ? `line-clamp-${maxLines}` : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return classes;
}

/**
 * Text Component - For inline or block text content
 *
 * @example
 * ```tsx
 * <Text variant="body">Regular body text</Text>
 * <Text variant="headline" color="accent">Highlighted text</Text>
 * <Text variant="caption1" color="secondary">Metadata</Text>
 * ```
 */
export interface TextProps
  extends BaseTypographyProps,
    Omit<React.HTMLAttributes<HTMLSpanElement>, 'color'> {
  /** The HTML element to render as */
  as?: 'span' | 'p' | 'div' | 'label';
  children: React.ReactNode;
}

export const Text = forwardRef<HTMLSpanElement, TextProps>(
  ({ as: Component = 'span', children, ...props }, ref) => {
    const { variant, color, align, monospacedDigits, monospace, truncate, maxLines, className, ...htmlProps } = props;
    const classes = buildClasses({ variant, color, align, monospacedDigits, monospace, truncate, maxLines, className });

    return React.createElement(
      Component,
      { ref, className: classes, ...htmlProps },
      children
    );
  }
);

Text.displayName = 'Text';

/**
 * Heading Component - For semantic headings (h1-h6)
 *
 * @example
 * ```tsx
 * <Heading level={1} variant="largeTitle">Page Title</Heading>
 * <Heading level={2} variant="title1">Section Title</Heading>
 * <Heading level={3} variant="headline">Subsection</Heading>
 * ```
 */
export interface HeadingProps
  extends BaseTypographyProps,
    Omit<React.HTMLAttributes<HTMLHeadingElement>, 'color'> {
  /** Heading level (1-6) */
  level: 1 | 2 | 3 | 4 | 5 | 6;
  children: React.ReactNode;
}

export const Heading = forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ level, children, ...props }, ref) => {
    const { variant, color, align, monospacedDigits, monospace, truncate, maxLines, className, ...htmlProps } = props;

    // Default variant based on heading level
    const defaultVariant: TextStyle =
      level === 1
        ? 'largeTitle'
        : level === 2
        ? 'title1'
        : level === 3
        ? 'title2'
        : level === 4
        ? 'title3'
        : level === 5
        ? 'headline'
        : 'headline';

    const classes = buildClasses({
      variant: variant || defaultVariant,
      color,
      align,
      monospacedDigits,
      monospace,
      truncate,
      maxLines,
      className,
    });

    const HeadingTag = `h${level}` as keyof React.JSX.IntrinsicElements;

    return React.createElement(
      HeadingTag,
      { ref, className: classes, ...htmlProps },
      children
    );
  }
);

Heading.displayName = 'Heading';

/**
 * Paragraph Component - For block-level text content
 *
 * @example
 * ```tsx
 * <Paragraph>
 *   This is a paragraph of body text that provides context and information.
 * </Paragraph>
 * ```
 */
export interface ParagraphProps
  extends BaseTypographyProps,
    Omit<React.HTMLAttributes<HTMLParagraphElement>, 'color'> {
  children: React.ReactNode;
}

export const Paragraph = forwardRef<HTMLParagraphElement, ParagraphProps>(
  ({ children, variant = 'body', ...props }, ref) => {
    const { color, align, monospacedDigits, monospace, truncate, maxLines, className, ...htmlProps } = props;
    const classes = buildClasses({ variant, color, align, monospacedDigits, monospace, truncate, maxLines, className });

    return (
      <p ref={ref} className={classes} {...htmlProps}>
        {children}
      </p>
    );
  }
);

Paragraph.displayName = 'Paragraph';

/**
 * Label Component - For form labels with proper accessibility
 *
 * @example
 * ```tsx
 * <Label htmlFor="email">Email Address</Label>
 * <input id="email" type="email" />
 * ```
 */
export interface LabelProps
  extends BaseTypographyProps,
    Omit<React.LabelHTMLAttributes<HTMLLabelElement>, 'color'> {
  /** Required field indicator */
  required?: boolean;
  children: React.ReactNode;
}

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ children, required, variant = 'subheadline', ...props }, ref) => {
    const { color, align, monospacedDigits, monospace, truncate, maxLines, className, ...htmlProps } = props;
    const classes = buildClasses({
      variant,
      color: color || 'secondary',
      align,
      monospacedDigits,
      monospace,
      truncate,
      maxLines,
      className,
    });

    return (
      <label ref={ref} className={classes} {...htmlProps}>
        {children}
        {required && (
          <span className="text-red-500 ml-1" aria-hidden="true">
            *
          </span>
        )}
        {required && <span className="sr-only">(required)</span>}
      </label>
    );
  }
);

Label.displayName = 'Label';

/**
 * Currency Component - For displaying monetary values
 *
 * @example
 * ```tsx
 * <Currency value={12450.50} currency="USD" />
 * <Currency value={-500} currency="USD" showSign />
 * ```
 */
export interface CurrencyProps extends Omit<TextProps, 'children'> {
  /** The numeric value */
  value: number;
  /** Currency code (e.g., 'USD', 'EUR', 'TRY') */
  currency?: string;
  /** Locale for formatting */
  locale?: string;
  /** Show + sign for positive values */
  showSign?: boolean;
  /** Color positive values green, negative red */
  colorBySign?: boolean;
}

export const Currency = forwardRef<HTMLSpanElement, CurrencyProps>(
  (
    {
      value,
      currency = 'TRY',
      locale = 'tr-TR',
      showSign = false,
      colorBySign = false,
      variant = 'headline',
      className,
      ...props
    },
    ref
  ) => {
    const formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      signDisplay: showSign ? 'always' : 'auto',
    });

    const formattedValue = formatter.format(value);

    // Determine color based on sign if colorBySign is true
    let color = props.color;
    if (colorBySign) {
      color = value > 0 ? 'success' : value < 0 ? 'danger' : 'primary';
    }
    const financialClassName = ['font-financial', className].filter(Boolean).join(' ');

    return (
      <Text
        ref={ref}
        variant={variant}
        color={color}
        monospacedDigits
        className={financialClassName}
        {...props}
      >
        {formattedValue}
      </Text>
    );
  }
);

Currency.displayName = 'Currency';

/**
 * Percentage Component - For displaying percentage values
 *
 * @example
 * ```tsx
 * <Percentage value={12.5} />
 * <Percentage value={-5.2} colorBySign />
 * ```
 */
export interface PercentageProps extends Omit<TextProps, 'children'> {
  /** The numeric value (e.g., 12.5 for 12.5%) */
  value: number;
  /** Number of decimal places */
  decimals?: number;
  /** Show + sign for positive values */
  showSign?: boolean;
  /** Color positive values green, negative red */
  colorBySign?: boolean;
}

export const Percentage = forwardRef<HTMLSpanElement, PercentageProps>(
  (
    {
      value,
      decimals = 1,
      showSign = false,
      colorBySign = false,
      variant = 'subheadline',
      className,
      ...props
    },
    ref
  ) => {
    const sign = showSign && value > 0 ? '+' : '';
    const formattedValue = `${sign}${value.toFixed(decimals)}%`;

    // Determine color based on sign if colorBySign is true
    let color = props.color;
    if (colorBySign) {
      color = value > 0 ? 'success' : value < 0 ? 'danger' : 'primary';
    }
    const financialClassName = ['font-financial', className].filter(Boolean).join(' ');

    return (
      <Text
        ref={ref}
        variant={variant}
        color={color}
        monospacedDigits
        className={financialClassName}
        {...props}
      >
        {formattedValue}
      </Text>
    );
  }
);

Percentage.displayName = 'Percentage';

export default Text;
