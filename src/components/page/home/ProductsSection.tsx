'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { FaBoxOpen } from 'react-icons/fa';
import { useLikedProducts } from '../../../hooks/useLikedProducts';
import { ProductCard } from '@/components/common/ProductCard';
import api from '@/lib/api';
import { Button, Skeleton, EmptyState } from '@/components/ui';

const INITIAL_DISPLAY = 12;
const LOAD_MORE_COUNT = 8;

const ProductsSection = () => {
    const { likedProducts, toggleLike } = useLikedProducts();
    const [visibleCount, setVisibleCount] = useState(INITIAL_DISPLAY);
    const router = useRouter();

    const { data, isLoading } = useQuery({
        queryKey: ['popular-products'],
        queryFn: async () => {
            const res = await api.get('/products?limit=20&sort=-createdAt');
            return res.data.data.products;
        },
        staleTime: 2 * 60 * 1000,
    });

    const products = data || [];
    const allProductsVisible = visibleCount >= products.length;

    const handleLoadMore = () => {
        if (allProductsVisible) {
            router.push('/products');
        } else {
            setVisibleCount((prev) => prev + LOAD_MORE_COUNT);
        }
    };

    return (
        <section className="bg-surface w-full py-12 sm:py-16">
            <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0 flex flex-col items-center gap-8 sm:gap-10">
                <div className="text-center">
                    <h2 className="text-ink text-2xl sm:text-3xl font-semibold tracking-tight">
                        Popular Products on Karughor
                    </h2>
                    <p className="text-muted text-sm sm:text-base mt-2">
                        Discover the top trending handcrafted products
                    </p>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 w-full">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <div key={i} className="rounded-card border border-line overflow-hidden">
                                <Skeleton className="aspect-square w-full rounded-none" />
                                <div className="p-4 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/3" /></div>
                            </div>
                        ))}
                    </div>
                ) : products.length === 0 ? (
                    <EmptyState icon={<FaBoxOpen />} title="No products yet" description="Add products from the admin panel." />
                ) : (
                    <>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 w-full">
                            {products.slice(0, visibleCount).map((product: any) => (
                                <div key={product._id} className="animate-fade-in">
                                    <ProductCard
                                        id={product._id}
                                        name={product.name}
                                        image={product.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop'}
                                        price={product.price}
                                        originalPrice={product.originalPrice}
                                        rating={product.rating}
                                        isLiked={likedProducts.has(product._id)}
                                        onToggleLike={toggleLike}
                                        stock={product.stock}
                                    />
                                </div>
                            ))}
                        </div>

                        <Button variant="outline" size="lg" onClick={handleLoadMore}>
                            {allProductsVisible ? 'View All Products' : 'Load More'}
                        </Button>
                    </>
                )}
            </div>
        </section>
    );
};

export default ProductsSection;
