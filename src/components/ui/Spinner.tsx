import { cn } from './cn';

/** Inline loading indicator; inherits the current text colour. */
export function Spinner({ className, label }: { className?: string; label?: string }) {
    return (
        <svg
            className={cn('animate-spin h-4 w-4 shrink-0', className)}
            viewBox="0 0 24 24"
            fill="none"
            role={label ? 'status' : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
        >
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
    );
}
