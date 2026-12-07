'use client';

import { createContext, useContext, useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { Toast, type ToastType } from '@/components/common/Toast';

interface ToastItem {
    id: number;
    message: string;
    type: ToastType;
}

interface ToastContextType {
    showSuccess: (msg: string) => void;
    showError: (msg: string) => void;
    showInfo: (msg: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

const DURATION = { success: 3500, info: 4000, error: 6000 } as const;
const MAX_VISIBLE = 3;

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const nextId = useRef(0);
    const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

    const dismiss = useCallback((id: number) => {
        setToasts((list) => list.filter((t) => t.id !== id));
        const timer = timers.current.get(id);
        if (timer) clearTimeout(timer);
        timers.current.delete(id);
    }, []);

    const showToast = useCallback((message: string, type: ToastType) => {
        const id = ++nextId.current;
        setToasts((list) => {
            // The same message twice in a row is shown once.
            const rest = list.filter((t) => !(t.message === message && t.type === type));
            return [...rest, { id, message, type }].slice(-MAX_VISIBLE);
        });
        timers.current.set(id, setTimeout(() => dismiss(id), DURATION[type]));
    }, [dismiss]);

    useEffect(() => {
        const map = timers.current;
        return () => map.forEach(clearTimeout);
    }, []);

    const value = useMemo<ToastContextType>(() => ({
        showSuccess: (msg) => showToast(msg, 'success'),
        showError: (msg) => showToast(msg, 'error'),
        showInfo: (msg) => showToast(msg, 'info'),
    }), [showToast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div
                aria-live="polite"
                className="pointer-events-none fixed z-[200] bottom-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96 flex flex-col gap-2"
            >
                {toasts.map((t) => (
                    <Toast key={t.id} message={t.message} type={t.type} onDismiss={() => dismiss(t.id)} />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);

    if (!context) {
        throw new Error('useToast must be used inside ToastProvider');
    }

    return context;
};
