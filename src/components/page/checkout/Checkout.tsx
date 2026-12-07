'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { FaShoppingBag, FaMoneyBillWave, FaLock } from 'react-icons/fa';
import Image from 'next/image';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/apiError';
import { checkoutBlockReason, priceOrder } from '@/lib/pricing';
import {
    Alert, Breadcrumbs, Button, Card, Container, EmptyState, Field, Input, LinkButton, Select, Textarea,
} from '@/components/ui';

// ─── Schema ───────────────────────────────────────────────────────────────────

const checkoutSchema = z.object({
    fullName: z.string().min(1, 'Name is required'),
    phone: z
        .string()
        .min(1, 'Phone is required')
        .refine((val) => {
            const stripped = val.replace(/^(\+?880)/, '');
            return /^01[3-9]\d{8}$/.test(stripped);
        }, 'Enter a valid BD number (e.g. 01712345678)'),
    email: z.string().email('Invalid email').optional().or(z.literal('')),
    deliveryLocation: z.enum(['inside_dhaka', 'outside_dhaka']),
    city: z.string().min(1, 'City is required'),
    area: z.string().min(1, 'Area is required'),
    address: z.string().min(1, 'Address is required'),
    notes: z.string().optional(),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

// ─── Component ────────────────────────────────────────────────────────────────

const Checkout = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { items, clearCart } = useCartStore();
    const { isAuthenticated, user } = useAuthStore();
    const [serverError, setServerError] = useState('');

    const rawDelivery = searchParams.get('delivery');
    const defaultDelivery: 'inside_dhaka' | 'outside_dhaka' =
        rawDelivery === 'inside_dhaka' || rawDelivery === 'outside_dhaka'
            ? rawDelivery
            : 'inside_dhaka';

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<CheckoutForm>({
        resolver: zodResolver(checkoutSchema),
        defaultValues: {
            deliveryLocation: defaultDelivery,
            // Pre-fill from logged-in user profile
            fullName: user?.fullName || '',
            phone: user?.phone || '',
            email: user?.email || '',
            city: user?.address?.city || '',
            area: user?.address?.area || '',
            address: user?.address?.street || '',
        },
    });

    const { data: settingsData, isLoading: settingsLoading } = useQuery({
        queryKey: ['settings'],
        queryFn: async () => {
            const res = await api.get('/settings');
            return res.data.data.settings;
        },
        staleTime: 5 * 60_000,
    });

    const deliveryLocation = watch('deliveryLocation');
    const DELIVERY_CHARGES: Record<string, number> = {
        inside_dhaka: settingsData?.insideDhakaCharge ?? 70,
        outside_dhaka: settingsData?.outsideDhakaCharge ?? 120,
    };
    const deliveryCharge = DELIVERY_CHARGES[deliveryLocation] || 70;
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    // HIGH-10 / HIGH-09: same rules as the server (tax on goods; COD limits).
    const { tax, taxPercentage, total } = priceOrder({ subtotal, deliveryCharge, taxPercentage: settingsData?.taxPercentage });
    const blockReason = checkoutBlockReason(settingsData, total);
    // Until the store settings arrive the tax and COD rules are unknown, so the
    // order buttons wait (if loading fails, the server still enforces them).

    if (items.length === 0) {
        return (
            <Container className="min-h-[70vh] flex flex-col items-center justify-center py-12">
                <h1 className="sr-only">Checkout</h1>
                <EmptyState
                    icon={<FaShoppingBag />}
                    title="Your cart is empty"
                    description="Add a few handcrafted pieces before checking out."
                    action={<LinkButton href="/products">Browse Products</LinkButton>}
                />
            </Container>
        );
    }

    const onSubmit = async (data: CheckoutForm) => {
        setServerError('');
        try {
            const payload = {
                customer: {
                    name: data.fullName,
                    phone: data.phone,
                    email: data.email || '',
                    address: {
                        street: data.address,
                        area: data.area,
                        city: data.city,
                        deliveryLocation: data.deliveryLocation,
                    },
                },
                items: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
                notes: data.notes || '',
            };

            // Use authenticated endpoint when logged in so userId is attached to the order.
            // This makes the order visible in "My Orders" immediately.
            const endpoint = isAuthenticated ? '/orders' : '/orders/guest';
            const res = await api.post(endpoint, payload, { withCredentials: true });

            const orderNumber = res.data?.data?.order?.orderNumber || '';
            clearCart();
            router.push(`/order-success?orderNumber=${orderNumber}`);
        } catch (err: any) {
            setServerError(
                getApiErrorMessage(err, 'Failed to place order. Please try again.')
            );
        }
    };

    const optional = <span className="ml-1 text-xs font-normal text-muted">(Optional)</span>;

    return (
        <div className="bg-canvas w-full min-h-screen py-8 md:py-12">
            <Container>
                <Breadcrumbs className="mb-6" items={[{ label: 'Home', href: '/' }, { label: 'Cart', href: '/cart' }, { label: 'Checkout' }]} />

                <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink mb-6">Checkout</h1>

                <div className="space-y-3 mb-6 empty:hidden">
                    {/* Logged-in notice */}
                    {isAuthenticated && (
                        <Alert tone="success">You are logged in — this order will appear in your profile.</Alert>
                    )}
                    {serverError && <Alert tone="danger" role="alert">{serverError}</Alert>}
                </div>

                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
                        {/* Left — Delivery Info */}
                        <div className="lg:col-span-2 space-y-6">
                            <Card as="section" className="p-5 md:p-7">
                                <h2 className="text-lg font-semibold text-ink">Contact</h2>
                                <p className="mt-0.5 mb-5 text-sm text-muted">We&apos;ll call this number to confirm your order.</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <Field label="Full Name" required error={errors.fullName?.message}>
                                        {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="text" autoComplete="name" placeholder="Your full name" {...register('fullName')} />}
                                    </Field>
                                    <Field label="Phone Number" required error={errors.phone?.message}>
                                        {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" {...register('phone')} />}
                                    </Field>
                                    <Field label={<>Email{optional}</>} error={errors.email?.message} className="md:col-span-2">
                                        {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="email" autoComplete="email" placeholder="your@email.com" {...register('email')} />}
                                    </Field>
                                </div>
                            </Card>

                            <Card as="section" className="p-5 md:p-7">
                                <h2 className="text-lg font-semibold text-ink mb-5">Delivery Information</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <Field label="Delivery Location" required className="md:col-span-2">
                                        {(f) => (
                                            <Select id={f.id} {...register('deliveryLocation')}>
                                                <option value="inside_dhaka">Inside Dhaka — ৳{DELIVERY_CHARGES.inside_dhaka}</option>
                                                <option value="outside_dhaka">Outside Dhaka — ৳{DELIVERY_CHARGES.outside_dhaka}</option>
                                            </Select>
                                        )}
                                    </Field>
                                    <Field label="City" required error={errors.city?.message}>
                                        {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="text" autoComplete="address-level2" placeholder="e.g., Dhaka" {...register('city')} />}
                                    </Field>
                                    <Field label="Area / Thana" required error={errors.area?.message}>
                                        {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="text" autoComplete="address-level3" placeholder="e.g., Dhanmondi" {...register('area')} />}
                                    </Field>
                                    <Field label="Full Address" required error={errors.address?.message} className="md:col-span-2">
                                        {(f) => <Textarea id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} rows={3} autoComplete="street-address" placeholder="House/Flat no., Road, Block..." className="resize-none" {...register('address')} />}
                                    </Field>
                                    <Field label={<>Order Notes{optional}</>} className="md:col-span-2">
                                        {(f) => <Textarea id={f.id} rows={2} placeholder="Any special instructions..." className="resize-none min-h-0" {...register('notes')} />}
                                    </Field>
                                </div>
                            </Card>
                        </div>

                        {/* Right — Order Summary */}
                        <Card as="aside" className="lg:col-span-1 p-5 md:p-6 lg:sticky lg:top-24">
                            <h2 className="text-lg font-semibold text-ink mb-4">Order Summary</h2>

                            <ul className="space-y-3 mb-5 pb-5 border-b border-line max-h-72 overflow-y-auto scroll-thin">
                                {items.map((item) => (
                                    <li key={item.id} className="flex gap-3">
                                        <div className="relative w-14 h-14 bg-canvas rounded-control flex items-center justify-center shrink-0 ring-1 ring-inset ring-line">
                                            <Image src={item.image} alt={item.name} width={44} height={44} className="object-contain" />
                                            <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-ink text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                                                {item.quantity}
                                            </span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-ink line-clamp-2 leading-snug">{item.name}</p>
                                            <p className="text-xs text-muted">Qty: {item.quantity}</p>
                                        </div>
                                        <p className="text-sm font-semibold text-ink tabular-nums shrink-0">৳{item.price * item.quantity}</p>
                                    </li>
                                ))}
                            </ul>

                            <dl className="space-y-2.5 text-sm mb-4">
                                <div className="flex justify-between">
                                    <dt className="text-muted">Subtotal</dt>
                                    <dd className="font-medium text-ink tabular-nums">৳{subtotal}</dd>
                                </div>
                                <div className="flex justify-between">
                                    <dt className="text-muted">Delivery</dt>
                                    <dd className="font-medium text-ink tabular-nums">৳{deliveryCharge}</dd>
                                </div>
                                {tax > 0 && (
                                    <div className="flex justify-between">
                                        <dt className="text-muted">Tax ({taxPercentage}%)</dt>
                                        <dd className="font-medium text-ink tabular-nums">৳{tax}</dd>
                                    </div>
                                )}
                            </dl>

                            <div className="flex justify-between items-baseline py-4 border-t border-line mb-4">
                                <span className="text-base font-semibold text-ink">Total (COD)</span>
                                <span className="text-2xl font-semibold text-brand tabular-nums">৳{total}</span>
                            </div>

                            {/* Payment method */}
                            <div className="flex items-center gap-3 rounded-control border border-brand/30 bg-brand-soft p-3 mb-5">
                                <span className="flex h-9 w-9 items-center justify-center rounded-control bg-surface text-brand shrink-0">
                                    <FaMoneyBillWave className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-sm font-semibold text-ink">Cash on Delivery (COD)</p>
                                    <p className="text-xs text-muted">Pay when your order arrives</p>
                                </div>
                            </div>

                            {blockReason && (
                                <Alert tone="danger" role="alert" className="mb-4">{blockReason}</Alert>
                            )}
                            <Button
                                type="submit"
                                size="lg"
                                fullWidth
                                disabled={isSubmitting || !!blockReason || settingsLoading}
                                loading={isSubmitting}
                                loadingText="Placing Order…"
                            >
                                Place Order
                            </Button>

                            <p className="flex items-center justify-center gap-1.5 text-xs text-center text-muted mt-3">
                                <FaLock className="h-3 w-3" />
                                By placing your order you agree to our terms and conditions
                            </p>
                        </Card>
                    </div>
                </form>
            </Container>
        </div>
    );
};

export default Checkout;
