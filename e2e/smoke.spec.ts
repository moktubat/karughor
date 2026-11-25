/**
 * QA-01 smoke flows. All data is synthetic and lives in the e2e backend's
 * in-memory database.
 */
import { test, expect, getProducts, adminToken, nextPhone, E2E_ADMIN } from './fixtures';

async function addToCartAndCheckout(page: import('@playwright/test').Page, productId: string, customer: { name: string; phone: string }) {
    await page.goto(`/products/${productId}`);
    await page.getByRole('button', { name: /Add to Cart/ }).click();
    await expect(page.getByRole('button', { name: /Added!/ })).toBeVisible();
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Proceed to Checkout' }).click();
    await expect(page).toHaveURL(/\/checkout/);

    await page.getByPlaceholder('Your full name').fill(customer.name);
    await page.getByPlaceholder('01XXXXXXXXX').fill(customer.phone);
    await page.getByPlaceholder('e.g., Dhaka').fill('Dhaka');
    await page.getByPlaceholder('e.g., Dhanmondi').fill('Dhanmondi');
    await page.getByPlaceholder('House/Flat no., Road, Block...').fill('House 1, Road 2');
    await page.getByRole('button', { name: 'Place Order' }).click();

    await expect(page).toHaveURL(/\/order-success\?orderNumber=ORD-\d+/);
    return new URL(page.url()).searchParams.get('orderNumber')!;
}

test('guest: browse → cart → checkout places an order', async ({ page, api }) => {
    const [product] = await getProducts(api);
    const orderNumber = await addToCartAndCheckout(page, product._id, { name: 'Smoke Guest', phone: nextPhone() });
    await expect(page.getByText(orderNumber)).toBeVisible();

    // The order exists on the server with the right item, and stock went down.
    const token = await adminToken(api);
    const res = await api.get(`orders/admin/all?search=${orderNumber}`, { headers: { Authorization: `Bearer ${token}` } });
    const [order] = (await res.json()).data.orders;
    expect(order.items[0].productName).toBe(product.name);
    expect(order.customer.userId ?? null).toBeNull();
    const after = (await getProducts(api)).find((p) => p._id === product._id)!;
    expect(after.stock).toBe(product.stock - 1);
});

test('customer: register → order → My Orders → cancel', async ({ page, api }) => {
    const phone = nextPhone();
    await page.goto('/register');
    await page.getByPlaceholder('Enter your full name').fill('Smoke Customer');
    await page.getByPlaceholder('Enter your phone number').fill(phone);
    await page.getByPlaceholder('Enter your password').fill('SmokePass1');
    await page.getByPlaceholder('Confirm your password').fill('SmokePass1');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/profile/);

    // Log in explicitly so the session does not depend on MED-11 (register keeps no token).
    // The login page redirects to /profile when the store already says "logged in".
    await page.goto('/login');
    const loginForm = page.getByPlaceholder('Enter your phone number');
    const redirected = await Promise.race([
        page.waitForURL(/\/profile/, { timeout: 10_000 }).then(() => true).catch(() => false),
        loginForm.waitFor({ timeout: 10_000 }).then(() => false).catch(() => false),
    ]);
    if (!redirected && !page.url().includes('/profile')) {
        await loginForm.fill(phone);
        await page.getByPlaceholder('Enter your password').fill('SmokePass1');
        await page.getByRole('button', { name: 'Login', exact: true }).click();
    }
    await expect(page).toHaveURL(/\/profile/);

    const [, product] = await getProducts(api);
    const orderNumber = await addToCartAndCheckout(page, product._id, { name: 'Smoke Customer', phone });

    // Placed while logged in, so the order is linked to the account.
    const token = await adminToken(api);
    const list = await api.get(`orders/admin/all?search=${orderNumber}`, { headers: { Authorization: `Bearer ${token}` } });
    expect((await list.json()).data.orders[0].customer.userId).toBeTruthy();

    await page.goto('/profile');
    await page.getByRole('button', { name: /My Orders/ }).click();
    await expect(page.getByText(orderNumber)).toBeVisible();
    await page.getByRole('button', { name: 'Cancel Order' }).first().click();
    await page.getByRole('button', { name: 'Yes, Cancel' }).click();
    await expect(page.getByText(/Cancelled on/)).toBeVisible();
});

test('admin: login → edit product → advance an order status', async ({ page, api }) => {
    const products = await getProducts(api);
    const target = products[0];
    // A fresh guest order to work on.
    const created = await api.post('orders/guest', {
        data: {
            customer: { name: 'Smoke Admin Flow', phone: nextPhone(), email: '', address: { street: 's', area: 'a', city: 'Dhaka', deliveryLocation: 'inside_dhaka' } },
            items: [{ productId: target._id, quantity: 1 }],
        },
    });
    expect(created.status()).toBe(201);
    const orderNumber = (await created.json()).data.order.orderNumber as string;

    await page.goto('/admin/login');
    await page.getByPlaceholder('admin@karughor.com').fill(E2E_ADMIN.email);
    await page.getByPlaceholder('Enter your password').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: /Sign In|Login|Log in/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard/);

    // Edit a product's price (text-only edit: no upload, existing image kept).
    await page.goto('/admin/products');
    const row = page.getByRole('row').filter({ hasText: target.name });
    await row.getByTitle('Edit').click();
    await expect(page.getByRole('heading', { name: 'Edit Product' })).toBeVisible();
    const priceInput = page.locator('input[type="number"]').first();
    await priceInput.fill('1234');
    await page.getByRole('button', { name: 'Update Product' }).click();
    await expect(page.getByRole('heading', { name: 'Edit Product' })).toBeHidden();
    await expect.poll(async () => (await getProducts(api)).find((p) => p._id === target._id)?.price).toBe(1234);

    // Advance the order new → confirmed from the orders table.
    await page.goto('/admin/orders');
    const orderRow = page.getByRole('row').filter({ hasText: orderNumber });
    await orderRow.getByRole('button', { name: 'Confirmed' }).click();
    await expect(orderRow.getByText('Confirmed', { exact: true })).toBeVisible();
});
