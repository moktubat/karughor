'use client';

import { useQuery } from '@tanstack/react-query';
import { FaArrowRight, FaBoxOpen } from 'react-icons/fa';
import { ProductCard } from '@/components/common/ProductCard';
import { useLikedProducts } from '../../../hooks/useLikedProducts';
import api from '@/lib/api';
import { LinkButton, Skeleton, EmptyState } from '@/components/ui';

const NewArrivals = () => {
    const { likedProducts, toggleLike } = useLikedProducts();

    const { data, isLoading } = useQuery({
        queryKey: ['new-arrivals'],
        queryFn: async () => {
            const res = await api.get('/products?limit=4&sort=-createdAt');
            return res.data.data.products;
        },
        staleTime: 2 * 60 * 1000,
    });

    const products = data || [];

    return (
        <section className="bg-canvas py-12 sm:py-16">
            <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0">
                <div className="flex flex-wrap justify-between items-end mb-6 gap-4">
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">New Arrivals</h2>
                        <p className="mt-1 text-sm text-muted">Fresh from our artisans&apos; workshops</p>
                    </div>
                    <LinkButton href="/products" variant="secondary">
                        View Products <FaArrowRight className="h-3 w-3" />
                    </LinkButton>
                </div>

                <div className="grid gap-3 sm:gap-5 grid-cols-2 lg:grid-cols-4">
                    {isLoading
                        ? Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="rounded-card border border-line bg-surface overflow-hidden">
                                <Skeleton className="aspect-square w-full rounded-none" />
                                <div className="p-4 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/3" /></div>
                            </div>
                        ))
                        : products.length > 0
                            ? products.map((product: any) => (
                                <ProductCard
                                    key={product._id}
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
                            ))
                            : (
                                <div className="col-span-full rounded-card border border-line bg-surface">
                                    <EmptyState icon={<FaBoxOpen />} title="No products yet" description="Add products from the admin panel." />
                                </div>
                            )
                    }
                </div>
            </div>
        </section>
    );
};

export default NewArrivals;
