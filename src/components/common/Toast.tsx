'use client';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
    message: string;
    type: ToastType;
    onDismiss: () => void;
}

const STYLES: Record<ToastType, { icon: string; path: string }> = {
    success: {
        icon: 'text-emerald-500',
        path: 'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.86-9.81a.75.75 0 0 0-1.22-.88l-3.24 4.5-1.6-1.6a.75.75 0 1 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.09l3.73-5.24Z',
    },
    error: {
        icon: 'text-red-500',
        path: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
    },
    info: {
        icon: 'text-sky-500',
        path: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM9 9a.75.75 0 0 0 0 1.5h.25v2.75a.75.75 0 0 0 1.5 0V9.75A.75.75 0 0 0 10 9H9Z',
    },
};

export const Toast = ({ message, type, onDismiss }: ToastProps) => {
    const s = STYLES[type];
    return (
        <div
            className="pointer-events-auto flex w-full items-start gap-3 rounded-card border border-line bg-surface p-4 shadow-overlay animate-toast-in"
        >
            <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className={`h-5 w-5 shrink-0 ${s.icon}`}>
                <path fillRule="evenodd" clipRule="evenodd" d={s.path} />
            </svg>
            <p className="flex-1 text-sm font-medium text-ink leading-5">{message}</p>
            <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notification"
                className="-m-1 rounded-md p-1 text-subtle transition-colors hover:bg-canvas hover:text-ink"
            >
                <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                    <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                </svg>
            </button>
        </div>
    );
};
