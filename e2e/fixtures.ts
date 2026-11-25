import { test as base, expect, request as pwRequest, type APIRequestContext } from '@playwright/test';

export const API_URL = 'http://localhost:5055/api';
// Synthetic credentials seeded by karughor-backend/scripts/e2e-server.ts (in-memory DB only).
export const E2E_ADMIN = { email: 'e2e-admin@example.test', password: 'E2eAdminPass1' };

// 1x1 transparent PNG used for every product image.
const PIXEL = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64',
);

export const test = base.extend<{ api: APIRequestContext }>({
    page: async ({ page }, provide) => {
        await page.route('**/*', (route) => {
            const url = new URL(route.request().url());
            // Next's image optimizer would fetch the (fake) Cloudinary URL server-side.
            if (url.pathname.startsWith('/_next/image')) {
                return route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
            }
            if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return route.continue();
            // Nothing leaves the machine during a smoke run.
            if (route.request().resourceType() === 'image') {
                return route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
            }
            return route.abort();
        });
        await provide(page);
    },
    api: async ({}, provide) => {
        const ctx = await pwRequest.newContext({ baseURL: `${API_URL}/` });
        await provide(ctx);
        await ctx.dispose();
    },
});

export { expect };

export async function getProducts(api: APIRequestContext) {
    const res = await api.get('products?limit=50');
    expect(res.ok()).toBeTruthy();
    return (await res.json()).data.products as { _id: string; name: string; price: number; stock: number }[];
}

// The e2e backend runs the REAL rate limiters: all logins and registrations
// share 10 attempts / 15 min per IP, and every test runs from one IP. Log the
// admin in through the API once per run and reuse the token.
let cachedAdminToken: string | undefined;
export async function adminToken(api: APIRequestContext) {
    if (cachedAdminToken) return cachedAdminToken;
    const res = await api.post('auth/admin/login', { data: E2E_ADMIN });
    expect(res.ok(), `admin login ${res.status()}`).toBeTruthy();
    cachedAdminToken = (await res.json()).data.token as string;
    return cachedAdminToken;
}

let phoneSeq = Date.now() % 100_000_000;
/** A unique synthetic Bangladeshi-format phone number (019 range). */
export const nextPhone = () => `019${String(++phoneSeq).padStart(8, '0').slice(-8)}`;
