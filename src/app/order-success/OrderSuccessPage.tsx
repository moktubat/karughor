'use client';

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { FaCheck, FaHome, FaShoppingBag, FaCopy, FaPhoneAlt, FaBoxOpen, FaTruck, FaMoneyBillWave } from 'react-icons/fa';
import { useToast } from '@/providers/ToastProvider';
import { Card, Container, LinkButton } from '@/components/ui';

const NEXT_STEPS = [
    { icon: FaPhoneAlt, text: <>We&apos;ll confirm your order via phone call</> },
    { icon: FaBoxOpen, text: 'Your order will be packed and dispatched' },
    { icon: FaTruck, text: 'Delivery within 3–5 business days' },
    { icon: FaMoneyBillWave, text: 'Pay cash on delivery' },
];

const OrderSuccessPage = () => {
    const searchParams = useSearchParams();
    const orderNumber = searchParams.get('orderNumber') || '';

    const { showSuccess, showError } = useToast();

    const handleCopy = async () => {
        if (!orderNumber) return;

        try {
            await navigator.clipboard.writeText(orderNumber);
            showSuccess('Order number copied!');
        } catch {
            showError('Failed to copy order number');
        }
    };

    return (
        <div className="bg-canvas w-full min-h-screen flex items-center py-12 md:py-16">
            <Container className="w-full">
                <Card className="max-w-lg mx-auto p-6 sm:p-10 text-center animate-page-in">
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/50">
                        <FaCheck className="h-7 w-7 text-emerald-600" />
                    </div>

                    <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink mb-2">Order Placed!</h1>
                    <p className="text-muted text-[15px]">
                        Thank you for shopping with Karughor. Your order has been received.
                    </p>

                    {orderNumber && (
                        <div className="mt-6 rounded-card border border-line bg-canvas/60 p-4">
                            <p className="text-xs font-medium uppercase tracking-wide text-muted">Order number</p>
                            <div className="mt-1 flex items-center justify-center gap-2">
                                <span className="text-lg font-semibold text-ink font-mono">{orderNumber}</span>
                                <button
                                    type="button"
                                    title="Copy order number"
                                    aria-label="Copy order number"
                                    onClick={handleCopy}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-control text-muted hover:bg-surface hover:text-brand transition-colors"
                                >
                                    <FaCopy className="h-3.5 w-3.5" />
                                </button>
                            </div>
                            {/* Track later (CRIT-01b): order number + phone, no login needed */}
                            <p className="mt-2 text-sm text-muted">
                                Save your order number to{' '}
                                <Link href={`/track-order?orderNumber=${encodeURIComponent(orderNumber)}`} className="font-medium text-brand hover:text-brand-strong underline-offset-2 hover:underline">
                                    track this order
                                </Link>
                                {' '}anytime.
                            </p>
                        </div>
                    )}

                    {/* What happens next */}
                    <div className="mt-6 text-left">
                        <p className="text-sm font-semibold text-ink mb-3">What happens next?</p>
                        <ol className="space-y-3">
                            {NEXT_STEPS.map(({ icon: Icon, text }, i) => (
                                <li key={i} className="flex items-center gap-3 text-sm text-ink-soft">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                                        <Icon className="h-3.5 w-3.5" />
                                    </span>
                                    {text}
                                </li>
                            ))}
                        </ol>
                    </div>

                    {/* Actions */}
                    <div className="mt-8 flex flex-col-reverse sm:flex-row gap-3 justify-center">
                        <LinkButton href="/" variant="secondary" leftIcon={<FaHome className="h-3.5 w-3.5" />}>Go Home</LinkButton>
                        <LinkButton href="/products" leftIcon={<FaShoppingBag className="h-3.5 w-3.5" />}>Shop More</LinkButton>
                    </div>
                </Card>
            </Container>
        </div>
    );
};

export default OrderSuccessPage;
