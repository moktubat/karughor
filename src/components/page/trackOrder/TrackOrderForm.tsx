'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FaPhone, FaReceipt, FaSpinner } from 'react-icons/fa';
import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/apiError';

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

// Same badge colours as the customer's "My Orders" list (UserProfile).
const STATUS_BADGES: Record<string, string> = {
    new: 'bg-blue-100 text-blue-700',
    confirmed: 'bg-yellow-100 text-yellow-700',
    shipped: 'bg-purple-100 text-purple-700',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
};

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const inputCls = 'px-4 py-3 border border-[#E4E9EE] rounded-lg text-base focus:outline-none focus:border-[#C85A3A] focus:ring-2 focus:ring-[#C85A3A]/20';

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
            {error && (
                <div role="alert" className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
                <div className="flex flex-col gap-2">
                    <label htmlFor="track-order-number" className="text-base font-medium text-[#0B0F0E] flex items-center gap-2">
                        <FaReceipt className="text-[#C85A3A]" /> Order Number
                    </label>
                    <input id="track-order-number" type="text" placeholder="ORD-00012" autoComplete="off" {...register('orderNumber')} className={inputCls} />
                    {errors.orderNumber && <span className="text-sm text-red-500">{errors.orderNumber.message}</span>}
                </div>

                <div className="flex flex-col gap-2">
                    <label htmlFor="track-phone" className="text-base font-medium text-[#0B0F0E] flex items-center gap-2">
                        <FaPhone className="text-[#C85A3A]" /> Phone Number
                    </label>
                    <input id="track-phone" type="tel" placeholder="01XXXXXXXXX" autoComplete="tel" {...register('phone')} className={inputCls} />
                    {errors.phone && <span className="text-sm text-red-500">{errors.phone.message}</span>}
                </div>

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full px-8 py-4 bg-[#C85A3A] text-white rounded-lg text-lg font-semibold hover:bg-[#A84830] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
                >
                    {isSubmitting ? <><FaSpinner className="animate-spin" /> Tracking…</> : 'Track Order'}
                </button>
            </form>

            {order && (
                <section aria-label="Order status" className="mt-8 border border-[#E4E9EE] rounded-lg p-6">
                    <div className="flex items-center justify-between gap-3 mb-4">
                        <div>
                            <h2 className="text-base font-semibold text-[#0B0F0E]">{order.orderNumber}</h2>
                            <p className="text-sm text-[#818B9C]">Placed on {formatDate(order.placedAt)}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${STATUS_BADGES[order.status] || STATUS_BADGES.new}`}>
                            {label(order.status)}
                        </span>
                    </div>

                    <ul className="text-sm text-[#818B9C] space-y-1 mb-4">
                        {order.statusHistory.map((h, i) => (
                            <li key={i}>
                                <span className="font-medium text-[#0B0F0E]">{label(h.status)}</span> — {formatDate(h.timestamp)}
                            </li>
                        ))}
                    </ul>

                    <ul className="divide-y divide-[#E4E9EE] border-t border-[#E4E9EE] text-sm">
                        {order.items.map((item, i) => (
                            <li key={i} className="flex justify-between py-2">
                                <span className="text-[#0B0F0E]">{item.productName} × {item.quantity}</span>
                                <span className="text-[#0B0F0E]">৳{item.subtotal}</span>
                            </li>
                        ))}
                    </ul>

                    <div className="border-t border-[#E4E9EE] pt-3 space-y-1 text-sm">
                        <div className="flex justify-between text-[#818B9C]"><span>Subtotal</span><span>৳{order.subtotal}</span></div>
                        <div className="flex justify-between text-[#818B9C]"><span>Delivery</span><span>৳{order.deliveryCharge}</span></div>
                        {(order.tax ?? 0) > 0 && (
                            <div className="flex justify-between text-[#818B9C]"><span>Tax</span><span>৳{order.tax}</span></div>
                        )}
                        {order.discount > 0 && (
                            <div className="flex justify-between text-[#818B9C]"><span>Discount</span><span>−৳{order.discount}</span></div>
                        )}
                        <div className="flex justify-between font-semibold text-[#0B0F0E]"><span>Total ({order.paymentMethod === 'COD' ? 'cash on delivery' : order.paymentMethod})</span><span>৳{order.total}</span></div>
                    </div>
                </section>
            )}
        </div>
    );
};

export default TrackOrderForm;
