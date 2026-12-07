'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { categoryService } from '@/lib/categoryService';
import { getCategoryIcon } from '@/lib/categoryIcons';
import { STATIC_CATEGORIES } from '@/lib/staticCategories';

const FeaturedCategory = () => {
    const { data: apiCategories } = useQuery({
        queryKey: ['categories'],
        queryFn: categoryService.getAll,
        staleTime: 5 * 60 * 1000,
    });

    // Show static categories immediately; swap to real data when API responds
    const displayCategories =
        apiCategories && apiCategories.length > 0
            ? apiCategories
            : STATIC_CATEGORIES;

    return (
        <section className="bg-surface w-full py-12 sm:py-16">
            <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0">
                <div className="mb-8 text-center">
                    <h2 className="text-ink font-semibold text-2xl sm:text-3xl tracking-tight">Featured Category</h2>
                    <p className="text-muted mt-2 text-sm sm:text-base">Browse our handcrafted collections</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                    {displayCategories.map((cat) => {
                        const IconComponent = getCategoryIcon(cat.icon);
                        return (
                            <Link
                                key={cat._id}
                                href={`/products?category=${cat.slug}`}
                                className="group flex flex-col items-center justify-start p-4 min-h-30 rounded-card border border-line bg-surface text-center shadow-card transition-[border-color,box-shadow,transform] duration-200 ease-out-soft hover:border-brand/40 hover:-translate-y-0.5 hover:shadow-raised"
                            >
                                <div className="w-12 h-12 flex items-center justify-center rounded-full bg-brand-soft group-hover:bg-brand transition-colors duration-200 mb-3 shrink-0">
                                    <IconComponent className="w-5 h-5 text-brand group-hover:text-white transition-colors duration-200" />
                                </div>

                                <span className="text-ink font-semibold text-sm leading-snug line-clamp-2 text-center group-hover:text-brand transition-colors">
                                    {cat.name}
                                </span>

                                {'subCategories' in cat && Array.isArray(cat.subCategories) && cat.subCategories.length > 0 && (
                                    <span className="mt-1 text-muted text-xs">
                                        {cat.subCategories.length} types
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default FeaturedCategory;
