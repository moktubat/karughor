/**
 * Wave 3 smoke flows for the admin Products page:
 * - hidden products stay manageable in the admin (HIGH-12) while the public
 *   API and shop hide them (HIGH-13, D-10);
 * - server-side search and pagination, including the last-page clamp after a
 *   delete (review M1) and a visible error state (review M2).
 *
 * No test here logs in through the UI: they reuse the run's single cached
 * admin token (asAdmin), so the run stays well inside the real login rate
 * limit (10 per 15 min per IP). The UI login is covered by smoke.spec.ts.
 */
import { test, expect, getProducts, adminToken, asAdmin, blockExternalRequests } from './fixtures';
import type { Page, Route } from '@playwright/test';

/** A status tab ("All 3", "Active 2", "Hidden 1"): name + count, unlike the row buttons. */
const tab = (page: Page, label: 'All' | 'Active' | 'Hidden') =>
    page.getByRole('button', { name: new RegExp(`^${label}\\s*\\d+$`) });

async function tabCount(page: Page, label: 'All' | 'Active' | 'Hidden') {
    const text = (await tab(page, label).textContent()) ?? '';
    return Number(text.replace(/\D/g, ''));
}

test('admin: hide a product → listed under Hidden → show it → back in the shop for visitors', async ({ page, api, browser }) => {
    const target = (await getProducts(api)).find((p) => p.name === 'E2E Round Rug');
    expect(target, 'seeded product').toBeTruthy();
    const id = target!._id as string;
    const auth = { Authorization: `Bearer ${await adminToken(api)}` };

    try {
        await asAdmin(page, api);
        await page.goto('/admin/products');
        const row = () => page.getByRole('row').filter({ hasText: 'E2E Round Rug' });
        await expect(row()).toBeVisible();
        const hiddenBefore = await tabCount(page, 'Hidden');
        const activeBefore = await tabCount(page, 'Active');

        // Hide it from the table; the row button now says "Hidden", like the tab.
        await row().getByRole('button', { name: 'Active', exact: true }).click();
        await expect(row().getByRole('button', { name: 'Hidden', exact: true })).toBeVisible();
        await expect(tab(page, 'Hidden')).toHaveText(new RegExp(`^Hidden\\s*${hiddenBefore + 1}$`));
        await expect(tab(page, 'Active')).toHaveText(new RegExp(`^Active\\s*${activeBefore - 1}$`));

        // The public API no longer serves it, by list or by id; admins still can.
        await expect.poll(async () => (await getProducts(api)).some((p) => p._id === id)).toBe(false);
        expect((await api.get(`products/${id}`)).status()).toBe(404);
        expect((await api.get(`products/${id}`, { headers: auth })).status()).toBe(200);

        // Still manageable: the Hidden tab lists it and only hidden products.
        await tab(page, 'Hidden').click();
        await expect(row()).toBeVisible();
        await expect(page.getByRole('row').filter({ hasText: 'E2E Jute Rug' })).toHaveCount(0);

        // Show it again from the Hidden tab: it leaves the Hidden filter.
        await row().getByRole('button', { name: 'Hidden', exact: true }).click();
        await expect(row()).toHaveCount(0);
        await expect(tab(page, 'Hidden')).toHaveText(new RegExp(`^Hidden\\s*${hiddenBefore}$`));
        await tab(page, 'Active').click();
        await expect(row()).toBeVisible();
        await expect.poll(async () => (await getProducts(api)).some((p) => p._id === id)).toBe(true);

        // A visitor with no admin session sees it in the shop again (review L1:
        // the admin's browser would see a hidden product too, so use a fresh one).
        const visitorContext = await browser.newContext();
        try {
            const visitor = await visitorContext.newPage();
            await blockExternalRequests(visitor);
            await visitor.goto(new URL(`/products/${id}`, page.url()).toString());
            expect(await visitor.evaluate(() => localStorage.getItem('admin_token'))).toBeNull();
            await expect(visitor.getByRole('heading', { name: 'E2E Round Rug' }).first()).toBeVisible();
        } finally {
            await visitorContext.close();
        }
    } finally {
        // Leave the seed as we found it even if an assertion failed.
        const now = await api.get(`products/${id}`, { headers: auth });
        if ((await now.json()).data?.product?.isActive === false) {
            const restored = await api.patch(`products/${id}/toggle`, { headers: auth });
            expect(restored.status()).toBe(200);
        }
    }
});

// ── Stubbed admin list ──────────────────────────────────────────────────────
// The e2e backend has no Cloudinary stub, so it cannot create the 20+
// products pagination needs. These tests answer GET /products/admin/all in
// the browser with the backend's exact response shape (checked against
// karughor-backend getAdminProducts); everything else stays real.

type StubState = { total: number; failing: boolean; requests: URL[] };

