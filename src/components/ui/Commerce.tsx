import React from 'react';
import Link from 'next/link';
import { cn } from './cn';

export interface Crumb {
    label: string;
    href?: string;
}

/** Breadcrumb trail; the last item is the current page. */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
    return (
        <nav aria-label="Breadcrumb" className={cn('text-sm', className)}>
            <ol className="flex flex-wrap items-center gap-1.5 text-muted">
                {items.map((item, i) => {
                    const last = i === items.length - 1;
                    return (
                        <li key={`${item.label}-${i}`} className="flex items-center gap-1.5 min-w-0">
                            {item.href && !last ? (
                                <Link href={item.href} className="hover:text-brand transition-colors">{item.label}</Link>
                            ) : (
                                <span aria-current={last ? 'page' : undefined} className={cn('truncate', last && 'font-medium text-ink')}>{item.label}</span>
                            )}
                            {!last && (
                                <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 text-subtle shrink-0">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" />
                                </svg>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}

/** − qty + control. */
export function QuantityStepper({
    value, onChange, min = 1, max, size = 'md', className,
}: { value: number; onChange: (next: number) => void; min?: number; max?: number; size?: 'sm' | 'md'; className?: string }) {
    const h = size === 'sm' ? 'h-9' : 'h-11';
    const btn = cn('flex w-9 items-center justify-center text-ink-soft transition-colors hover:text-brand hover:bg-canvas disabled:opacity-30 disabled:cursor-not-allowed', h);
    return (
        <div className={cn('inline-flex items-stretch rounded-control border border-line-strong/80 bg-surface overflow-hidden', className)}>
            <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease quantity">
                <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5"><path d="M4 10a.75.75 0 0 1 .75-.75h10.5a.75.75 0 0 1 0 1.5H4.75A.75.75 0 0 1 4 10Z" /></svg>
            </button>
            <span className={cn('flex min-w-9 items-center justify-center px-1 text-sm font-semibold text-ink tabular-nums border-x border-line', h)} aria-live="polite">
                {value}
            </span>
            <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={max !== undefined && value >= max} aria-label="Increase quantity">
                <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5"><path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" /></svg>
            </button>
        </div>
    );
}

/** Storefront page container: consistent width and side padding. */
export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
    return <div className={cn('max-w-300 mx-auto px-4 sm:px-6 xl:px-0', className)}>{children}</div>;
}
