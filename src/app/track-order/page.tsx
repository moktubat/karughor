import { Suspense } from "react";
import TrackOrder from "@/components/page/trackOrder/TrackOrder";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: 'Track Order — Karughor',
    description: 'Check the status of your Karughor order with your order number and phone number.',
    robots: { index: false },
};

export default function Page() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <TrackOrder />
        </Suspense>
    );
}
