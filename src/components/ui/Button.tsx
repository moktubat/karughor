import React from 'react';
import Link from 'next/link';
import { cn } from './cn';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'danger-soft';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
    primary: 'bg-brand text-white shadow-card hover:bg-brand-strong active:bg-brand-strong',
    secondary: 'bg-surface text-ink border border-line hover:bg-canvas hover:border-line-strong',
    outline: 'bg-surface text-brand border border-brand/40 hover:bg-brand-soft hover:border-brand',
    ghost: 'text-ink-soft hover:bg-canvas hover:text-ink',
    danger: 'bg-red-600 text-white shadow-card hover:bg-red-700',
    'danger-soft': 'text-red-600 hover:bg-red-50',
};

const SIZES: Record<ButtonSize, string> = {
    sm: 'h-9 px-3 text-sm gap-1.5',
    md: 'h-11 px-4 text-sm gap-2',
    lg: 'h-12 px-6 text-base gap-2',
};

export interface ButtonStyleOptions {
    variant?: ButtonVariant;
    size?: ButtonSize;
    fullWidth?: boolean;
    className?: string;
}

/** Button styles, also usable on links so a link never wraps a <button>. */
export function buttonClasses({ variant = 'primary', size = 'md', fullWidth, className }: ButtonStyleOptions = {}) {
    return cn(
        'inline-flex items-center justify-center rounded-control font-semibold whitespace-nowrap select-none',
        'transition-[background-color,border-color,color,box-shadow,opacity] duration-150 ease-out-soft',
        'disabled:opacity-50 disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:pointer-events-none',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className,
    );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, Omit<ButtonStyleOptions, 'className'> {
    loading?: boolean;
    /** Text shown while loading; defaults to the children. */
    loadingText?: React.ReactNode;
    leftIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { variant, size, fullWidth, loading, loadingText, leftIcon, className, children, disabled, type = 'button', ...rest },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={buttonClasses({ variant, size, fullWidth, className })}
            {...rest}
        >
            {loading ? <Spinner /> : leftIcon}
            {loading && loadingText !== undefined ? loadingText : children}
        </button>
    );
});

export interface LinkButtonProps extends Omit<React.ComponentProps<typeof Link>, 'className'>, ButtonStyleOptions {
    leftIcon?: React.ReactNode;
}

/** A link styled as a button. */
export function LinkButton({ variant, size, fullWidth, className, leftIcon, children, ...rest }: LinkButtonProps) {
    return (
        <Link className={buttonClasses({ variant, size, fullWidth, className })} {...rest}>
            {leftIcon}
            {children}
        </Link>
    );
}

type IconTone = 'neutral' | 'brand' | 'danger';
const ICON_TONES: Record<IconTone, string> = {
    neutral: 'text-muted hover:text-ink hover:bg-canvas',
    brand: 'text-muted hover:text-brand hover:bg-brand-soft',
    danger: 'text-muted hover:text-red-600 hover:bg-red-50',
};

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    /** Accessible name, also shown as a tooltip. */
    label: string;
    tone?: IconTone;
    size?: 'sm' | 'md';
    loading?: boolean;
}

/** Square icon-only button with a required accessible label. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
    { label, tone = 'neutral', size = 'md', loading, className, children, disabled, type = 'button', ...rest },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            aria-label={label}
            title={label}
            disabled={disabled || loading}
            className={cn(
                'inline-flex items-center justify-center rounded-control shrink-0',
                'transition-colors duration-150 ease-out-soft disabled:opacity-40 disabled:cursor-not-allowed',
                size === 'sm' ? 'h-8 w-8' : 'h-10 w-10',
                ICON_TONES[tone],
                className,
            )}
            {...rest}
        >
            {loading ? <Spinner /> : children}
        </button>
    );
});