function stubAdminList(page: Page, state: StubState) {
    return page.route((url) => url.pathname.endsWith('/api/products/admin/all'), (route: Route) => {
        const url = new URL(route.request().url());
        state.requests.push(url);
        if (state.failing) {
            return route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ success: false, error: { message: 'Something went wrong. Please try again.', statusCode: 500 } }),
            });
        }
        const search = (url.searchParams.get('search') ?? '').toLowerCase();
        const pageNo = Number(url.searchParams.get('page') ?? 1);
        const limit = Number(url.searchParams.get('limit') ?? 20);
        const all = Array.from({ length: state.total }, (_, i) => ({
            _id: `stub${String(i).padStart(4, '0')}`,
            name: i % 10 === 7 ? `Stub Round ${i}` : `Stub Product ${i}`,
            category: 'Stub',
            description: 'stub',
            price: 100 + i,
            stock: 50,
            lowStockThreshold: 10,
            isActive: true,
            images: [`https://res.cloudinary.com/e2e-cloud/image/upload/v1/stub-${i}.jpg`],
        })).filter((p) => !search || p.name.toLowerCase().includes(search));
        const products = all.slice((pageNo - 1) * limit, pageNo * limit);
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                success: true,
                data: {
                    products,
                    pagination: { page: pageNo, limit, total: all.length, pages: Math.ceil(all.length / limit) },
                    counts: { all: all.length, active: all.length, hidden: 0 },
                },
            }),
        });
    });
}

const pagerText = (page: Page) => page.getByText(/^Page \d+ of \d+$/);

test('admin products: server-side pagination; search goes to the server and resets to page 1', async ({ page, api }) => {
    const state: StubState = { total: 45, failing: false, requests: [] };
    await stubAdminList(page, state);
    await asAdmin(page, api);
    await page.goto('/admin/products');

    await expect(page.getByRole('row').filter({ hasText: 'Stub Product 0' })).toBeVisible();
    await expect(pagerText(page)).toHaveText('Page 1 of 3');
    await expect(page.getByRole('button', { name: '← Prev' })).toBeDisabled();

    // Next → page 2 is requested and shown.
    await page.getByRole('button', { name: 'Next →' }).click();
    await expect(pagerText(page)).toHaveText('Page 2 of 3');
    await expect(page.getByRole('row').filter({ hasText: 'Stub Product 20' })).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: 'Stub Product 0' })).toHaveCount(0);
    expect(state.requests.some((u) => u.searchParams.get('page') === '2')).toBe(true);

    // Searching from page 2 asks the server for page 1 of the results.
    await page.getByPlaceholder('Search products...').fill('Round');
    await expect(page.getByRole('row').filter({ hasText: 'Stub Round 7' })).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: 'Stub Product 20' })).toHaveCount(0);
    const searched = state.requests.filter((u) => u.searchParams.get('search') === 'Round');
    expect(searched.length).toBeGreaterThan(0);
    expect(searched.every((u) => u.searchParams.get('page') === '1')).toBe(true);
    await expect(pagerText(page)).toHaveCount(0); // 4 results (7, 17, 27, 37) fit on one page

    // Every list request was a bounded page of 20 (never the old limit=200 download).
    expect(state.requests.length).toBeGreaterThan(0);
    expect(state.requests.every((u) => u.searchParams.get('limit') === '20')).toBe(true);
});

test('admin products: deleting the only product on the last page moves back a page (review M1)', async ({ page, api }) => {
    const state: StubState = { total: 21, failing: false, requests: [] };
    await stubAdminList(page, state);
    // The stubbed product does not exist in the backend: answer its delete here.
    await page.route((url) => url.pathname.endsWith('/api/products/stub0020'), (route) => {
        if (route.request().method() !== 'DELETE') return route.fallback();
        state.total = 20;
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: null }) });
    });
    await asAdmin(page, api);
    await page.goto('/admin/products');

    await page.getByRole('button', { name: 'Next →' }).click();
    await expect(pagerText(page)).toHaveText('Page 2 of 2');
    const lastRow = page.getByRole('row').filter({ hasText: 'Stub Product 20' });
    await lastRow.getByTitle('Delete').click();
    // The row trash icons are also named "Delete" (title); the confirm dialog is
    // rendered after the table, so its button is the last one.
    await expect(page.getByRole('heading', { name: 'Delete Product?' })).toBeVisible();
    await page.getByRole('button', { name: 'Delete', exact: true }).last().click();

    // Back on page 1 with its 20 products, not an empty page 2.
    await expect(page.getByRole('row').filter({ hasText: 'Stub Product 0' })).toBeVisible();
    await expect(page.getByText('No products found')).toHaveCount(0);
    await expect(pagerText(page)).toHaveCount(0);
    expect(state.requests.at(-1)?.searchParams.get('page')).toBe('1');
});

test('admin products: a failed load shows an error with a retry, not an empty catalogue (review M2)', async ({ page, api }) => {
    const state: StubState = { total: 3, failing: true, requests: [] };
    await stubAdminList(page, state);
    await asAdmin(page, api);
    await page.goto('/admin/products');

    const alert = page.getByRole('alert').filter({ hasText: 'Something went wrong. Please try again.' });
    await expect(alert).toBeVisible();
    await expect(page.getByText('No products found')).toHaveCount(0);

    state.failing = false;
    await alert.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('row').filter({ hasText: 'Stub Product 0' })).toBeVisible();
    await expect(alert).toHaveCount(0); // (Next's route announcer is also role=alert)
});
