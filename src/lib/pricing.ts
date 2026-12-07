/**
 * Display-side copy of the backend pricing rules
 * (karughor-backend/src/services/pricing.ts). The server always recalculates
 * the real total; this only lets the cart and checkout show the same numbers.
 *
 * - Tax is a percentage of the goods subtotal (delivery is not taxed),
 *   rounded to the nearest whole taka.
 */
export function priceOrder(input: { subtotal: number; deliveryCharge: number; taxPercentage?: number }) {
    const taxPercentage = Math.min(Math.max(input.taxPercentage ?? 0, 0), 100);
    const tax = Math.round((input.subtotal * taxPercentage) / 100);
    return { tax, taxPercentage, total: input.subtotal + input.deliveryCharge + tax };
}

export type StoreSettings = {
    codEnabled?: boolean;
    maxCodAmount?: number;
    insideDhakaCharge?: number;
    outsideDhakaCharge?: number;
    taxPercentage?: number;
};

/**
 * Why checkout is not possible right now, or null. Mirrors the backend:
 * COD off = store closed (D-8); maxCodAmount 0 = no limit.
 */
export function checkoutBlockReason(settings: StoreSettings | undefined, total: number): string | null {
    if (!settings) return null;
    if (settings.codEnabled === false) return 'We are not taking orders right now. Please try again later.';
    const max = settings.maxCodAmount ?? 0;
    if (max > 0 && total > max) return `Cash on delivery is available for orders up to ৳${max}. Please reduce your order.`;
    return null;
}
