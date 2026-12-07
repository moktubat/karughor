'use client';

import { useSearchParams } from 'next/navigation';
import { FaTruck } from 'react-icons/fa';
import { Breadcrumbs } from '@/components/ui';
import TrackOrderForm from './TrackOrderForm';

// /track-order — guest order tracking page (CRIT-01b). Layout follows the
// single-form pages (ForgotPassword).
const TrackOrder = () => {
    const searchParams = useSearchParams();
    const orderNumber = searchParams.get('orderNumber') || '';

    return (
        <div className="bg-canvas w-full min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
            <div className="max-w-md w-full">
                <Breadcrumbs className="mb-6" items={[{ label: 'Home', href: '/' }, { label: 'Track Order' }]} />

                <div className="bg-surface border border-line rounded-dialog p-6 sm:p-8 shadow-raised animate-page-in">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-card bg-brand-soft text-brand">
                        <FaTruck className="h-5 w-5" />
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight text-ink text-center">Track Your Order</h1>
                    <p className="mt-2 mb-6 text-center text-sm text-muted">
                        Enter your order number and the phone number you used at checkout.
                    </p>
                    <TrackOrderForm defaultOrderNumber={orderNumber} />
                </div>
            </div>
        </div>
    );
};

export default TrackOrder;
