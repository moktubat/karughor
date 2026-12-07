'use client';

import { ProductCard } from '@/components/common/ProductCard';
import { useLikedProducts } from '@/hooks/useLikedProducts';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { MdChevronLeft, MdChevronRight } from 'react-icons/md';
import { FaTimes, FaSearch } from 'react-icons/fa';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { categoryService } from '@/lib/categoryService';
import { STATIC_CATEGORIES } from '@/lib/staticCategories';
import api from '@/lib/api';
import { Breadcrumbs, Button, Select, Skeleton, EmptyState, cn } from '@/components/ui';

// ─── Constants ─────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 12;
const SORT_OPTIONS = [
    { value: '-createdAt', label: 'Newest First' },
    { value: 'price', label: 'Price: Low to High' },
    { value: '-price', label: 'Price: High to Low' },
];

export const productKeys = {
    all: ['products'] as const,
    list: (params: Record<string, string>) =>
        [...productKeys.all, 'list', params] as const,
};

// ─── Fetchers ──────────────────────────────────────────────────────────────────

async function fetchProducts(params: Record<string, string>) {
    const res = await api.get('/products', { params });
    return res.data.data as {
        products: any[];
        pagination: { page: number; limit: number; total: number; pages: number };
    };
}

async function fetchCategoryCounts(): Promise<Record<string, number>> {
    try {
        const res = await api.get('/categories/counts');
        return res.data.data.counts as Record<string, number>;
    } catch {
        return {};
    }
}

// ─── Component ─────────────────────────────────────────────────────────────────

