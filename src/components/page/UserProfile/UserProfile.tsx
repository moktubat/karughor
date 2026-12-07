'use client';

import Link from 'next/link';
import { passwordSchema as passwordPolicy, PASSWORD_HINT } from '@/lib/validation/password';
import { useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    FaUser, FaEdit, FaBox, FaHeart, FaLock,
    FaTimesCircle, FaSignOutAlt, FaClock,
} from 'react-icons/fa';
import { useAuthStore } from '@/store/authStore';
import { type UpdateProfileData } from '@/lib/userService';
import { authService } from '@/lib/authService';
import Image from 'next/image';
import api from '@/lib/api';
import { ProductCard } from '@/components/common/ProductCard';
import { useToast } from '@/providers/ToastProvider';
import { useLikedProducts } from '@/hooks/useLikedProducts';
import { getApiErrorMessage } from '@/lib/apiError';
import {
    Breadcrumbs, Button, Card, ConfirmDialog, Container, EmptyState, ErrorState, Field, Input,
    LinkButton, OrderStatusBadge, PasswordInput, Skeleton, Spinner, Textarea, cn,
} from '@/components/ui';

// ─── Schemas ──────────────────────────────────────────────────────────────────

const profileSchema = z.object({
    fullName: z.string().min(3, 'Name must be at least 3 characters'),
    phone: z.string().optional(),
    email: z.string().email('Invalid email').optional().or(z.literal('')),
    address: z.string().optional(),
    city: z.string().optional(),
    area: z.string().optional(),
});

const passwordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Current password is required'),
        newPassword: passwordPolicy,
        confirmPassword: z.string().min(1, 'Please confirm your password'),
    })
    .refine((d) => d.newPassword === d.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
    });

type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

// ─── Constants ────────────────────────────────────────────────────────────────

const CANCELLABLE_STATUSES = ['new', 'confirmed'];
const CANCEL_WINDOW_MINUTES = 60;

const NAV_ITEMS = [
    { id: 'profile', label: 'My Profile', icon: FaUser },
    { id: 'orders', label: 'My Orders', icon: FaBox },
    { id: 'wishlist', label: 'Wishlist', icon: FaHeart },
    { id: 'password', label: 'Change Password', icon: FaLock },
] as const;

type Tab = (typeof NAV_ITEMS)[number]['id'];

function canCancelOrder(order: any): boolean {
    if (!CANCELLABLE_STATUSES.includes(order.status)) return false;
    const placed = new Date(order.orderDate || order.createdAt).getTime();
    return (Date.now() - placed) / 60000 <= CANCEL_WINDOW_MINUTES;
}

function minutesLeft(order: any): number {
    const placed = new Date(order.orderDate || order.createdAt).getTime();
    return Math.max(0, Math.round(CANCEL_WINDOW_MINUTES - (Date.now() - placed) / 60000));
}

const initials = (name?: string) =>
    (name || 'U').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');

// ─── Component ────────────────────────────────────────────────────────────────

