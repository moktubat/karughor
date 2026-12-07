import { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://karughor.vercel.app';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const staticRoutes: MetadataRoute.Sitemap = [
        { url: BASE_URL, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
        { url: `${BASE_URL}/products`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
        { url: `${BASE_URL}/faq`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
        { url: `${BASE_URL}/privacy-policy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
    ];

    try {
        const all = await fetchAllActiveProducts();
        const products: MetadataRoute.Sitemap = all.map((p) => ({
            url: `${BASE_URL}/products/${p._id}`,
            lastModified: new Date(p.updatedAt || p.createdAt || Date.now()),
            changeFrequency: 'weekly' as const,
            priority: 0.8,
        }));

        return [...staticRoutes, ...products];
    } catch {
        return staticRoutes;
    }
}

// The public API returns at most 100 products per page (HIGH-13), so page
// through them. MAX_PAGES bounds the build if the API misbehaves.
const PAGE_SIZE = 100;
const MAX_PAGES = 50;

interface SitemapProduct { _id: string; updatedAt?: string; createdAt?: string }

async function fetchAllActiveProducts(): Promise<SitemapProduct[]> {
    const products: SitemapProduct[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
        const res = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/products?limit=${PAGE_SIZE}&page=${page}`,
            { next: { revalidate: 3600 } }
        );
        if (!res.ok) throw new Error(`products page ${page}: HTTP ${res.status}`);
        const data = await res.json();
        products.push(...(data?.data?.products || []));
        if (page >= (data?.data?.pagination?.pages ?? 1)) break;
    }
    return products;
}