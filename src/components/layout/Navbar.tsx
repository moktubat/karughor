'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { FaChevronDown, FaSearch, FaUser, FaThLarge, FaBoxOpen, FaSignOutAlt, FaSignInAlt, FaUserPlus } from 'react-icons/fa';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/lib/authService';
import { categoryService } from '@/lib/categoryService';
import { getCategoryIcon } from '@/lib/categoryIcons';
import { STATIC_CATEGORIES } from '@/lib/staticCategories';
import { useCartStore } from '@/store/cartStore';
import { MdOutlineShoppingCart } from 'react-icons/md';
import { Spinner, cn } from '@/components/ui';

const menuItem =
    'flex w-full items-center gap-3 px-4 h-11 text-sm text-ink-soft transition-colors duration-150 hover:bg-canvas hover:text-ink focus-visible:bg-canvas focus-visible:outline-none';

const iconLink =
    'relative inline-flex h-10 w-10 items-center justify-center rounded-control text-ink-soft transition-colors duration-150 hover:bg-canvas hover:text-brand';

const Navbar: React.FC = () => {
    const router = useRouter();
    const pathname = usePathname();
    const { user, isAuthenticated, logout: logoutStore, admin, isAdminAuthenticated } = useAuthStore();

    const [showUserMenu, setShowUserMenu] = useState(false);
    const [showCategoryMenu, setShowCategoryMenu] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const totalItems = useCartStore((s) => s.totalItems());

    const userMenuRef = useRef<HTMLDivElement | null>(null);
    const categoryMenuRef = useRef<HTMLDivElement | null>(null);
    const userButtonRef = useRef<HTMLButtonElement | null>(null);
    const categoryButtonRef = useRef<HTMLButtonElement | null>(null);

    const isAdminPage = pathname.startsWith('/admin');

    const { data: apiCategories } = useQuery({
        queryKey: ['categories'],
        queryFn: categoryService.getAll,
        staleTime: 5 * 60 * 1000,
        enabled: !isAdminPage,
    });

    // Show static categories immediately; swap to real data when API responds
    const categories = (apiCategories && apiCategories.length > 0) ? apiCategories : STATIC_CATEGORIES;

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
                setShowUserMenu(false);
            }
            if (categoryMenuRef.current && !categoryMenuRef.current.contains(event.target as Node)) {
                setShowCategoryMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Escape closes an open menu and returns focus to its button.
    useEffect(() => {
        if (!showUserMenu && !showCategoryMenu) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            if (showUserMenu) { setShowUserMenu(false); userButtonRef.current?.focus(); }
            if (showCategoryMenu) { setShowCategoryMenu(false); categoryButtonRef.current?.focus(); }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [showUserMenu, showCategoryMenu]);

    useEffect(() => {
        setShowUserMenu(false);
        setShowCategoryMenu(false);
    }, [pathname]);

    const handleSearch = useCallback(
        (e?: React.FormEvent) => {
            e?.preventDefault();
            const q = searchQuery.trim();
            if (q) {
                router.push(`/products?search=${encodeURIComponent(q)}`);
                setSearchQuery('');
            }
        },
        [searchQuery, router]
    );

    const handleLogout = async () => {
        try {
            setIsLoggingOut(true);
            setShowUserMenu(false);
            if (isAdminPage) {
                await authService.adminLogout();
                window.location.href = '/admin/login';
            } else {
                await authService.logout();
                logoutStore();
                window.location.href = '/';
            }
        } catch {
            logoutStore();
            window.location.href = isAdminPage ? '/admin/login' : '/';
        } finally {
            setIsLoggingOut(false);
        }
    };

    const currentUserName = isAdminPage ? (admin?.fullName || 'Guest User') : (user?.fullName || 'Guest User');
    const currentIsAuthenticated = isAdminPage ? isAdminAuthenticated : isAuthenticated;
    const closeUserMenu = () => setShowUserMenu(false);
    const closeCategoryMenu = () => setShowCategoryMenu(false);

    // The admin area has its own shell (src/app/admin/layout.tsx).
    if (isAdminPage) return null;

    return (
        <header className="bg-surface/95 backdrop-blur w-full border-b border-line sticky top-0 z-50">
            <nav aria-label="Main" className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0 py-3 flex items-center gap-x-4 gap-y-3 flex-wrap md:flex-nowrap">
                {/* Logo */}
                <Link href="/" className="flex items-center gap-2 text-xl sm:text-2xl font-bold tracking-tight whitespace-nowrap text-ink rounded-md">
                    <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-control bg-brand text-white text-sm font-bold">K</span>
                    Karughor
                </Link>

                {/* Search Box */}
                <form
                    onSubmit={handleSearch}
                    role="search"
                    className="order-3 md:order-none w-full md:w-auto md:flex-1 md:max-w-175 md:mx-auto flex items-center gap-3 h-11 rounded-control bg-canvas px-3 ring-1 ring-inset ring-line transition-[box-shadow,background-color] duration-150 focus-within:bg-surface focus-within:ring-2 focus-within:ring-brand/40"
                >
                    {/* All Categories Dropdown */}
                    <div className="relative hidden md:block" ref={categoryMenuRef}>
                        <button
                            ref={categoryButtonRef}
                            type="button"
                            onClick={() => setShowCategoryMenu((prev) => !prev)}
                            aria-haspopup="true"
                            aria-expanded={showCategoryMenu}
                            aria-controls="category-menu"
                            className="flex h-8 items-center gap-2 rounded-md px-1 text-sm font-medium whitespace-nowrap text-ink transition-colors hover:text-brand"
                        >
                            All Categories
                            <FaChevronDown className={cn('w-3 h-3 transition-transform duration-200', showCategoryMenu && 'rotate-180')} />
                        </button>

                        {showCategoryMenu && (
                            <div
                                id="category-menu"
                                className="absolute top-full left-0 mt-3 bg-surface rounded-card shadow-overlay border border-line w-72 z-50 py-2 max-h-[70vh] overflow-y-auto scroll-thin animate-pop-in origin-top-left"
                            >
                                <p className="px-4 py-2 text-xs font-semibold text-muted uppercase tracking-wider">
                                    Browse Categories
                                </p>

                                <ul>
                                    {categories.map((cat) => {
                                        const IconComponent = getCategoryIcon(cat.icon);
                                        const subs = cat.subCategories?.filter((s: any) => s.isActive) ?? [];
                                        return (
                                            <li key={cat._id}>
                                                <Link
                                                    href={`/products?category=${cat.slug}`}
                                                    onClick={closeCategoryMenu}
                                                    className="flex items-center gap-3 px-4 py-2 hover:bg-brand-soft focus-visible:bg-brand-soft focus-visible:outline-none transition-colors group"
                                                >
                                                    <span className="w-8 h-8 rounded-full bg-canvas group-hover:bg-brand/10 flex items-center justify-center shrink-0 transition-colors">
                                                        <IconComponent className="w-4 h-4 text-muted group-hover:text-brand" />
                                                    </span>
                                                    <span className="text-sm font-medium text-ink group-hover:text-brand line-clamp-1">
                                                        {cat.name}
                                                    </span>
                                                </Link>

                                                {subs.length > 0 && (
                                                    <ul className="pl-15 pb-1">
                                                        {subs.map((sub: any) => (
                                                            <li key={sub._id}>
                                                                <Link
                                                                    href={`/products?category=${cat.slug}&sub=${sub.slug}`}
                                                                    onClick={closeCategoryMenu}
                                                                    className="block text-xs text-muted py-1 hover:text-brand transition-colors"
                                                                >
                                                                    {sub.name}
                                                                </Link>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>

                                <div className="border-t border-line mt-1 pt-1">
                                    <Link
                                        href="/products"
                                        onClick={closeCategoryMenu}
                                        className="flex items-center justify-center gap-1 px-4 h-10 text-sm font-semibold text-brand hover:bg-brand-soft transition-colors"
                                    >
                                        View All Products →
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>

                    <div aria-hidden className="hidden md:block w-px h-5 bg-line-strong" />

                    <FaSearch className="md:hidden h-4 w-4 text-subtle shrink-0" aria-hidden />

                    {/* Search Input */}
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search on Karughor..."
                        aria-label="Search products"
                        enterKeyHint="search"
                        className="flex-1 min-w-0 bg-transparent outline-none text-sm text-ink placeholder:text-subtle"
                    />

                    <button
                        type="submit"
                        aria-label="Search"
                        className="hidden md:flex h-8 w-8 items-center justify-center rounded-md text-muted hover:text-brand transition-colors"
                    >
                        <FaSearch className="h-3.5 w-3.5" />
                    </button>
                </form>

                {/* Actions */}
                <div className="ml-auto md:ml-0 flex items-center gap-1">
                    <Link href="/products" className={cn(iconLink, 'md:hidden')} aria-label="Browse categories" title="Browse categories">
                        <FaThLarge className="h-4 w-4" />
                    </Link>

                    <Link
                        href="/cart"
                        className={iconLink}
                        aria-label={totalItems > 0 ? `Cart, ${totalItems} item${totalItems !== 1 ? 's' : ''}` : 'Cart'}
                        title="Cart"
                    >
                        <MdOutlineShoppingCart className="w-6 h-6" />
                        {totalItems > 0 && (
                            <span
                                aria-hidden
                                className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 bg-brand text-white text-[11px] font-bold rounded-full flex items-center justify-center ring-2 ring-surface animate-pop-in"
                            >
                                {totalItems > 9 ? '9+' : totalItems}
                            </span>
                        )}
                    </Link>

                    {/* User Menu */}
                    <div className="relative" ref={userMenuRef}>
                        <button
                            ref={userButtonRef}
                            type="button"
                            onClick={() => setShowUserMenu((prev) => !prev)}
                            aria-label="User account"
                            aria-haspopup="true"
                            aria-expanded={showUserMenu}
                            aria-controls="user-menu"
                            className={cn(iconLink, showUserMenu && 'bg-canvas text-brand')}
                        >
                            {currentIsAuthenticated && user?.fullName ? (
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white text-xs font-semibold">
                                    {user.fullName.trim().charAt(0).toUpperCase()}
                                </span>
                            ) : (
                                <FaUser className="w-5 h-5" />
                            )}
                        </button>

                        {showUserMenu && (
                            <div
                                id="user-menu"
                                className="absolute right-0 mt-2 bg-surface rounded-card shadow-overlay border border-line w-56 overflow-hidden z-50 animate-pop-in origin-top-right"
                            >
                                <div className="px-4 py-3 border-b border-line">
                                    <p className="text-sm font-semibold text-ink truncate">{currentUserName}</p>
                                    <p className="text-xs text-muted">{currentIsAuthenticated ? 'Signed in' : 'Not signed in'}</p>
                                </div>

                                {currentIsAuthenticated ? (
                                    <div className="py-1">
                                        <Link href="/profile" onClick={closeUserMenu} className={menuItem}>
                                            <FaUser className="h-3.5 w-3.5 text-subtle" /> Profile
                                        </Link>
                                        <Link href="/profile?tab=orders" onClick={closeUserMenu} className={menuItem}>
                                            <FaBoxOpen className="h-3.5 w-3.5 text-subtle" /> My Orders
                                        </Link>
                                        <div className="my-1 border-t border-line" />
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            disabled={isLoggingOut}
                                            className={cn(menuItem, 'text-red-600 hover:bg-red-50 hover:text-red-700')}
                                        >
                                            {isLoggingOut ? <Spinner className="h-3.5 w-3.5" /> : <FaSignOutAlt className="h-3.5 w-3.5" />}
                                            {isLoggingOut ? 'Logging out...' : 'Logout'}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="py-1">
                                        <Link href="/login" onClick={closeUserMenu} className={menuItem}>
                                            <FaSignInAlt className="h-3.5 w-3.5 text-subtle" /> Login
                                        </Link>
                                        <Link href="/register" onClick={closeUserMenu} className={menuItem}>
                                            <FaUserPlus className="h-3.5 w-3.5 text-subtle" /> Register
                                        </Link>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </nav>
        </header>
    );
};

export default Navbar;
