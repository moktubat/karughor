import React from 'react';
import { cn } from './cn';
import { Skeleton } from './Feedback';

/* ── Card ──────────────────────────────────────────────────────────────── */

export function Card({ className, children, as: Tag = 'div', ...rest }: React.HTMLAttributes<HTMLElement> & { as?: 'div' | 'section' | 'article' | 'aside' }) {
    return (
        <Tag className={cn('rounded-card border border-line bg-surface shadow-card', className)} {...rest}>
            {children}
        </Tag>
    );
}

export function CardHeader({
    title, description, action, className,
}: { title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode; className?: string }) {
    return (
        <div className={cn('flex items-start justify-between gap-4 px-5 pt-5 pb-4', className)}>
            <div className="min-w-0">
                <h2 className="text-base font-semibold text-ink">{title}</h2>
                {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}

/* ── Page header ───────────────────────────────────────────────────────── */

export function PageHeader({
    title, description, actions, className,
}: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
    return (
        <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6', className)}>
            <div className="min-w-0">
                <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-ink leading-tight">{title}</h1>
                {description && <p className="mt-1 text-sm sm:text-[15px] text-muted">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
        </div>
    );
}

/* ── Filter tabs (segmented control with counts) ───────────────────────── */

export interface FilterTabOption<T extends string> {
    value: T;
    label: string;
    count?: number;
}

/**
 * Status filter. Each option is a toggle button whose accessible name is
 * "<label> <count>".
 */
export function FilterTabs<T extends string>({
    options, value, onChange, label, className,
}: { options: FilterTabOption<T>[]; value: T; onChange: (v: T) => void; label: string; className?: string }) {
    return (
        <div role="group" aria-label={label} className={cn('-mx-1 overflow-x-auto scroll-thin px-1', className)}>
            <div className="inline-flex min-w-max gap-1 rounded-control bg-canvas p-1 ring-1 ring-inset ring-line">
                {options.map((opt) => {
                    const active = opt.value === value;
                    return (
                        <button
                            key={opt.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onChange(opt.value)}
                            className={cn(
                                'inline-flex items-center gap-2 rounded-[6px] px-3 h-8 text-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 ease-out-soft',
                                active ? 'bg-surface text-ink shadow-raised' : 'text-muted hover:text-ink',
                            )}
                        >
                            {opt.label}
                            {opt.count !== undefined && (
                                <span className={cn(
                                    'min-w-5 rounded-full px-1.5 text-xs font-semibold tabular-nums leading-5 text-center',
                                    active ? 'bg-brand text-white' : 'bg-line/70 text-ink-soft',
                                )}>
                                    {opt.count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

/* ── Pagination ────────────────────────────────────────────────────────── */

export function Pagination({
    page, totalPages, onPageChange, className, busy,
}: { page: number; totalPages: number; onPageChange: (p: number) => void; className?: string; busy?: boolean }) {
    if (totalPages <= 1) return null;
    const btn = 'inline-flex h-9 items-center rounded-control border border-line bg-surface px-3 text-sm font-medium text-ink-soft transition-colors duration-150 hover:bg-canvas hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed';
    return (
        <nav aria-label="Pagination" className={cn('flex items-center justify-between gap-3', className)}>
            <span className="text-sm text-muted tabular-nums" aria-live="polite">Page {page} of {totalPages}</span>
            <div className="flex gap-2" aria-busy={busy || undefined}>
                <button type="button" className={btn} onClick={() => onPageChange(Math.max(1, page - 1))} disabled={page <= 1}>
                    ← Prev
                </button>
                <button type="button" className={btn} onClick={() => onPageChange(Math.min(totalPages, page + 1))} disabled={page >= totalPages}>
                    Next →
                </button>
            </div>
        </nav>
    );
}

/* ── Stat card ─────────────────────────────────────────────────────────── */

type StatTone = 'brand' | 'info' | 'success' | 'warning' | 'danger' | 'violet';
const STAT_TONES: Record<StatTone, string> = {
    brand: 'bg-brand-soft text-brand',
    info: 'bg-sky-50 text-sky-600',
    success: 'bg-emerald-50 text-emerald-600',
    warning: 'bg-amber-50 text-amber-600',
    danger: 'bg-red-50 text-red-600',
    violet: 'bg-violet-50 text-violet-600',
};

export function StatCard({
    label, value, icon, tone = 'brand', hint, loading, className,
}: { label: string; value: React.ReactNode; icon?: React.ReactNode; tone?: StatTone; hint?: React.ReactNode; loading?: boolean; className?: string }) {
    return (
        <Card className={cn('p-4 sm:p-5', className)}>
            <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-muted">{label}</p>
                {icon && <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-control [&_svg]:h-4 [&_svg]:w-4', STAT_TONES[tone])}>{icon}</div>}
            </div>
            {loading ? (
                <Skeleton className="mt-2 h-8 w-24" />
            ) : (
                <p className="mt-1 text-2xl font-semibold tracking-tight text-ink tabular-nums">{value}</p>
            )}
            {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
        </Card>
    );
}

/* ── Table pieces ──────────────────────────────────────────────────────── */

type Align = 'left' | 'center' | 'right';
const ALIGN: Record<Align, string> = { left: 'text-left', center: 'text-center', right: 'text-right' };

export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={cn('overflow-x-auto scroll-thin', className)}>
            <table className="w-full text-sm">{children}</table>
        </div>
    );
}

export function Th({ children, align = 'left', className }: { children?: React.ReactNode; align?: Align; className?: string }) {
    return (
        <th scope="col" className={cn('px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted bg-canvas/70 border-b border-line whitespace-nowrap', ALIGN[align], className)}>
            {children}
        </th>
    );
}

export function Td({ children, align = 'left', className }: { children?: React.ReactNode; align?: Align; className?: string }) {
    return <td className={cn('px-4 py-3.5 align-middle', ALIGN[align], className)}>{children}</td>;
}

export const trClasses = 'border-b border-line last:border-b-0 transition-colors duration-150 hover:bg-canvas/60';

/** Placeholder rows while a table loads. */
export function TableSkeletonRows({ rows = 6, cols }: { rows?: number; cols: number }) {
    return (
        <>
            {Array.from({ length: rows }).map((_, i) => (
                <tr key={i} className="border-b border-line last:border-b-0">
                    {Array.from({ length: cols }).map((_, j) => (
                        <td key={j} className="px-4 py-4"><Skeleton className="h-4 w-full max-w-32" /></td>
                    ))}
                </tr>
            ))}
        </>
    );
}
