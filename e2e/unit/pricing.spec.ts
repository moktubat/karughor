/**
 * HIGH-09 / HIGH-10 unit tests for the display-side pricing rules (must match
 * karughor-backend/src/services/pricing.ts).
 */
import { test, expect } from '@playwright/test';
import { checkoutBlockReason, priceOrder } from '../../src/lib/pricing';

test('priceOrder matches the backend rounding', () => {
    expect(priceOrder({ subtotal: 1000, deliveryCharge: 70, taxPercentage: 5 })).toEqual({ tax: 50, taxPercentage: 5, total: 1120 });
    expect(priceOrder({ subtotal: 999, deliveryCharge: 120, taxPercentage: 7.5 })).toMatchObject({ tax: 75, total: 1194 });
    expect(priceOrder({ subtotal: 100, deliveryCharge: 70 })).toMatchObject({ tax: 0, total: 170 });
});

test('checkoutBlockReason: COD off, over the maximum, 0 = no limit, settings not loaded yet', () => {
    expect(checkoutBlockReason({ codEnabled: false }, 100)).toMatch(/not taking orders/);
    expect(checkoutBlockReason({ codEnabled: true, maxCodAmount: 1000 }, 1001)).toMatch(/up to ৳1000/);
    expect(checkoutBlockReason({ codEnabled: true, maxCodAmount: 1000 }, 1000)).toBeNull();
    expect(checkoutBlockReason({ codEnabled: true, maxCodAmount: 0 }, 9_999_999)).toBeNull();
    expect(checkoutBlockReason(undefined, 100)).toBeNull();
});
