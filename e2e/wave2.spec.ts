/**
 * Wave 2 smoke flows: returns with the admin's restock choice (LOW-14),
 * server-driven status buttons (HIGH-05), COD off = store closed (HIGH-09),
 * tax shown and charged identically (HIGH-10).
 */
import { test, expect, getProducts, adminToken, nextPhone, E2E_ADMIN } from './fixtures';
import type { APIRequestContext, Page } from '@playwright/test';

async function guestOrder(api: APIRequestContext, productId: string, quantity = 1) {
    const res = await api.post('orders/guest', {
        data: {
            customer: { name: 'Wave Two', phone: nextPhone(), email: '', address: { street: 's', area: 'a', city: 'Dhaka', deliveryLocation: 'inside_dhaka' } },
            items: [{ productId, quantity }],
        },
    });
    expect(res.status()).toBe(201);
    return (await res.json()).data.order as { _id: string; orderNumber: string; total: number; tax: number };
}

async function setStatus(api: APIRequestContext, token: string, id: string, status: string) {
    const r = await api.patch(`orders/admin/${id}/status`, { headers: { Authorization: `Bearer ${token}` }, data: { status } });
    expect(r.status(), status).toBe(200);
}

async function settings(api: APIRequestContext, token: string, data: Record<string, unknown>) {
    const r = await api.put('settings', { headers: { Authorization: `Bearer ${token}` }, data });
    expect(r.status()).toBe(200);
}

async function adminLogin(page: Page) {
    await page.goto('/admin/login');
    await page.getByPlaceholder('admin@karughor.com').fill(E2E_ADMIN.email);
    await page.getByPlaceholder('Enter your password').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: /Sign In|Login|Log in/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard/);
}

async function openOrder(page: Page, orderNumber: string) {
    await page.goto('/admin/orders');
    await page.getByRole('row').filter({ hasText: orderNumber }).getByTitle('View details').click();
    await expect(page.getByRole('heading', { name: 'Update Status' })).toBeVisible();
}

const stockOf = async (api: APIRequestContext, id: string) => (await getProducts(api)).find((p) => p._id === id)!.stock;

test('admin: a shipped order offers only Delivered / Returned; return with restock puts stock back once', async ({ page, api }) => {
    const token = await adminToken(api);
    const [product] = await getProducts(api);
    const order = await guestOrder(api, product._id);
    await setStatus(api, token, order._id, 'confirmed');
    await setStatus(api, token, order._id, 'shipped');
    const before = await stockOf(api, product._id);

    await adminLogin(page);
    await openOrder(page, order.orderNumber);
    await expect(page.getByRole('button', { name: 'Delivered', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirmed', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Cancelled', exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: 'Returned (restock items)' }).click();
    await expect.poll(() => stockOf(api, product._id)).toBe(before + 1);

    // Final: no further actions, no second restock.
    await openOrder(page, order.orderNumber);
    await expect(page.getByText('its status can no longer change')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Restore stock' })).toHaveCount(0);
});

test('admin: return without restock, then "Restore stock" once', async ({ page, api }) => {
    const token = await adminToken(api);
    const [, product] = await getProducts(api);
    const order = await guestOrder(api, product._id);
    for (const s of ['confirmed', 'shipped', 'delivered']) await setStatus(api, token, order._id, s);
    const before = await stockOf(api, product._id);

    await adminLogin(page);
    await openOrder(page, order.orderNumber);
    await page.getByRole('button', { name: 'Returned (no restock)' }).click();
    await expect.poll(async () => {
        const r = await api.get(`orders/admin/all?search=${order.orderNumber}`, { headers: { Authorization: `Bearer ${token}` } });
        return (await r.json()).data.orders[0].status;
    }).toBe('returned');
    expect(await stockOf(api, product._id)).toBe(before);

    await openOrder(page, order.orderNumber);
    await page.getByRole('button', { name: 'Restore stock' }).click();
    await expect.poll(() => stockOf(api, product._id)).toBe(before + 1);
    await openOrder(page, order.orderNumber);
    await expect(page.getByRole('button', { name: 'Restore stock' })).toHaveCount(0);
});

test('shop: COD off closes the store in the cart and at checkout, and the server agrees', async ({ page, api }) => {
    const token = await adminToken(api);
    const [product] = await getProducts(api);
    await settings(api, token, { codEnabled: false });
    try {
        await page.goto(`/products/${product._id}`);
        await page.getByRole('button', { name: /Add to Cart/ }).click();
        await page.goto('/cart');
        await expect(page.getByRole('alert').filter({ hasText: 'not taking orders' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Proceed to Checkout' })).toBeDisabled();
        await page.goto('/checkout');
        await expect(page.getByRole('button', { name: 'Place Order' })).toBeDisabled();
        const direct = await api.post('orders/guest', {
            data: { customer: { name: 'x', phone: nextPhone(), address: { street: 's', area: 'a', city: 'c', deliveryLocation: 'inside_dhaka' } }, items: [{ productId: product._id, quantity: 1 }] },
        });
        expect(direct.status()).toBe(409);
    } finally {
        await settings(api, token, { codEnabled: true });
    }
});

test('shop: tax is shown in cart and checkout and matches what the server charges', async ({ page, api }) => {
    const token = await adminToken(api);
    const products = await getProducts(api);
    const product = products.find((p) => p.price === 800) ?? products[1];
    await settings(api, token, { taxPercentage: 10 });
    try {
        await page.goto(`/products/${product._id}`);
        await page.getByRole('button', { name: /Add to Cart/ }).click();
        await page.goto('/cart');
        const tax = Math.round(product.price * 0.1);
        await expect(page.getByText('Tax (10%)')).toBeVisible();
        await expect(page.getByText(`৳${product.price + 70 + tax}`).first()).toBeVisible();

        await page.getByRole('button', { name: 'Proceed to Checkout' }).click();
        await page.getByPlaceholder('Your full name').fill('Tax Payer');
        await page.getByPlaceholder('01XXXXXXXXX').fill(nextPhone());
        await page.getByPlaceholder('e.g., Dhaka').fill('Dhaka');
        await page.getByPlaceholder('e.g., Dhanmondi').fill('Gulshan');
        await page.getByPlaceholder('House/Flat no., Road, Block...').fill('Road 1');
        await expect(page.getByText(`৳${product.price + 70 + tax}`).first()).toBeVisible();
        await page.getByRole('button', { name: 'Place Order' }).click();
        await expect(page).toHaveURL(/order-success/);
        const orderNumber = new URL(page.url()).searchParams.get('orderNumber');
        const r = await api.get(`orders/admin/all?search=${orderNumber}`, { headers: { Authorization: `Bearer ${token}` } });
        expect((await r.json()).data.orders[0]).toMatchObject({ tax, total: product.price + 70 + tax });
    } finally {
        await settings(api, token, { taxPercentage: 0 });
    }
});

