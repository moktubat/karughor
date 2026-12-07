'use client';

import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from './cn';
import { Button, IconButton } from './Button';
import { useScrollLock } from '@/hooks/useScrollLock';

const FOCUSABLE =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const SIZES = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' } as const;

export interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: React.ReactNode;
    description?: React.ReactNode;
    /** Extra content beside the title (e.g. a status badge). */
    titleAddon?: React.ReactNode;
    children?: React.ReactNode;
    /** Sticky action row at the bottom. */
    footer?: React.ReactNode;
    size?: keyof typeof SIZES;
    /** Block Escape / backdrop close, e.g. while saving. */
    dismissible?: boolean;
    role?: 'dialog' | 'alertdialog';
    className?: string;
}

/**
 * Accessible dialog: rendered in a portal, traps focus, closes on Escape or a
 * backdrop click, locks page scroll and returns focus to the opener.
 */
export function Modal({
    open, onClose, title, description, titleAddon, children, footer,
    size = 'md', dismissible = true, role = 'dialog', className,
}: ModalProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const descId = useId();
    const onCloseRef = useRef(onClose);
    const dismissibleRef = useRef(dismissible);
    useEffect(() => {
        onCloseRef.current = onClose;
        dismissibleRef.current = dismissible;
    });
    useScrollLock(open);

    useEffect(() => {
        if (!open) return;
        const opener = document.activeElement as HTMLElement | null;
        const panel = panelRef.current;
        // Focus the first field (or the panel) once the dialog is shown.
        const first = panel?.querySelector<HTMLElement>('[data-autofocus]') ??
            panel?.querySelector<HTMLElement>('input:not([type="hidden"]):not([disabled]), select, textarea');
        (first ?? panel)?.focus();

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && dismissibleRef.current) {
                e.stopPropagation();
                onCloseRef.current();
                return;
            }
            if (e.key !== 'Tab' || !panel) return;
            const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
            if (items.length === 0) { e.preventDefault(); return; }
            const firstEl = items[0];
            const lastEl = items[items.length - 1];
            if (e.shiftKey && (document.activeElement === firstEl || document.activeElement === panel)) {
                e.preventDefault(); lastEl.focus();
            } else if (!e.shiftKey && document.activeElement === lastEl) {
                e.preventDefault(); firstEl.focus();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            if (opener && document.contains(opener)) opener.focus();
        };
    }, [open]);

    if (!open || typeof document === 'undefined') return null;

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
            <div
                className="absolute inset-0 bg-ink/45 backdrop-blur-[2px] animate-fade-in"
                onClick={() => dismissible && onClose()}
                aria-hidden
            />
            <div
                ref={panelRef}
                role={role}
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descId : undefined}
                tabIndex={-1}
                className={cn(
                    'relative w-full bg-surface shadow-overlay flex flex-col outline-none animate-dialog-in',
                    'max-h-[92dvh] rounded-t-dialog sm:rounded-dialog',
                    SIZES[size],
                    className,
                )}
            >
                <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-line">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 id={titleId} className="text-lg font-semibold text-ink leading-snug">{title}</h2>
                            {titleAddon}
                        </div>
                        {description && <p id={descId} className="mt-1 text-sm text-muted">{description}</p>}
                    </div>
                    {dismissible && (
                        <IconButton label="Close dialog" size="sm" onClick={onClose} className="-mr-2 -mt-1">
                            <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                                <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                            </svg>
                        </IconButton>
                    )}
                </div>
                {children !== undefined && <div className="px-5 sm:px-6 py-5 overflow-y-auto scroll-thin flex-1">{children}</div>}
                {footer && (
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-5 sm:px-6 py-4 border-t border-line bg-canvas/60 rounded-b-dialog">
                        {footer}
                    </div>
                )}
            </div>
        </div>,
        document.body,
    );
}

export interface ConfirmDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: React.ReactNode;
    description?: React.ReactNode;
    confirmLabel: string;
    cancelLabel?: string;
    tone?: 'danger' | 'primary';
    loading?: boolean;
}

/** Yes/no confirmation; the confirm button names the action. */
export function ConfirmDialog({
    open, onClose, onConfirm, title, description, confirmLabel,
    cancelLabel = 'Cancel', tone = 'danger', loading,
}: ConfirmDialogProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            description={description}
            size="sm"
            role="alertdialog"
            dismissible={!loading}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading} data-autofocus={tone === 'danger' || undefined}>
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={tone === 'danger' ? 'danger' : 'primary'}
                        onClick={onConfirm}
                        loading={loading}
                        data-autofocus={tone !== 'danger' || undefined}
                    >
                        {confirmLabel}
                    </Button>
                </>
            }
        />
    );
}