const Products = () => {
    const searchParams = useSearchParams();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { likedProducts, toggleLike } = useLikedProducts();

    const urlCategory = searchParams.get('category') || '';
    const urlSearch = searchParams.get('search') || '';
    const urlPage = parseInt(searchParams.get('page') || '1', 10);
    const urlSort = searchParams.get('sort') || '-createdAt';

    const [sortBy, setSortBy] = useState(urlSort);

    useEffect(() => {
        setSortBy(urlSort);
    }, [urlSort]);

    const apiParams = useMemo<Record<string, string>>(() => {
        const p: Record<string, string> = {
            page: String(urlPage),
            limit: String(ITEMS_PER_PAGE),
            sort: sortBy,
        };
        if (urlCategory) p.category = urlCategory;
        if (urlSearch) p.search = urlSearch;
        return p;
    }, [urlPage, sortBy, urlCategory, urlSearch]);

    const { data: productsData, isLoading: productsLoading, isFetching } = useQuery({
        queryKey: productKeys.list(apiParams),
        queryFn: () => fetchProducts(apiParams),
        staleTime: 60_000,
        placeholderData: (prev) => prev,
    });

    const { data: apiCategories } = useQuery({
        queryKey: ['categories'],
        queryFn: categoryService.getAll,
        staleTime: 5 * 60_000,
    });

    const { data: categoryCountsMap } = useQuery({
        queryKey: ['category-counts'],
        queryFn: fetchCategoryCounts,
        staleTime: 5 * 60_000,
    });

    const totalPages = productsData?.pagination?.pages || 1;

    // Prefetch next page — runs only when apiParams or pagination actually changes
    useEffect(() => {
        if (urlPage < totalPages) {
            const nextParams = { ...apiParams, page: String(urlPage + 1) };
            queryClient.prefetchQuery({
                queryKey: productKeys.list(nextParams),
                queryFn: () => fetchProducts(nextParams),
                staleTime: 60_000,
            });
        }
    }, [urlPage, totalPages, apiParams, queryClient]);

    const categories =
        apiCategories && apiCategories.length > 0 ? apiCategories : STATIC_CATEGORIES;
    const products = productsData?.products || [];

    const totalAll = categoryCountsMap
        ? Object.values(categoryCountsMap).reduce((sum, n) => sum + n, 0)
        : 0;

    const getCategoryCount = useCallback(
        (slug: string): number => {
            if (!categoryCountsMap) return 0;
            const cat = categories.find((c: any) => c.slug === slug);
            if (!cat) return 0;
            const nameKey = cat.name.toLowerCase();
            const slugKey = slug.toLowerCase().replace(/-/g, ' ');
            return categoryCountsMap[nameKey] ?? categoryCountsMap[slugKey] ?? 0;
        },
        [categories, categoryCountsMap]
    );

    // ── URL update helper ──────────────────────────────────────────────────────

    const pushUrl = useCallback(
        (overrides: Record<string, string | undefined>) => {
            const params = new URLSearchParams();
            const merged: Record<string, string> = {
                category: urlCategory,
                search: urlSearch,
                page: String(urlPage),
                sort: sortBy,
                ...overrides,
            };
            Object.entries(merged).forEach(([k, v]) => {
                if (v) params.set(k, v);
            });
            router.push(`/products?${params.toString()}`);
        },
        [router, urlCategory, urlSearch, urlPage, sortBy]
    );

    const handleCategoryClick = useCallback(
        (slug: string) => {
            pushUrl({ category: slug || undefined, page: '1' });
        },
        [pushUrl]
    );

    const handleSortChange = useCallback(
        (sort: string) => {
            setSortBy(sort);
            const params = new URLSearchParams();
            if (urlCategory) params.set('category', urlCategory);
            if (urlSearch) params.set('search', urlSearch);
            params.set('sort', sort);
            params.set('page', '1');
            router.push(`/products?${params.toString()}`);
        },
        [router, urlCategory, urlSearch]
    );

    const handleClearSearch = useCallback(() => {
        pushUrl({ search: undefined, page: '1' });
    }, [pushUrl]);

    const goToPage = useCallback(
        (page: number) => {
            if (page < 1 || page > totalPages) return;
            pushUrl({ page: String(page) });
            window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        [pushUrl, totalPages]
    );

    const activeCatLabel =
        categories.find((c: any) => c.slug === urlCategory)?.name || '';
    const headingText = urlSearch
        ? `Results for "${urlSearch}"`
        : activeCatLabel
            ? `${activeCatLabel}`
            : 'All Products';

    const chip = (active: boolean) => cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap ring-1 ring-inset transition-colors duration-150',
        active ? 'bg-ink text-white ring-ink' : 'bg-surface text-ink-soft ring-line hover:ring-line-strong hover:text-ink',
    );
    const pageBtn = 'inline-flex h-10 min-w-10 items-center justify-center rounded-control border text-sm font-semibold transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed';

    return (
        <div className="bg-surface pt-5 md:pt-8 pb-12 md:pb-20">
            <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0">

                <Breadcrumbs
                    items={urlCategory
                        ? [{ label: 'Home', href: '/' }, { label: 'Products', href: '/products' }, { label: activeCatLabel || urlCategory.replace(/-/g, ' ') }]
                        : [{ label: 'Home', href: '/' }, { label: 'Products' }]}
                />

                <div className="mt-3 flex items-end justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3 flex-wrap min-w-0">
                        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink break-words">
                            {headingText}
                        </h1>
                        {urlSearch && (
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-soft px-3 text-sm font-medium text-brand-strong ring-1 ring-inset ring-brand/20 transition-colors hover:bg-brand hover:text-white"
                                aria-label="Clear search"
                            >
                                <FaTimes className="w-3 h-3" />
                                Clear search
                            </button>
                        )}
                    </div>

                    <p className="text-sm text-muted tabular-nums" aria-live="polite">
                        {isFetching && !productsLoading
                            ? 'Refreshing…'
                            : productsData?.pagination && `${productsData.pagination.total} products`}
                    </p>
                </div>

                {/* Filters */}
                <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-y border-line py-3">
                    <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto scroll-thin">
                        <div className="flex gap-2 lg:flex-wrap" role="group" aria-label="Filter by category">
                            <button type="button" onClick={() => handleCategoryClick('')} aria-pressed={!urlCategory} className={chip(!urlCategory)}>
                                All Products
                                {totalAll > 0 && <span className="opacity-70 tabular-nums">({totalAll})</span>}
                            </button>
                            {categories.map((cat: any) => {
                                const count = getCategoryCount(cat.slug);
                                const active = urlCategory === cat.slug;
                                return (
                                    <button key={cat._id} type="button" onClick={() => handleCategoryClick(cat.slug)} aria-pressed={active} className={chip(active)}>
                                        {cat.name}
                                        {count > 0 && <span className="opacity-70 tabular-nums">({count})</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <label htmlFor="sort-select" className="text-muted text-sm whitespace-nowrap">
                            Sort By:
                        </label>
                        <Select
                            id="sort-select"
                            value={sortBy}
                            onChange={(e) => handleSortChange(e.target.value)}
                            className="h-10 py-0 text-sm min-w-48"
                        >
                            {SORT_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>

                {/* Product grid */}
                <div className="mt-6 sm:mt-8">
                    {productsLoading ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                            {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                                <div key={i} className="rounded-card border border-line overflow-hidden">
                                    <Skeleton className="aspect-square w-full rounded-none" />
                                    <div className="p-4 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/3" /></div>
                                </div>
                            ))}
                        </div>
                    ) : products.length === 0 ? (
                        <EmptyState
                            className="py-20"
                            icon={<FaSearch />}
                            title="No products found"
                            description={urlSearch
                                ? `No results for "${urlSearch}"`
                                : 'Try a different category or search term'}
                            action={
                                <div className="flex gap-3 justify-center flex-wrap">
                                    {urlSearch && (
                                        <Button variant="outline" onClick={handleClearSearch} leftIcon={<FaTimes className="w-3 h-3" />}>
                                            Clear search
                                        </Button>
                                    )}
                                    <Button onClick={() => handleCategoryClick('')}>Browse all products</Button>
                                </div>
                            }
                        />
                    ) : (
                        <>
                            <div
                                className={cn(
                                    'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 transition-opacity duration-200',
                                    isFetching && !productsLoading ? 'opacity-60' : 'opacity-100',
                                )}
                            >
                                {products.map((product: any) => (
                                    <ProductCard
                                        key={product._id}
                                        id={product._id}
                                        name={product.name}
                                        image={
                                            product.images?.[0] ||
                                            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop'
                                        }
                                        price={product.price}
                                        originalPrice={product.originalPrice}
                                        rating={product.rating}
                                        isLiked={likedProducts.has(product._id)}
                                        onToggleLike={toggleLike}
                                        stock={product.stock}
                                    />
                                ))}
                            </div>

                            {totalPages > 1 && (
                                <nav className="mt-12 flex justify-center items-center gap-2 select-none flex-wrap" aria-label="pagination">
                                    <button
                                        type="button"
                                        onClick={() => goToPage(urlPage - 1)}
                                        disabled={urlPage === 1}
                                        aria-label="Previous page"
                                        className={cn(pageBtn, 'border-line text-ink-soft hover:bg-canvas')}
                                    >
                                        <MdChevronLeft className="w-5 h-5" />
                                    </button>

                                    {Array.from({ length: totalPages }).map((_, i) => {
                                        const page = i + 1;
                                        const isNearCurrent = Math.abs(page - urlPage) <= 1;
                                        const isEdge = page === 1 || page === totalPages;
                                        if (!isNearCurrent && !isEdge) {
                                            if (page === 2 || page === totalPages - 1) {
                                                return <span key={page} className="px-1 text-muted text-sm">…</span>;
                                            }
                                            return null;
                                        }
                                        const current = page === urlPage;
                                        return (
                                            <button
                                                key={page}
                                                type="button"
                                                onClick={() => goToPage(page)}
                                                aria-current={current ? 'page' : undefined}
                                                className={cn(pageBtn, 'px-3 tabular-nums', current ? 'border-brand bg-brand text-white' : 'border-line text-ink hover:bg-canvas')}
                                            >
                                                {page}
                                            </button>
                                        );
                                    })}

                                    <button
                                        type="button"
                                        onClick={() => goToPage(urlPage + 1)}
                                        disabled={urlPage === totalPages}
                                        aria-label="Next page"
                                        className={cn(pageBtn, 'border-line text-ink-soft hover:bg-canvas')}
                                    >
                                        <MdChevronRight className="w-5 h-5" />
                                    </button>
                                </nav>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Products;
