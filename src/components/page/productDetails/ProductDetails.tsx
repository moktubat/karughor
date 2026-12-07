'use client';

import React, { useState, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
    FaShoppingCart, FaStar,
    FaChevronLeft, FaChevronRight, FaCheck, FaMoneyBillWave, FaTruck, FaHandHoldingHeart, FaArrowRight,
} from 'react-icons/fa';
import { ProductCard } from '@/components/common/ProductCard';
import { useLikedProducts } from '@/hooks/useLikedProducts';
import { useCartStore } from '@/store/cartStore';
import categoryDefaults from '@/lib/categoryDefaults';
import Link from 'next/link';
import { categoryService } from '@/lib/categoryService';
import { Breadcrumbs, Button, LinkButton, Badge, Skeleton, EmptyState, cn } from '@/components/ui';

type ProductDetailsTabsProps = {
    specifications: Record<string, string>;
    inTheBox: string[];
    careInstructions: string[];
    highlights: string[];
};

const ProductDetailsTabs: React.FC<ProductDetailsTabsProps> = ({
    specifications,
    inTheBox,
    careInstructions,
    highlights,
}) => {
    const tabs = [
        { id: 'specs', label: 'Specifications', show: Object.keys(specifications).length > 0 },
        { id: 'inbox', label: 'In The Box', show: inTheBox.length > 0 },
        { id: 'care', label: 'Care Guide', show: careInstructions.length > 0 },
        { id: 'highlights', label: 'Highlights', show: highlights.length > 0 },
    ].filter(t => t.show);

    const [activeTab, setActiveTab] = useState(tabs[0]?.id || 'specs');
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

    // Arrow keys move between tabs (WAI-ARIA tabs pattern).
    const onTabKeyDown = (e: React.KeyboardEvent, index: number) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        setActiveTab(tabs[next].id);
        tabRefs.current[next]?.focus();
    };

    const specEntries = Object.entries(specifications);

    return (
        <section className="mt-14 md:mt-20">
            <h2 className="text-xl md:text-2xl font-semibold tracking-tight text-ink mb-5">
                Product Details
            </h2>
            <div role="tablist" aria-label="Product details" className="flex gap-1 border-b border-line overflow-x-auto scroll-thin">
                {tabs.map((tab, i) => {
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            ref={(el) => { tabRefs.current[i] = el; }}
                            role="tab"
                            id={`tab-${tab.id}`}
                            aria-selected={active}
                            aria-controls={`panel-${tab.id}`}
                            tabIndex={active ? 0 : -1}
                            onClick={() => setActiveTab(tab.id)}
                            onKeyDown={(e) => onTabKeyDown(e, i)}
                            className={cn(
                                'relative h-11 px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-150',
                                active ? 'text-brand' : 'text-muted hover:text-ink',
                            )}
                        >
                            {tab.label}
                            <span aria-hidden className={cn('absolute inset-x-3 -bottom-px h-0.5 rounded-full transition-colors duration-200', active ? 'bg-brand' : 'bg-transparent')} />
                        </button>
                    );
                })}
            </div>
            <div
                role="tabpanel"
                id={`panel-${activeTab}`}
                aria-labelledby={`tab-${activeTab}`}
                key={activeTab}
                className="pt-6 animate-fade-in"
            >
                {activeTab === 'specs' && (
                    <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-12 rounded-card border border-line px-5">
                        {specEntries.map(([key, val], i) => (
                            <div key={key} className={`flex items-start gap-4 py-3.5 ${i < specEntries.length - (specEntries.length % 2 === 0 ? 2 : 1)
                                ? 'border-b border-[#F0F0F0]'
                                : 'max-md:border-b max-md:border-[#F0F0F0] max-md:last:border-0'
                                }`}>
                                <dt className="text-sm text-muted w-36 shrink-0 capitalize">{key.replace(/_/g, ' ')}</dt>
                                <dd className="text-sm font-medium text-ink">{val}</dd>
                            </div>
                        ))}
                    </dl>
                )}
                {activeTab === 'inbox' && (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {inTheBox.map((item, i) => (
                            <li key={i} className="flex items-center gap-3 rounded-control bg-canvas px-4 py-3">
                                <span className="w-6 h-6 rounded-full bg-brand/10 flex items-center justify-center shrink-0">
                                    <FaCheck className="text-brand w-3 h-3" />
                                </span>
                                <span className="text-sm font-medium text-ink">{item}</span>
                            </li>
                        ))}
                    </ul>
                )}
                {activeTab === 'care' && (
                    <ol className="flex flex-col">
                        {careInstructions.map((item, i) => (
                            <li key={i} className="flex items-start gap-4 py-3 border-b border-[#F0F0F0] last:border-0">
                                <span className="w-7 h-7 rounded-full bg-brand/10 flex items-center justify-center shrink-0">
                                    <span className="text-xs font-bold text-brand">{i + 1}</span>
                                </span>
                                <span className="text-sm text-ink leading-relaxed pt-1">{item}</span>
                            </li>
                        ))}
                    </ol>
                )}
                {activeTab === 'highlights' && (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {highlights.map((item, i) => (
                            <li key={i} className="flex items-start gap-3 p-4 rounded-card border border-line">
                                <span aria-hidden className="w-2 h-2 rounded-full bg-brand shrink-0 mt-1.5" />
                                <span className="text-sm text-ink leading-relaxed">{item}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
};
// ─────────────────────────────────────────────────────────────────────────────

const ProductDetails: React.FC = () => {
    const params = useParams();
    const router = useRouter();
    const id = params?.id as string;

    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [addedToCart, setAddedToCart] = useState(false);
    const { likedProducts, toggleLike } = useLikedProducts();
    const addItem = useCartStore((s) => s.addItem);

    const { data: categories } = useQuery({
        queryKey: ['categories'],
        queryFn: categoryService.getAll,
        staleTime: 5 * 60_000,
    });

    const { data: productData, isLoading, error } = useQuery({
        queryKey: ['product', id],
        queryFn: async () => {
            const res = await api.get(`/products/${id}`);
            return res.data.data.product;
        },
        enabled: !!id,
    });

    const { data: relatedData } = useQuery({
        queryKey: ['related-products', productData?.category],
        queryFn: async () => {
            const res = await api.get(
                `/products?category=${productData.category}&limit=4`
            );
            return res.data.data.products.filter((p: any) => p._id !== id);
        },
        enabled: !!productData?.category,
    });

    const product = productData;

    const categorySlug = useMemo(() => {
        if (!product?.category) return null;
        const match = categories?.find(
            (c) => c.name.toLowerCase() === product.category.toLowerCase()
        );
        return (
            match?.slug ??
            product.category
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '')
        );
    }, [product?.category, categories]);

    const fallback = categorySlug ? categoryDefaults[categorySlug] ?? null : null;

    const specifications =
        product?.specifications && Object.keys(product.specifications).length > 0
            ? product.specifications
            : fallback?.specifications ?? {};

    const inTheBox =
        product?.inTheBox && product.inTheBox.length > 0
            ? product.inTheBox
            : fallback?.inTheBox ?? [];

    const careInstructions =
        product?.careInstructions && product.careInstructions.length > 0
            ? product.careInstructions
            : fallback?.careInstructions ?? [];

    const highlights =
        product?.highlights && product.highlights.length > 0
            ? product.highlights
            : fallback?.highlights ?? [];

    const images: string[] = useMemo(() => {
        if (product?.images?.length > 0) return product.images;
        return ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop'];
    }, [product?.images]);

    const relatedProducts = useMemo(() => relatedData ?? [], [relatedData]);

    const nextImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }, [images.length]);

    const prevImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    }, [images.length]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'ArrowLeft') prevImage();
        else if (e.key === 'ArrowRight') nextImage();
    }, [nextImage, prevImage]);

    const handleAddToCart = useCallback(() => {
        if (!product) return;
        addItem({
            id: product._id,
            name: product.name,
            image: images[0],
            price: product.price,
            originalPrice: product.originalPrice,
            category: product.category,
        });
        setAddedToCart(true);
        setTimeout(() => setAddedToCart(false), 2000);
    }, [product, images, addItem]);

    const handleBuyNow = useCallback(() => {
        if (!product) return;
        addItem({
            id: product._id,
            name: product.name,
            image: images[0],
            price: product.price,
            originalPrice: product.originalPrice,
            category: product.category,
        });
        router.push('/checkout');
    }, [product, images, addItem, router]);

    if (isLoading) {
        return (
            <div className="bg-surface w-full py-8 md:py-10" aria-busy="true">
                <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0">
                    <Skeleton className="h-4 w-64" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 mt-8">
                        <Skeleton className="aspect-square w-full rounded-card" />
                        <div className="flex flex-col gap-4">
                            <Skeleton className="h-9 w-3/4" />
                            <Skeleton className="h-5 w-1/4" />
                            <Skeleton className="h-10 w-1/3" />
                            <Skeleton className="h-24 w-full" />
                            <Skeleton className="h-12 w-full" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="bg-surface w-full py-20">
                <EmptyState
                    icon={<FaShoppingCart />}
                    title="Product not found"
                    description="It may have been removed or is no longer available."
                    action={<Button onClick={() => router.push('/products')}>Browse Products</Button>}
                />
            </div>
        );
    }

    const salePrice = product.price;
    const originalPrice = product.originalPrice;
    const discount = originalPrice && salePrice < originalPrice
        ? Math.round(((originalPrice - salePrice) / originalPrice) * 100)
        : null;
    const outOfStock = product.stock === 0;

    const navBtn = 'absolute top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-surface/90 text-ink-soft shadow-raised ring-1 ring-line transition-colors hover:text-brand disabled:opacity-30 disabled:cursor-not-allowed';

    return (
        <div className="bg-surface w-full pt-5 pb-14 md:pt-8 md:pb-20">
            <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0">

                <Breadcrumbs
                    items={[
                        { label: 'Home', href: '/' },
                        { label: 'Products', href: '/products' },
                        ...(product.category ? [{ label: product.category.replace(/-/g, ' '), href: `/products?category=${categorySlug}` }] : []),
                        { label: product.name },
                    ]}
                />

                <section className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 mt-6">
                    <div
                        className="flex flex-col gap-3 md:sticky md:top-24 self-start rounded-card"
                        onKeyDown={handleKeyDown}
                        tabIndex={0}
                        role="region"
                        aria-label="Product images"
                    >
                        <div className="relative w-full aspect-square bg-canvas rounded-card flex items-center justify-center overflow-hidden">
                            {images.length > 1 && (
                                <button
                                    type="button"
                                    onClick={prevImage}
                                    disabled={currentImageIndex === 0}
                                    className={cn(navBtn, 'left-3')}
                                    aria-label="Previous image"
                                >
                                    <FaChevronLeft className="h-3.5 w-3.5" />
                                </button>
                            )}

                            <Image
                                key={images[currentImageIndex]}
                                src={images[currentImageIndex]}
                                alt={product.name}
                                fill
                                className="object-contain select-none animate-fade-in"
                                sizes="(max-width: 768px) 100vw, 50vw"
                                priority
                            />

                            {discount && (
                                <span className="absolute top-3 left-3 rounded-full bg-red-600 text-white px-2.5 py-1 text-xs font-semibold shadow-card">
                                    {discount}% Off
                                </span>
                            )}
                            {outOfStock && (
                                <div className="absolute inset-0 bg-ink/40 flex items-center justify-center">
                                    <span className="bg-surface text-ink font-semibold px-4 py-2 rounded-control shadow-raised">
                                        Out of Stock
                                    </span>
                                </div>
                            )}
                            {images.length > 1 && (
                                <button
                                    type="button"
                                    onClick={nextImage}
                                    disabled={currentImageIndex === images.length - 1}
                                    className={cn(navBtn, 'right-3')}
                                    aria-label="Next image"
                                >
                                    <FaChevronRight className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        {images.length > 1 && (
                            <div className="grid grid-cols-5 gap-2 md:gap-3 w-full">
                                {images.map((img, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => setCurrentImageIndex(index)}
                                        aria-label={`Show image ${index + 1}`}
                                        aria-current={index === currentImageIndex ? 'true' : undefined}
                                        className={cn(
                                            'relative aspect-square bg-canvas rounded-control overflow-hidden ring-2 transition-[box-shadow,opacity] duration-150',
                                            index === currentImageIndex ? 'ring-brand' : 'ring-transparent opacity-80 hover:opacity-100 hover:ring-line-strong',
                                        )}
                                    >
                                        <Image
                                            src={img}
                                            alt={`${product.name} ${index + 1}`}
                                            fill
                                            sizes="96px"
                                            className="object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-5">
                        <div>
                            <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight tracking-tight text-ink">
                                {product.name}
                            </h1>
                            <div className="mt-3 flex flex-wrap items-center gap-3">
                                <span className="flex items-center gap-1.5">
                                    <FaStar className="text-[#FFA500] w-4 h-4" aria-hidden />
                                    <span className="text-sm font-semibold text-ink">4.8</span>
                                </span>
                                <span aria-hidden className="h-4 w-px bg-line" />
                                <Badge tone={product.stock > 0 ? 'success' : 'danger'} dot>
                                    {product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}
                                </Badge>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-baseline gap-3">
                            <span className="text-3xl md:text-4xl font-semibold text-brand tabular-nums">
                                ৳{salePrice}
                            </span>
                            {originalPrice && (
                                <span className="text-lg text-muted line-through tabular-nums">৳{originalPrice}</span>
                            )}
                            {discount && <Badge tone="danger">{discount}% OFF</Badge>}
                        </div>

                        <p className="text-[15px] text-ink-soft leading-relaxed whitespace-pre-line">{product.description}</p>
                        {product.brand && (
                            <p className="text-sm text-muted">
                                Brand: <span className="font-semibold text-ink">{product.brand}</span>
                            </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <Button size="lg" onClick={handleBuyNow} disabled={outOfStock} className="text-base">
                                Buy Now
                            </Button>
                            <Button
                                size="lg"
                                variant="outline"
                                onClick={handleAddToCart}
                                disabled={outOfStock}
                                className={cn('text-base', addedToCart && 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-600 hover:border-emerald-600')}
                                leftIcon={addedToCart ? <FaCheck className="h-4 w-4" /> : <FaShoppingCart className="h-4 w-4" />}
                            >
                                {addedToCart ? 'Added!' : 'Add to Cart'}
                            </Button>
                        </div>
                        {addedToCart && (
                            <p className="text-sm text-emerald-700 animate-fade-in" role="status">
                                Added to your cart. <Link href="/cart" className="font-semibold underline underline-offset-2">View cart</Link>
                            </p>
                        )}

                        <ul className="grid gap-3 rounded-card border border-line p-4 text-sm">
                            <li className="flex items-start gap-3">
                                <FaMoneyBillWave className="mt-0.5 h-4 w-4 text-brand shrink-0" aria-hidden />
                                <span><span className="font-medium text-ink">Cash on Delivery</span><span className="block text-muted">Pay when your order arrives. No advance payment.</span></span>
                            </li>
                            <li className="flex items-start gap-3">
                                <FaTruck className="mt-0.5 h-4 w-4 text-brand shrink-0" aria-hidden />
                                <span><span className="font-medium text-ink">Delivery across Bangladesh</span><span className="block text-muted">Inside Dhaka 1–3 days · Outside Dhaka 3–5 days</span></span>
                            </li>
                            <li className="flex items-start gap-3">
                                <FaHandHoldingHeart className="mt-0.5 h-4 w-4 text-brand shrink-0" aria-hidden />
                                <span><span className="font-medium text-ink">Handmade</span><span className="block text-muted">Slight natural variations make every piece unique.</span></span>
                            </li>
                        </ul>
                    </div>
                </section>

                {(Object.keys(specifications).length > 0 || inTheBox.length > 0 || careInstructions.length > 0 || highlights.length > 0) && (
                    <ProductDetailsTabs
                        key={product._id}
                        specifications={specifications}
                        inTheBox={inTheBox}
                        careInstructions={careInstructions}
                        highlights={highlights}
                    />
                )}

                {relatedProducts.length > 0 && (
                    <section className="mt-14 md:mt-20">
                        <div className="flex justify-between items-end mb-6 gap-4 flex-wrap">
                            <h2 className="text-xl md:text-2xl font-semibold tracking-tight text-ink">Related Products</h2>
                            <LinkButton href={`/products?category=${product.category}`} variant="secondary" size="sm">
                                View All <FaArrowRight className="h-3 w-3" />
                            </LinkButton>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                            {relatedProducts.map((p: any) => (
                                <ProductCard
                                    key={p._id}
                                    id={p._id}
                                    name={p.name}
                                    image={p.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop'}
                                    price={p.price}
                                    originalPrice={p.originalPrice}
                                    isLiked={likedProducts.has(p._id)}
                                    onToggleLike={toggleLike}
                                />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
};

export default ProductDetails;