const UserProfile = () => {
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();
    const { user, setUser, logout: logoutStore } = useAuthStore();
    const { showSuccess, showError } = useToast();

    const tabParam = searchParams.get('tab') as Tab | null;
    const [activeTab, setActiveTab] = useState<Tab>(tabParam || 'profile');
    const [isEditing, setIsEditing] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [cancellingId, setCancellingId] = useState<string | null>(null);
    const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null);
    const { isLiked, toggleLike } = useLikedProducts();

    // ── Queries ────────────────────────────────────────────────────────────────

    const { data: profileData, isLoading: profileLoading } = useQuery({
        queryKey: ['userProfile'],
        queryFn: async () => {
            const res = await api.get('/users/profile', { withCredentials: true });
            return res.data;
        },
        enabled: !!user,
        retry: 1,
    });

    const {
        data: ordersData,
        isLoading: ordersLoading,
        error: ordersError,
        refetch: refetchOrders,
        isFetching: ordersFetching,
    } = useQuery({
        queryKey: ['userOrders'],
        queryFn: async () => {
            const res = await api.get('/orders/my-orders', {
                params: { page: 1, limit: 50 },
                withCredentials: true,
            });
            return res.data;
        },
        enabled: !!user,
        retry: 1,
        refetchInterval: activeTab === 'orders' ? 30_000 : false,
    });

    useEffect(() => {
        if (activeTab === 'orders') refetchOrders();
    }, [activeTab]);

    const { data: wishlistData, isLoading: wishlistLoading } = useQuery({
        queryKey: ['userWishlist'],
        queryFn: async () => {
            const res = await api.get('/users/wishlist', { withCredentials: true });
            return res.data;
        },
        enabled: !!user,
        retry: 1,
    });

    // ── Mutations ──────────────────────────────────────────────────────────────

    const updateProfileMutation = useMutation({
        mutationFn: async (data: UpdateProfileData) => {
            const res = await api.put('/users/profile', data, { withCredentials: true });
            return res.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['userProfile'] });
            if (data?.data?.user) setUser(data.data.user);
            setIsEditing(false);
            showSuccess('Profile updated successfully!');
        },
        onError: (error: any) => {
            showError(getApiErrorMessage(error, 'Failed to update profile'));
        },
    });

    const cancelOrderMutation = useMutation({
        mutationFn: async (orderId: string) => {
            const res = await api.patch(
                `/orders/${orderId}/cancel`,
                {},
                { withCredentials: true }
            );
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['userOrders'] });
            showSuccess('Order cancelled successfully.');
            setCancelConfirmId(null);
        },
        onError: (err: any) => {
            showError(
                getApiErrorMessage(err, 'Failed to cancel order.')
            );
            setCancelConfirmId(null);
        },
        onSettled: () => setCancellingId(null),
    });

    // ── Forms ──────────────────────────────────────────────────────────────────

    const {
        register,
        handleSubmit,
        reset: resetProfile,
        formState: { errors },
    } = useForm<ProfileFormValues>({
        resolver: zodResolver(profileSchema),
        defaultValues: { fullName: '', phone: '', email: '', address: '', city: '', area: '' },
    });

    useEffect(() => {
        const src = profileData?.data?.user || user;
        if (!src) return;
        resetProfile({
            fullName: src.fullName || '',
            phone: (src as any).phone || '',
            email: src.email || '',
            address: src.address?.street || '',
            city: src.address?.city || '',
            area: src.address?.area || '',
        });
    }, [profileData, user, resetProfile]);

    const {
        register: registerPassword,
        handleSubmit: handleSubmitPassword,
        reset: resetPassword,
        formState: { errors: passwordErrors, isSubmitting: passwordSubmitting },
    } = useForm<PasswordFormValues>({ resolver: zodResolver(passwordSchema) });

    // ── Handlers ───────────────────────────────────────────────────────────────

    const onSubmitProfile = (data: ProfileFormValues) => {
        updateProfileMutation.mutate({
            fullName: data.fullName,
            email: data.email,
            address: { street: data.address, area: data.area, city: data.city },
        });
    };

    const onSubmitPassword = async (data: PasswordFormValues) => {
        try {
            await api.put(
                '/users/change-password',
                { currentPassword: data.currentPassword, newPassword: data.newPassword },
                { withCredentials: true }
            );
            showSuccess('Password changed successfully!');
            resetPassword();
        } catch (error: any) {
            showError(getApiErrorMessage(error, 'Failed to change password'));
        }
    };

    const handleCancelOrder = (orderId: string) => {
        setCancellingId(orderId);
        cancelOrderMutation.mutate(orderId);
    };

    const handleLogout = async () => {
        try {
            setIsLoggingOut(true);
            await authService.logout();
            logoutStore();
        } catch {
            logoutStore();
        } finally {
            window.location.href = '/';
        }
    };

    // ── Loading ────────────────────────────────────────────────────────────────

    if (profileLoading) {
        return (
            <div className="bg-canvas w-full min-h-screen flex flex-col items-center justify-center gap-3 text-muted">
                <Spinner className="h-6 w-6 text-brand" />
                <p className="text-sm">Loading profile...</p>
            </div>
        );
    }

    const currentUser = profileData?.data?.user || user;
    const orders: any[] = ordersData?.data?.orders ?? [];
    const wishlist: any[] = wishlistData?.data?.wishlist ?? [];

    const sectionTitle = (title: string, action?: React.ReactNode, description?: React.ReactNode) => (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
            <div>
                <h2 className="text-lg md:text-xl font-semibold text-ink">{title}</h2>
                {description && <div className="mt-1 text-sm text-muted">{description}</div>}
            </div>
            {action}
        </div>
    );

    // ── Render ─────────────────────────────────────────────────────────────────

    return (
        <div className="bg-canvas w-full min-h-screen py-8 md:py-12">
            <Container>
                <Breadcrumbs className="mb-6" items={[{ label: 'Home', href: '/' }, { label: 'My Profile' }]} />

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8 items-start">

                    {/* ── Sidebar ── */}
                    <Card as="aside" className="lg:col-span-1 p-5 lg:sticky lg:top-24">
                        <div className="flex lg:flex-col items-center gap-4 lg:gap-0 lg:text-center">
                            <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-ink text-white flex items-center justify-center overflow-hidden shrink-0 text-xl font-semibold">
                                {currentUser?.profileImage ? (
                                    <Image
                                        src={currentUser.profileImage}
                                        alt={currentUser.fullName}
                                        width={80}
                                        height={80}
                                        className="object-cover w-full h-full"
                                        priority
                                    />
                                ) : (
                                    initials(currentUser?.fullName)
                                )}
                            </div>
                            <div className="min-w-0 lg:mt-3">
                                <h3 className="text-base font-semibold text-ink truncate">{currentUser?.fullName || 'User'}</h3>
                                <p className="text-sm text-muted">{currentUser?.phone}</p>
                            </div>
                        </div>

                        <nav aria-label="Account sections" className="mt-5 pt-4 border-t border-line flex lg:flex-col gap-1 overflow-x-auto scroll-thin -mx-1 px-1">
                            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setActiveTab(id)}
                                    aria-current={activeTab === id ? 'page' : undefined}
                                    className={cn(
                                        'flex items-center gap-2.5 rounded-control px-3 h-10 text-sm font-medium whitespace-nowrap transition-colors duration-150 shrink-0',
                                        activeTab === id ? 'bg-brand-soft text-brand-strong' : 'text-ink-soft hover:bg-canvas hover:text-ink',
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5 shrink-0" />
                                    {label}
                                </button>
                            ))}
                        </nav>

                        <Button
                            variant="danger-soft"
                            fullWidth
                            className="mt-4 justify-start"
                            onClick={handleLogout}
                            loading={isLoggingOut}
                            loadingText="Logging out..."
                            leftIcon={<FaSignOutAlt className="h-3.5 w-3.5" />}
                        >
                            Logout
                        </Button>
                    </Card>

                    {/* ── Main Content ── */}
                    <Card as="section" className="lg:col-span-3 p-5 md:p-7 animate-fade-in" key={activeTab}>

                        {/* ── Profile Tab ── */}
                        {activeTab === 'profile' && (
                            <>
                                {sectionTitle(
                                    'Profile Information',
                                    <Button
                                        variant={isEditing ? 'secondary' : 'outline'}
                                        size="sm"
                                        onClick={() => setIsEditing(!isEditing)}
                                        leftIcon={isEditing ? undefined : <FaEdit className="h-3.5 w-3.5" />}
                                    >
                                        {isEditing ? 'Cancel' : 'Edit'}
                                    </Button>,
                                    isEditing ? 'Update your details, then save.' : 'Your contact and delivery details, used to pre-fill checkout.',
                                )}

                                <form onSubmit={handleSubmit(onSubmitProfile)} className="space-y-5 max-w-2xl" noValidate>
                                    <Field label="Full Name" error={errors.fullName?.message}>
                                        {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="text" autoComplete="name" disabled={!isEditing} {...register('fullName')} />}
                                    </Field>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <Field label="Phone Number" hint="Phone number cannot be changed">
                                            {(f) => <Input id={f.id} aria-describedby={f.describedBy} type="tel" disabled {...register('phone')} />}
                                        </Field>
                                        <Field label="Email (Optional)" error={errors.email?.message}>
                                            {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="email" autoComplete="email" disabled={!isEditing} {...register('email')} />}
                                        </Field>
                                        <Field label="City">
                                            {(f) => <Input id={f.id} type="text" autoComplete="address-level2" disabled={!isEditing} {...register('city')} />}
                                        </Field>
                                        <Field label="Area">
                                            {(f) => <Input id={f.id} type="text" autoComplete="address-level3" disabled={!isEditing} {...register('area')} />}
                                        </Field>
                                    </div>

                                    <Field label="Address">
                                        {(f) => <Textarea id={f.id} rows={3} autoComplete="street-address" disabled={!isEditing} className="resize-none" {...register('address')} />}
                                    </Field>

                                    {isEditing && (
                                        <Button type="submit" loading={updateProfileMutation.isPending} loadingText="Saving...">
                                            Save Changes
                                        </Button>
                                    )}
                                </form>
                            </>
                        )}

                        {/* ── Orders Tab ── */}
                        {activeTab === 'orders' && (
                            <>
                                {sectionTitle(
                                    'My Orders',
                                    undefined,
                                    // CRIT-02: only orders placed while logged in belong to the account
                                    <>
                                        Orders placed without logging in don&apos;t appear here.{' '}
                                        <Link href="/track-order" className="font-medium text-brand hover:text-brand-strong">
                                            Track a guest order
                                        </Link>
                                    </>,
                                )}

                                {ordersLoading ? (
                                    <div className="space-y-4">
                                        {Array.from({ length: 3 }).map((_, i) => (
                                            <Skeleton key={i} className="h-36 w-full rounded-card" />
                                        ))}
                                    </div>
                                ) : ordersError ? (
                                    <ErrorState
                                        message={<><span className="block font-semibold text-red-600">Could not load orders</span>{getApiErrorMessage(ordersError, 'Please try again.')}</>}
                                        onRetry={() => refetchOrders()}
                                        retrying={ordersFetching}
                                    />
                                ) : orders.length > 0 ? (
                                    <ul className="space-y-4">
                                        {orders.map((order: any) => {
                                            const cancellable = canCancelOrder(order);
                                            const minsLeft = cancellable ? minutesLeft(order) : 0;
                                            const isCancelling =
                                                cancellingId === order._id && cancelOrderMutation.isPending;

                                            return (
                                                <li
                                                    key={order._id}
                                                    className="rounded-card border border-line transition-[box-shadow,border-color] duration-200 hover:border-line-strong hover:shadow-raised"
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-line bg-canvas/50 rounded-t-card">
                                                        <div>
                                                            <h3 className="text-sm font-semibold text-ink font-mono">
                                                                {order.orderNumber}
                                                            </h3>
                                                            <p className="text-xs text-muted mt-0.5">
                                                                Placed on{' '}
                                                                {new Date(order.orderDate || order.createdAt).toLocaleDateString('en-GB', {
                                                                    day: '2-digit', month: 'short', year: 'numeric',
                                                                })}
                                                            </p>
                                                        </div>
                                                        <OrderStatusBadge status={order.status} />
                                                    </div>

                                                    <div className="p-4 sm:p-5">
                                                        {/* Items preview */}
                                                        <div className="flex flex-wrap gap-2 mb-4">
                                                            {order.items?.slice(0, 3).map((item: any, idx: number) => (
                                                                <div key={idx} className="flex items-center gap-2 rounded-control bg-canvas px-2.5 py-1.5 text-xs text-ink">
                                                                    {item.productImage && (
                                                                        <Image
                                                                            src={item.productImage}
                                                                            alt={item.productName || ''}
                                                                            width={24}
                                                                            height={24}
                                                                            className="rounded object-cover"
                                                                        />
                                                                    )}
                                                                    <span className="line-clamp-1 max-w-[140px]">{item.productName}</span>
                                                                    <span className="text-muted">×{item.quantity}</span>
                                                                </div>
                                                            ))}
                                                            {order.items?.length > 3 && (
                                                                <span className="text-xs text-muted self-center">
                                                                    +{order.items.length - 3} more
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                                                            <dl className="flex gap-6">
                                                                <div>
                                                                    <dt className="text-xs text-muted mb-0.5">Total</dt>
                                                                    <dd className="text-base font-semibold text-ink tabular-nums">৳{order.total}</dd>
                                                                    {order.tax > 0 && (
                                                                        <dd className="text-xs text-muted">incl. ৳{order.tax} tax</dd>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <dt className="text-xs text-muted mb-0.5">Items</dt>
                                                                    <dd className="text-base font-semibold text-ink">{order.items?.length}</dd>
                                                                </div>
                                                                <div>
                                                                    <dt className="text-xs text-muted mb-0.5">Payment</dt>
                                                                    <dd className="text-base font-semibold text-ink">COD</dd>
                                                                </div>
                                                            </dl>

                                                            {cancellable && (
                                                                <div className="flex flex-col sm:items-end gap-1">
                                                                    <Button
                                                                        variant="secondary"
                                                                        size="sm"
                                                                        className="text-red-600 hover:text-red-700 hover:border-red-200 hover:bg-red-50"
                                                                        onClick={() => setCancelConfirmId(order._id)}
                                                                        disabled={isCancelling}
                                                                        leftIcon={<FaTimesCircle className="w-3.5 h-3.5" />}
                                                                    >
                                                                        Cancel Order
                                                                    </Button>
                                                                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                                                                        <FaClock className="h-3 w-3" /> Window closes in {minsLeft} min
                                                                    </span>
                                                                </div>
                                                            )}

                                                            {order.status === 'cancelled' && order.cancelledAt && (
                                                                <p className="text-xs text-red-600">
                                                                    Cancelled on {new Date(order.cancelledAt).toLocaleDateString('en-GB')}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                ) : (
                                    <EmptyState
                                        icon={<FaBox />}
                                        title="No orders yet"
                                        description="When you place your first order it will appear here."
                                        action={<LinkButton href="/products" size="sm">Browse Products</LinkButton>}
                                    />
                                )}
                            </>
                        )}

                        {/* ── Wishlist Tab ── */}
                        {activeTab === 'wishlist' && (
                            <>
                                {sectionTitle('My Wishlist', undefined, wishlist.length > 0 ? `${wishlist.length} saved item${wishlist.length !== 1 ? 's' : ''}` : undefined)}
                                {wishlistLoading ? (
                                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                                        {Array.from({ length: 3 }).map((_, i) => (
                                            <Skeleton key={i} className="h-64 w-full rounded-card" />
                                        ))}
                                    </div>
                                ) : wishlist.length > 0 ? (
                                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                                        {wishlist.map((product: any) => (
                                            <ProductCard
                                                key={product._id}
                                                id={product._id}
                                                name={product.name}
                                                image={product.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop'}
                                                price={product.price}
                                                originalPrice={product.originalPrice}
                                                stock={product.stock}
                                                isLiked={isLiked(product._id)}
                                                onToggleLike={toggleLike}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <EmptyState
                                        icon={<FaHeart />}
                                        title="Your wishlist is empty"
                                        description="Heart a product to save it here."
                                        action={<LinkButton href="/products" size="sm">Browse Products</LinkButton>}
                                    />
                                )}
                            </>
                        )}

                        {/* ── Password Tab ── */}
                        {activeTab === 'password' && (
                            <>
                                {sectionTitle('Change Password', undefined, PASSWORD_HINT)}
                                <form onSubmit={handleSubmitPassword(onSubmitPassword)} className="space-y-5 max-w-md" noValidate>
                                    {[
                                        { name: 'currentPassword' as const, label: 'Current Password', auto: 'current-password' },
                                        { name: 'newPassword' as const, label: 'New Password', auto: 'new-password' },
                                        { name: 'confirmPassword' as const, label: 'Confirm New Password', auto: 'new-password' },
                                    ].map(({ name, label, auto }) => (
                                        <Field key={name} label={label} error={passwordErrors[name]?.message}>
                                            {(f) => <PasswordInput id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} autoComplete={auto} {...registerPassword(name)} />}
                                        </Field>
                                    ))}
                                    <Button type="submit" loading={passwordSubmitting}>
                                        Change Password
                                    </Button>
                                </form>
                            </>
                        )}
                    </Card>
                </div>
            </Container>

            {/* ── Cancel Confirm Modal ── */}
            <ConfirmDialog
                open={!!cancelConfirmId}
                onClose={() => setCancelConfirmId(null)}
                onConfirm={() => cancelConfirmId && handleCancelOrder(cancelConfirmId)}
                title="Cancel Order?"
                description="Are you sure you want to cancel this order? This action cannot be undone."
                confirmLabel="Yes, Cancel"
                cancelLabel="Keep Order"
                loading={cancelOrderMutation.isPending}
            />
        </div>
    );
};

export default UserProfile;
