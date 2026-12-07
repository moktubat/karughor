'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/apiError';
import { Alert, Button, Field, Input, OrderStatusBadge, cn } from '@/components/ui';

// Guest order tracking (CRIT-01b). The server needs BOTH the order number and
// the phone used at checkout, and returns a reduced view with no personal data.

const trackSchema = z.object({
    orderNumber: z
        .string()
        .trim()
        .min(1, 'Order number is required')
        // 4+ digits: the earliest orders are ORD-0001…ORD-0004.
        .regex(/^ORD-\d{4,10}$/i, 'Use the format ORD-00012'),
    phone: z
        .string()
        .trim()
        .min(1, 'Phone number is required')
        .regex(/^[0-9+\-\s()]+$/, 'Invalid phone format')
        .min(10, 'Must be at least 10 digits'),
});

type TrackForm = z.infer<typeof trackSchema>;

type TrackedOrder = {
    orderNumber: string;
    status: string;
    placedAt: string;
    statusHistory: { status: string; timestamp: string }[];
    items: { productName: string; quantity: number; price: number; subtotal: number }[];
    subtotal: number;
    deliveryCharge: number;
    tax?: number;
    discount: number;
    total: number;
    paymentMethod: string;
};

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const TrackOrderForm = ({ defaultOrderNumber = '' }: { defaultOrderNumber?: string }) => {
    const [order, setOrder] = useState<TrackedOrder | null>(null);
    const [error, setError] = useState('');

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<TrackForm>({
        resolver: zodResolver(trackSchema),
        defaultValues: { orderNumber: defaultOrderNumber, phone: '' },
    });

    const onSubmit = async (data: TrackForm) => {
        setError('');
        setOrder(null);
        try {
            const res = await api.post('/orders/track', data);
            setOrder(res.data.data.order);
        } catch (err) {
            setError(getApiErrorMessage(err, 'Something went wrong. Please try again.'));
        }
    };

    return (
        <div className="text-left">
            {error && <Alert tone="danger" role="alert" className="mb-5">{error}</Alert>}

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
                <Field label="Order Number" htmlFor="track-order-number" error={errors.orderNumber?.message}>
                    {(f) => (
                        <Input
                            id={f.id}
                            aria-describedby={f.describedBy}
                            invalid={f.invalid}
                            type="text"
                            placeholder="ORD-00012"
                            autoComplete="off"
                            className="font-mono uppercase placeholder:normal-case"
                            {...register('orderNumber')}
                        />
                    )}
                </Field>

                <Field label="Phone Number" htmlFor="track-phone" error={errors.phone?.message} hint="The number you used at checkout">
                    {(f) => (
                        <Input
                            id={f.id}
                            aria-describedby={f.describedBy}
                            invalid={f.invalid}
                            type="tel"
                            inputMode="tel"
                            placeholder="01XXXXXXXXX"
                            autoComplete="tel"
                            {...register('phone')}
                        />
                    )}
                </Field>

                <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingText="Tracking…">
                    Track Order
                </Button>
            </form>

            {order && (
                <section aria-label="Order status" className="mt-8 rounded-card border border-line overflow-hidden animate-fade-in">
                    <div className="flex items-center justify-between gap-3 p-5 bg-canvas/60 border-b border-line">
                        <div className="min-w-0">
                            <h2 className="text-base font-semibold text-ink font-mono">{order.orderNumber}</h2>
                            <p className="text-sm text-muted">Placed on {formatDate(order.placedAt)}</p>
                        </div>
                        <OrderStatusBadge status={order.status} />
                    </div>

                    <div className="p-5 space-y-5">
                        {/* Timeline */}
                        <ol className="relative space-y-4">
                            {order.statusHistory.map((h, i) => {
                                const isLast = i === order.statusHistory.length - 1;
                                return (
                                    <li key={i} className="relative flex gap-3 pl-0.5">
                                        {!isLast && <span aria-hidden className="absolute left-[7px] top-4 h-full w-px bg-line" />}
                                        <span
                                            aria-hidden
                                            className={cn(
                                                'relative mt-1 h-3.5 w-3.5 shrink-0 rounded-full ring-4',
                                                isLast ? 'bg-brand ring-brand-soft' : 'bg-line-strong ring-surface',
                                            )}
                                        />
                                        <p className="text-sm">
                                            <span className="font-medium text-ink">{label(h.status)}</span>
                                            <span className="text-muted"> — {formatDate(h.timestamp)}</span>
                                        </p>
                                    </li>
                                );
                            })}
                        </ol>

                        <ul className="divide-y divide-line border-y border-line text-sm">
                            {order.items.map((item, i) => (
                                <li key={i} className="flex justify-between gap-3 py-2.5">
                                    <span className="text-ink">{item.productName} × {item.quantity}</span>
                                    <span className="text-ink font-medium tabular-nums">৳{item.subtotal}</span>
                                </li>
                            ))}
                        </ul>

                        <dl className="space-y-1.5 text-sm">
                            <div className="flex justify-between text-muted"><dt>Subtotal</dt><dd className="tabular-nums">৳{order.subtotal}</dd></div>
                            <div className="flex justify-between text-muted"><dt>Delivery</dt><dd className="tabular-nums">৳{order.deliveryCharge}</dd></div>
                            {(order.tax ?? 0) > 0 && (
                                <div className="flex justify-between text-muted"><dt>Tax</dt><dd className="tabular-nums">৳{order.tax}</dd></div>
                            )}
                            {order.discount > 0 && (
                                <div className="flex justify-between text-muted"><dt>Discount</dt><dd className="tabular-nums">−৳{order.discount}</dd></div>
                            )}
                            <div className="flex justify-between pt-2 border-t border-line font-semibold text-ink">
                                <dt>Total ({order.paymentMethod === 'COD' ? 'cash on delivery' : order.paymentMethod})</dt>
                                <dd className="tabular-nums text-brand">৳{order.total}</dd>
                            </div>
                        </dl>
                    </div>
                </section>
            )}
        </div>
    );
};

export default TrackOrderForm;
