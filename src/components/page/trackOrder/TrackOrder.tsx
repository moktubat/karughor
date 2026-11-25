'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { MdKeyboardArrowRight } from 'react-icons/md';
import TrackOrderForm from './TrackOrderForm';

// /track-order — guest order tracking page (CRIT-01b). Layout follows the
// single-form pages (ForgotPassword).
const TrackOrder = () => {
    const searchParams = useSearchParams();
    const orderNumber = searchParams.get('orderNumber') || '';

    return (
        <div className="bg-white w-full min-h-screen flex items-center justify-center py-12 px-4">
            <div className="max-w-120 w-full">
                <nav className="flex items-center gap-2 text-sm font-medium text-[#818B9C] flex-wrap mb-8">
                    <Link href="/" className="text-[#C85A3A] hover:underline">Home</Link>
                    <MdKeyboardArrowRight />
                    <span className="text-[#0B0F0E] font-semibold">Track Order</span>
                </nav>

                <div className="bg-white border border-[#E4E9EE] rounded-lg p-8 md:p-10">
                    <h1 className="text-3xl font-semibold text-[#0B0F0E] mb-4 text-center">Track Your Order</h1>
                    <p className="text-center text-[#818B9C] mb-8 text-sm">
                        Enter your order number and the phone number you used at checkout.
                    </p>
                    <TrackOrderForm defaultOrderNumber={orderNumber} />
                </div>
            </div>
        </div>
    );
};

export default TrackOrder;
