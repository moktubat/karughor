import React from 'react';
import { cn } from './cn';
import { Button } from './Button';

/* ── Badge ─────────────────────────────────────────────────────────────── */

export type BadgeTone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger' | 'violet';

const BADGE_TONES: Record<BadgeTone, string> = {
    neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
    brand: 'bg-brand-soft text-brand-strong ring-brand/20',
    info: 'bg-sky-50 text-sky-700 ring-sky-200',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    warning: 'bg-amber-50 text-amber-800 ring-amber-200',
    danger: 'bg-red-50 text-red-700 ring-red-200',
    violet: 'bg-violet-50 text-violet-700 ring-violet-200',
};

export function Badge({
    tone = 'neutral', dot, className, children,
}: { tone?: BadgeTone; dot?: boolean; className?: string; children: React.ReactNode }) {
    return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap', BADGE_TONES[tone], className)}>
            {dot && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />}
            {children}
        </span>
    );
}

/** One colour per order status, used everywhere orders are shown. */
export const ORDER_STATUS_TONE: Record<string, BadgeTone> = {
    new: 'info',
    confirmed: 'warning',
    shipped: 'violet',
    delivered: 'success',
    cancelled: 'danger',
    returned: 'neutral',
};

export const formatStatus = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

export function OrderStatusBadge({ status, className }: { status: string; className?: string }) {
    return (
        <Badge tone={ORDER_STATUS_TONE[status] ?? 'neutral'} dot className={className}>
            {formatStatus(status)}
        </Badge>
    );
}

/* ── Skeleton ──────────────────────────────────────────────────────────── */

export function Skeleton({ className }: { className?: string }) {
    return <div aria-hidden className={cn('skeleton', className)} />;
}

/* ── Alert ─────────────────────────────────────────────────────────────── */

type AlertTone = 'info' | 'success' | 'warning' | 'danger';
const ALERT_TONES: Record<AlertTone, { box: string; icon: string; path: string }> = {
    info: { box: 'bg-sky-50 border-sky-200 text-sky-900', icon: 'text-sky-600', path: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM9 9a.75.75 0 0 0 0 1.5h.25v2.75a.75.75 0 0 0 1.5 0V9.75A.75.75 0 0 0 10 9H9Z' },
    success: { box: 'bg-emerald-50 border-emerald-200 text-emerald-900', icon: 'text-emerald-600', path: 'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.86-9.81a.75.75 0 0 0-1.22-.88l-3.24 4.5-1.6-1.6a.75.75 0 1 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.09l3.73-5.24Z' },
    warning: { box: 'bg-amber-50 border-amber-200 text-amber-900', icon: 'text-amber-600', path: 'M8.49 2.92c.66-1.16 2.36-1.16 3.02 0l6.28 11.04c.65 1.15-.18 2.54-1.5 2.54H3.71c-1.32 0-2.15-1.4-1.5-2.54L8.49 2.92ZM10 6a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 6Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z' },
    danger: { box: 'bg-red-50 border-red-200 text-red-900', icon: 'text-red-600', path: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z' },
};

export function Alert({
    tone = 'info', title, children, action, className, role,
}: { tone?: AlertTone; title?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode; className?: string; role?: 'alert' | 'status' }) {
    const t = ALERT_TONES[tone];
    return (
        <div role={role} className={cn('flex gap-3 rounded-card border p-4 text-sm animate-fade-in', t.box, className)}>
            <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className={cn('h-5 w-5 shrink-0 mt-px', t.icon)}>
                <path fillRule="evenodd" clipRule="evenodd" d={t.path} />
            </svg>
            <div className="min-w-0 flex-1">
                {title && <p className="font-semibold">{title}</p>}
                {children && <div className={cn(!!title && 'mt-1', 'opacity-90')}>{children}</div>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}

/* ── Empty / error states ──────────────────────────────────────────────── */

export function EmptyState({
    icon, title, description, action, className,
}: { icon?: React.ReactNode; title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode; className?: string }) {
    return (
        <div className={cn('flex flex-col items-center justify-center text-center px-6 py-14', className)}>
            {icon && (
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-canvas text-subtle [&_svg]:h-6 [&_svg]:w-6">
                    {icon}
                </div>
            )}
            <p className="text-base font-semibold text-ink">{title}</p>
            {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

/** Failed load: never shown as an empty list. */
export function ErrorState({
    message, onRetry, retrying, className,
}: { message: React.ReactNode; onRetry?: () => void; retrying?: boolean; className?: string }) {
    return (
        <div role="alert" className={cn('flex flex-col items-center justify-center text-center px-6 py-14', className)}>
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
                <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-6 w-6">
                    <path fillRule="evenodd" clipRule="evenodd" d={ALERT_TONES.danger.path} />
                </svg>
            </div>
            <p className="text-sm text-ink-soft max-w-sm">{message}</p>
            {onRetry && (
                <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry} loading={retrying} loadingText="Retrying...">
                    Try again
                </Button>
            )}
        </div>
    );
}
