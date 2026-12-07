import React, { useId } from 'react';
import { cn } from './cn';

/** Shared look for text inputs, selects and textareas. */
export function inputClasses({ invalid, className }: { invalid?: boolean; className?: string } = {}) {
    return cn(
        'w-full rounded-control border bg-surface px-3.5 py-2.5 text-[15px] text-ink placeholder:text-subtle',
        'transition-[border-color,box-shadow] duration-150 ease-out-soft',
        'focus:outline-none focus:ring-4',
        invalid
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
            : 'border-line-strong/80 hover:border-line-strong focus:border-brand focus:ring-brand/15',
        'disabled:bg-canvas disabled:text-muted disabled:cursor-not-allowed',
        className,
    );
}

interface FieldProps {
    label: React.ReactNode;
    /** Pass when the control is given its own id; otherwise one is generated. */
    htmlFor?: string;
    required?: boolean;
    hint?: React.ReactNode;
    error?: React.ReactNode;
    className?: string;
    /** Receives the ids to put on the control. */
    children: (ids: { id: string; describedBy?: string; invalid: boolean }) => React.ReactNode;
}

/** Label + control + hint/error, wired up with ids for assistive tech. */
export function Field({ label, htmlFor, required, hint, error, className, children }: FieldProps) {
    const auto = useId();
    const id = htmlFor ?? auto;
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

    return (
        <div className={cn('flex flex-col gap-1.5', className)}>
            <label htmlFor={id} className="text-sm font-medium text-ink">
                {label}
                {required && <span className="text-brand ml-0.5" aria-hidden>*</span>}
            </label>
            {children({ id, describedBy, invalid: !!error })}
            {error ? (
                <p id={errorId} className="text-sm text-red-600 animate-fade-in">{error}</p>
            ) : hint ? (
                <p id={hintId} className="text-xs text-muted">{hint}</p>
            ) : null}
        </div>
    );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean };
export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, className, ...rest }, ref) {
    return <input ref={ref} aria-invalid={invalid || undefined} className={inputClasses({ invalid, className })} {...rest} />;
});

/** Password field with a show/hide toggle; works with react-hook-form's register(). */
export const PasswordInput = React.forwardRef<HTMLInputElement, Omit<InputProps, 'type'>>(function PasswordInput(
    { invalid, className, ...rest },
    ref,
) {
    const [visible, setVisible] = React.useState(false);
    return (
        <div className="relative">
            <input
                ref={ref}
                type={visible ? 'text' : 'password'}
                aria-invalid={invalid || undefined}
                className={inputClasses({ invalid, className: cn('pr-11', className) })}
                {...rest}
            />
            <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? 'Hide password' : 'Show password'}
                aria-pressed={visible}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-md text-subtle transition-colors hover:text-ink"
            >
                <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                    {visible ? (
                        <path fillRule="evenodd" clipRule="evenodd" d="M3.28 2.22a.75.75 0 0 0-1.06 1.06l14.5 14.5a.75.75 0 1 0 1.06-1.06l-1.75-1.75a10 10 0 0 0 3.3-4.38 1.65 1.65 0 0 0 0-1.18A10 10 0 0 0 10 3c-1.7 0-3.3.43-4.7 1.17L3.28 2.22ZM7.75 6.7l1.1 1.1a2.5 2.5 0 0 1 3.35 3.35l1.1 1.1A4 4 0 0 0 7.75 6.7Zm2.27 9.3a9.97 9.97 0 0 1-9.36-6.41 1.65 1.65 0 0 1 0-1.18 10 10 0 0 1 2.47-3.7l2.4 2.4a4 4 0 0 0 5.08 5.08l1.44 1.44c-.64.24-1.33.37-2.03.37Z" />
                    ) : (
                        <>
                            <path d="M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
                            <path fillRule="evenodd" clipRule="evenodd" d="M.66 10.59a1.65 1.65 0 0 1 0-1.19A10 10 0 0 1 10 3a10 10 0 0 1 9.34 6.41c.15.38.15.8 0 1.19A10 10 0 0 1 10 17a10 10 0 0 1-9.34-6.41ZM14 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
                        </>
                    )}
                </svg>
            </button>
        </div>
    );
});

type TextareaProps =React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean };
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ invalid, className, ...rest }, ref) {
    return <textarea ref={ref} aria-invalid={invalid || undefined} className={inputClasses({ invalid, className: cn('resize-y min-h-24', className) })} {...rest} />;
});

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean };
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select({ invalid, className, children, ...rest }, ref) {
    return (
        <div className="relative">
            <select
                ref={ref}
                aria-invalid={invalid || undefined}
                className={inputClasses({ invalid, className: cn('appearance-none pr-10 cursor-pointer', className) })}
                {...rest}
            >
                {children}
            </select>
            <svg aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
            </svg>
        </div>
    );
});

interface SearchInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
    /** Accessible name when there is no visible label. */
    label: string;
    containerClassName?: string;
}

/** Search box with a leading icon. */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
    { label, className, containerClassName, ...rest },
    ref,
) {
    return (
        <div className={cn('relative', containerClassName)}>
            <svg aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z" clipRule="evenodd" />
            </svg>
            <input ref={ref} type="search" aria-label={label} className={inputClasses({ className: cn('pl-10', className) })} {...rest} />
        </div>
    );
});

/** Accessible on/off switch. */
export function Switch({
    checked, onChange, label, disabled, id,
}: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean; id?: string }) {
    return (
        <button
            id={id}
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={cn(
                'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ease-out-soft',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                checked ? 'bg-brand' : 'bg-line-strong',
            )}
        >
            <span
                className={cn(
                    'inline-block h-5 w-5 rounded-full bg-white shadow-card transition-transform duration-200 ease-out-soft',
                    checked ? 'translate-x-5.5' : 'translate-x-0.5',
                )}
            />
        </button>
    );
}
