'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FaTrash, FaShoppingBag, FaTruck } from 'react-icons/fa';
import { useCartStore } from '@/store/cartStore';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import api from '@/lib/api';
import { checkoutBlockReason, priceOrder } from '@/lib/pricing';
import {
    Alert, Breadcrumbs, Button, Card, Container, EmptyState, IconButton, LinkButton, QuantityStepper, cn,
} from '@/components/ui';


const Cart = () => {
    const router = useRouter();
    const { items, removeItem, updateQuantity } = useCartStore();
    const [deliveryOption, setDeliveryOption] = useState('inside_dhaka');

    const { data: settingsData, isLoading: settingsLoading } = useQuery({
        queryKey: ['settings'],
        queryFn: async () => {
            const res = await api.get('/settings');
            return res.data.data.settings;
        },
        staleTime: 5 * 60_000,
    });

    const DELIVERY_OPTIONS = [
        { value: 'inside_dhaka', label: 'Inside Dhaka', charge: settingsData?.insideDhakaCharge ?? 70 },
        { value: 'outside_dhaka', label: 'Outside Dhaka', charge: settingsData?.outsideDhakaCharge ?? 120 },
    ];

    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const deliveryCharge = DELIVERY_OPTIONS.find(o => o.value === deliveryOption)?.charge || 0;
    // HIGH-10 / HIGH-09: same rules as the server (tax on goods; COD limits).
    const { tax, taxPercentage, total } = priceOrder({ subtotal, deliveryCharge, taxPercentage: settingsData?.taxPercentage });
    const blockReason = checkoutBlockReason(settingsData, total);
    // Until the store settings arrive the tax and COD rules are unknown, so the
    // order buttons wait (if loading fails, the server still enforces them).
    const itemCount = items.reduce((n, i) => n + i.quantity, 0);

    if (items.length === 0) {
        return (
            <div className="bg-canvas w-full min-h-screen py-8 md:py-12">
                <Container>
                    <Breadcrumbs className="mb-6" items={[{ label: 'Home', href: '/' }, { label: 'Cart' }]} />
                    <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink mb-6">Shopping Cart</h1>
                    <Card className="py-10">
                        <EmptyState
                            icon={<FaShoppingBag />}
                            title="Your cart is empty"
                            description="Looks like you haven't added anything yet."
                            action={<LinkButton href="/products">Browse Products</LinkButton>}
                        />
                    </Card>
                </Container>
            </div>
        );
    }

    return (
        <div className="bg-canvas w-full min-h-screen py-8 md:py-12">
            <Container>
                <Breadcrumbs className="mb-6" items={[{ label: 'Home', href: '/' }, { label: 'Cart' }]} />

                <div className="flex items-baseline justify-between gap-4 mb-6">
                    <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink">Shopping Cart</h1>
                    <p className="text-sm text-muted">{itemCount} item{itemCount !== 1 ? 's' : ''}</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
                    {/* Left — Cart Items */}
                    <div className="lg:col-span-2 space-y-6">
                        <Card as="section">
                            <h2 className="px-5 pt-5 pb-3 text-base font-semibold text-ink">
                                Selected Products ({items.length})
                            </h2>
                            <ul className="divide-y divide-line">
                                {items.map((item) => (
                                    <li key={item.id} className="flex gap-4 p-4 sm:p-5">
                                        <div className="w-20 h-20 sm:w-24 sm:h-24 bg-canvas rounded-control flex items-center justify-center shrink-0 ring-1 ring-inset ring-line">
                                            <Image src={item.image} alt={item.name} width={72} height={72} className="object-contain" />
                                        </div>
                                        <div className="flex-1 min-w-0 flex flex-col">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <h3 className="text-sm sm:text-base font-medium text-ink line-clamp-2 leading-snug">{item.name}</h3>
                                                    <p className="mt-1 text-sm">
                                                        <span className="font-semibold text-ink tabular-nums">৳{item.price}</span>
                                                        {item.originalPrice && <span className="ml-2 text-muted line-through tabular-nums">৳{item.originalPrice}</span>}
                                                    </p>
                                                </div>
                                                <IconButton label="Remove item" tone="danger" size="sm" onClick={() => removeItem(item.id)} className="-mr-1.5 -mt-1">
                                                    <FaTrash className="w-3.5 h-3.5" />
                                                </IconButton>
                                            </div>
                                            <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                                                <QuantityStepper size="sm" value={item.quantity} onChange={(q) => updateQuantity(item.id, q)} />
                                                <p className="text-base font-semibold text-ink tabular-nums">৳{item.price * item.quantity}</p>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </Card>

                        <Card as="section" className="p-5">
                            <fieldset>
                                <legend className="flex items-center gap-2 text-base font-semibold text-ink mb-3">
                                    <FaTruck className="h-4 w-4 text-subtle" /> Delivery Location
                                </legend>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {DELIVERY_OPTIONS.map((opt) => {
                                        const checked = deliveryOption === opt.value;
                                        return (
                                            <label
                                                key={opt.value}
                                                className={cn(
                                                    'flex items-center gap-3 rounded-control border p-4 cursor-pointer transition-colors duration-150',
                                                    checked ? 'border-brand bg-brand-soft ring-1 ring-brand' : 'border-line hover:border-line-strong',
                                                )}
                                            >
                                                <input
                                                    type="radio"
                                                    name="delivery"
                                                    value={opt.value}
                                                    checked={checked}
                                                    onChange={(e) => setDeliveryOption(e.target.value)}
                                                    className="h-4 w-4 accent-brand"
                                                />
                                                <span className="flex-1 text-sm font-medium text-ink">{opt.label}</span>
                                                <span className="text-sm font-semibold text-ink tabular-nums">৳{opt.charge}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </fieldset>
                        </Card>
                    </div>

                    {/* Right — Summary */}
                    <Card as="aside" className="lg:col-span-1 p-5 md:p-6 lg:sticky lg:top-24">
                        <h2 className="text-lg font-semibold text-ink mb-4">Order Summary</h2>
                        <ul className="space-y-2 mb-4 text-sm">
                            {items.map((item) => (
                                <li key={item.id} className="flex justify-between gap-3 text-muted">
                                    <span className="line-clamp-1 flex-1">{item.name} ×{item.quantity}</span>
                                    <span className="font-medium text-ink shrink-0 tabular-nums">৳{item.price * item.quantity}</span>
                                </li>
                            ))}
                        </ul>
                        <dl className="space-y-2.5 py-4 border-t border-line text-sm">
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
                            <span className="text-base font-semibold text-ink">Total</span>
                            <span className="text-2xl font-semibold text-brand tabular-nums">৳{total}</span>
                        </div>
                        {blockReason && (
                            <Alert tone="danger" role="alert" className="mb-4">{blockReason}</Alert>
                        )}
                        <Button
                            size="lg"
                            fullWidth
                            onClick={() => router.push(`/checkout?delivery=${deliveryOption}`)}
                            disabled={!!blockReason || settingsLoading}
                        >
                            Proceed to Checkout
                        </Button>
                        <Link
                            href="/products"
                            className="mt-3 flex h-11 items-center justify-center rounded-control text-sm font-medium text-ink-soft hover:text-brand transition-colors"
                        >
                            Continue Shopping
                        </Link>
                    </Card>
                </div>
            </Container>
        </div>
    );
};

export default Cart;
