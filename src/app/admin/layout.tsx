'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    FaTachometerAlt,
    FaBox,
    FaShoppingCart,
    FaUsers,
    FaChartLine,
    FaCog,
    FaBell,
    FaBars,
    FaSignOutAlt,
    FaStore,
} from 'react-icons/fa';
import type { IconType } from 'react-icons';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/lib/authService';
import api from '@/lib/api';
import { useScrollLock } from '@/hooks/useScrollLock';
import { Spinner, IconButton, cn } from '@/components/ui';

interface AdminLayoutProps {
    children: React.ReactNode;
}

type NavItem = { name: string; href: string; icon: IconType };

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
    {
        label: 'Overview',
        items: [
            { name: 'Dashboard', href: '/admin/dashboard', icon: FaTachometerAlt },
            { name: 'Revenue', href: '/admin/revenue', icon: FaChartLine },
        ],
    },
    {
        label: 'Store',
        items: [
            { name: 'Orders', href: '/admin/orders', icon: FaShoppingCart },
            { name: 'Products', href: '/admin/products', icon: FaBox },
            { name: 'Customers', href: '/admin/customers', icon: FaUsers },
        ],
    },
    {
        label: 'System',
        items: [
            { name: 'Notifications', href: '/admin/notifications', icon: FaBell },
            { name: 'Settings', href: '/admin/settings', icon: FaCog },
        ],
    },
];

const PAGE_TITLES: Record<string, string> = {
    ...Object.fromEntries(NAV_GROUPS.flatMap((g) => g.items.map((i) => [i.href, i.name]))),
    '/admin/profile': 'Profile',
};

const initials = (name?: string) =>
    (name || 'Admin').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [authChecked, setAuthChecked] = useState(false);

    const pathname = usePathname();
    const router = useRouter();
    const { admin } = useAuthStore();
    useScrollLock(sidebarOpen);

    // ── Auth check ────────────────────────────────────────────────────────────
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const token = localStorage.getItem('admin_token');

                if (!token) {
                    router.replace('/admin/login');
                    return;
                }

                await api.get('/auth/admin/me', {
                    headers: { Authorization: `Bearer ${token}` },
                });

                setAuthChecked(true);
            } catch {
                localStorage.removeItem('admin_token');
                router.replace('/admin/login');
            }
        };

        if (pathname === '/admin/login') {
            setAuthChecked(true);
        } else {
            checkAuth();
        }
    }, [pathname, router]);

    // Escape closes the mobile menu.
    useEffect(() => {
        if (!sidebarOpen) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSidebarOpen(false); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [sidebarOpen]);

    if (pathname === '/admin/login') {
        return <>{children}</>;
    }

    if (!authChecked) {
        return (
            <div className="w-full min-h-screen bg-canvas flex flex-col items-center justify-center gap-3 text-muted">
                <Spinner className="h-6 w-6 text-brand" />
                <p className="text-sm">Verifying access...</p>
            </div>
        );
    }

    const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
    const pageTitle = PAGE_TITLES[pathname] ?? 'Admin';
    const adminName = admin?.fullName || 'Administrator';
    const adminRole = admin?.role === 'super_admin' ? 'Super Admin' : 'Admin';

    const handleLogout = async () => {
        try {
            setIsLoggingOut(true);
            await authService.adminLogout();
        } finally {
            window.location.href = '/admin/login';
        }
    };

    const sidebar = (
        <div className="h-full flex flex-col">
            <div className="h-16 flex items-center gap-2.5 px-5 border-b border-line shrink-0">
                <Link href="/admin/dashboard" className="flex items-center gap-2.5 rounded-md" onClick={() => setSidebarOpen(false)}>
                    <span className="flex h-8 w-8 items-center justify-center rounded-control bg-brand text-white text-sm font-bold">K</span>
                    <span className="text-lg font-semibold tracking-tight text-ink">Karughor</span>
                </Link>
                <span className="ml-auto rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted ring-1 ring-inset ring-line">
                    Admin
                </span>
            </div>

            <nav aria-label="Admin" className="flex-1 overflow-y-auto scroll-thin px-3 py-4 space-y-6">
                {NAV_GROUPS.map((group) => (
                    <div key={group.label}>
                        <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">{group.label}</p>
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const active = isActive(item.href);
                                return (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            onClick={() => setSidebarOpen(false)}
                                            aria-current={active ? 'page' : undefined}
                                            className={cn(
                                                'group flex items-center gap-3 rounded-control px-3 h-10 text-sm font-medium transition-colors duration-150',
                                                active ? 'bg-brand-soft text-brand-strong' : 'text-ink-soft hover:bg-canvas hover:text-ink',
                                            )}
                                        >
                                            <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-brand' : 'text-subtle group-hover:text-ink-soft')} />
                                            {item.name}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            <div className="border-t border-line p-3 space-y-1 shrink-0">
                <Link
                    href="/admin/profile"
                    onClick={() => setSidebarOpen(false)}
                    aria-current={isActive('/admin/profile') ? 'page' : undefined}
                    className={cn(
                        'flex items-center gap-3 rounded-control p-2 transition-colors duration-150',
                        isActive('/admin/profile') ? 'bg-brand-soft' : 'hover:bg-canvas',
                    )}
                >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-white text-xs font-semibold">
                        {initials(admin?.fullName)}
                    </span>
                    <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-ink">{adminName}</span>
                        <span className="block text-xs text-muted">{adminRole} · Profile</span>
                    </span>
                </Link>
                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="w-full flex items-center gap-3 rounded-control px-3 h-10 text-sm font-medium text-red-600 transition-colors duration-150 hover:bg-red-50 disabled:opacity-60"
                >
                    {isLoggingOut ? <Spinner /> : <FaSignOutAlt className="h-4 w-4" />}
                    {isLoggingOut ? 'Logging out...' : 'Logout'}
                </button>
            </div>
        </div>
    );

    return (
        <div className="w-full min-h-screen bg-canvas">
            {/* Desktop sidebar */}
            <aside className="hidden lg:block fixed inset-y-0 left-0 w-60 bg-surface border-r border-line z-30">
                {sidebar}
            </aside>

            {/* Mobile drawer */}
            {sidebarOpen && (
                <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Admin menu">
                    <div className="absolute inset-0 bg-ink/45 animate-fade-in" onClick={() => setSidebarOpen(false)} aria-hidden />
                    <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-surface shadow-overlay animate-sheet-in">
                        {sidebar}
                    </aside>
                </div>
            )}

            <div className="lg:pl-60 flex flex-col min-h-screen">
                {/* Top bar */}
                <header className="sticky top-0 z-20 h-16 bg-surface/85 backdrop-blur border-b border-line">
                    <div className="h-full flex items-center gap-3 px-4 sm:px-6 lg:px-8">
                        <IconButton label="Open menu" className="lg:hidden -ml-2" onClick={() => setSidebarOpen(true)} aria-expanded={sidebarOpen}>
                            <FaBars className="h-4 w-4" />
                        </IconButton>
                        <p className="text-sm font-semibold text-ink truncate">{pageTitle}</p>
                        <div className="ml-auto flex items-center gap-1">
                            <Link
                                href="/"
                                className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-control text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink transition-colors"
                            >
                                <FaStore className="h-4 w-4 text-subtle" />
                                View store
                            </Link>
                            <Link
                                href="/admin/notifications"
                                aria-label="Notifications"
                                title="Notifications"
                                className="inline-flex h-10 w-10 items-center justify-center rounded-control text-muted hover:bg-canvas hover:text-ink transition-colors"
                            >
                                <FaBell className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>
                </header>

                <main key={pathname} className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 animate-page-in">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
