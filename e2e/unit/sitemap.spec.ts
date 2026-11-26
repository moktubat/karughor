/**
 * HIGH-13 follow-up: the public API serves at most 100 products per page, so
 * the sitemap must page through them (it used to ask for limit=200 once).
 */
import { test, expect } from '@playwright/test';
import sitemap from '../../src/app/sitemap';

const realFetch = globalThis.fetch;

test.afterEach(() => { globalThis.fetch = realFetch; });

function fakeApi(total: number) {
    const calls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
        const url = new URL(String(input));
        calls.push(url.search);
        const limit = Number(url.searchParams.get('limit'));
        const page = Number(url.searchParams.get('page'));
        const start = (page - 1) * limit;
        const products = Array.from({ length: Math.max(0, Math.min(limit, total - start)) }, (_, i) => ({
            _id: `p${start + i}`,
            createdAt: '2026-01-01T00:00:00.000Z',
        }));
        return new Response(JSON.stringify({ data: { products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } }));
    }) as typeof fetch;
    return calls;
}

test('lists every active product across pages of 100', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'http://api.test/api';
    const calls = fakeApi(250);
    const entries = await sitemap();
    const productUrls = entries.filter((e) => e.url.includes('/products/p'));
    expect(productUrls).toHaveLength(250);
    expect(calls).toEqual(['?limit=100&page=1', '?limit=100&page=2', '?limit=100&page=3']);
});

test('one page when there are few products; static routes only when the API fails', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'http://api.test/api';
    const calls = fakeApi(5);
    expect((await sitemap()).filter((e) => e.url.includes('/products/p'))).toHaveLength(5);
    expect(calls).toHaveLength(1);

    globalThis.fetch = (async () => new Response('down', { status: 503 })) as typeof fetch;
    const fallback = await sitemap();
    expect(fallback.every((e) => !e.url.includes('/products/p'))).toBe(true);
    expect(fallback.length).toBeGreaterThan(0);
});
