'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FaRegHeart, FaStar } from 'react-icons/fa';
import { FaCartPlus, FaHeart } from 'react-icons/fa6';
import Image from 'next/image';
import { MdOutlineRemoveRedEye } from 'react-icons/md';
import { useCartStore } from '@/store/cartStore';
import { useToast } from '@/providers/ToastProvider';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/apiError';
import { cn } from '@/components/ui';

interface ProductCardProps {
    id: string;
    name: string;
    image: string;
    price: number;
    originalPrice?: number;
    salePrice?: string;
    discount?: string;
    rating?: string;
    isLiked?: boolean;
    onToggleLike?: (id: string, e: React.MouseEvent) => void;
    stock?: number;
}

const roundBtn =
    'flex h-10 w-10 items-center justify-center rounded-full bg-surface/95 text-ink-soft shadow-raised ring-1 ring-line ' +
    'transition-[color,transform,background-color] duration-150 ease-out-soft hover:text-brand hover:scale-105 ' +
    'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100';

export const ProductCard: React.FC<ProductCardProps> = ({
    id,
    name,
    image,
    price,
    originalPrice,
    salePrice,
    discount,
    rating = '4.8',
    isLiked = false,
    onToggleLike,
    stock,
}) => {
    const { showError, showSuccess } = useToast();
    const router = useRouter();
    const { addItem, items } = useCartStore();
    const { isAuthenticated } = useAuthStore();

    const numericPrice = price;
    const numericOriginalPrice = originalPrice;

    const displayPrice = salePrice ?? `৳${numericPrice}`;
    const displayOriginalPrice = numericOriginalPrice ? `৳${numericOriginalPrice}` : undefined;
    const displayDiscount = discount ?? (
        numericOriginalPrice && numericPrice < numericOriginalPrice
            ? `${Math.round(((numericOriginalPrice - numericPrice) / numericOriginalPrice) * 100)}% Off`
            : undefined
    );
    const outOfStock = stock === 0;

    const handleLikeClick = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        onToggleLike?.(id, e);

        if (isAuthenticated) {
            try {
                if (isLiked) {
                    await api.delete(`/users/wishlist/${id}`, { withCredentials: true });
                } else {
                    await api.post(`/users/wishlist/${id}`, {}, { withCredentials: true });
                }
            } catch (err: any) {
                const msg = getApiErrorMessage(err, '');
                if (!msg.includes('already')) {
                    showError('Could not update wishlist');
                }
            }
        }
    };

    const handleCartClick = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (stock !== undefined) {
            const existingItem = items.find((item) => item.id === id);
            const currentQty = existingItem?.quantity || 0;

            if (stock === 0) {
                showError('Product is out of stock');
                return;
            }

            if (currentQty >= stock) {
                showError('Stock limit reached');
                return;
            }
        }

        addItem({
            id,
            name,
            image,
            price: numericPrice,
            originalPrice: numericOriginalPrice,
            category: '',
        });

        showSuccess('Added to cart');
    };

    const handleViewClick = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        router.push(`/products/${id}`);
    };

    return (
        <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card transition-[box-shadow,border-color,transform] duration-200 ease-out-soft hover:-translate-y-0.5 hover:border-line-strong hover:shadow-raised">
            <div className="relative aspect-square w-full overflow-hidden bg-canvas">
                <Image
                    src={image}
                    alt={name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className={cn('object-cover transition-transform duration-500 ease-out-soft group-hover:scale-[1.03]', outOfStock && 'opacity-70')}
                />

                <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex flex-col items-start gap-1.5">
                    {displayDiscount && (
                        <span className="rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white shadow-card">{displayDiscount}</span>
                    )}
                    {outOfStock && (
                        <span className="rounded-full bg-ink/85 px-2.5 py-1 text-xs font-semibold text-white">Out of stock</span>
                    )}
                </div>

                {/* Actions sit above the stretched link. Always visible on touch; on hover/focus with a mouse. */}
                <div className="absolute right-2.5 top-2.5 z-20">
                    <button
                        type="button"
                        onClick={handleLikeClick}
                        className={cn(roundBtn, isLiked && 'text-brand')}
                        aria-label={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
                        aria-pressed={isLiked}
                    >
                        {isLiked ? <FaHeart className="h-4 w-4" /> : <FaRegHeart className="h-4 w-4" />}
                    </button>
                </div>
                <div className="absolute bottom-2.5 right-2.5 z-20 flex gap-2 transition-opacity duration-200 ease-out-soft md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                    <button
                        type="button"
                        onClick={handleViewClick}
                        className={cn(roundBtn, 'hidden md:flex')}
                        aria-label="View product"
                    >
                        <MdOutlineRemoveRedEye className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={handleCartClick}
                        disabled={outOfStock}
                        className={cn(roundBtn, 'bg-brand text-white ring-brand hover:bg-brand-strong hover:text-white')}
                        aria-label="Add to cart"
                    >
                        <FaCartPlus className="h-4 w-4" />
                    </button>
                </div>
            </div>

            <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                <h3 className="line-clamp-2 flex-1 text-sm sm:text-[15px] font-medium leading-snug text-ink">
                    {/* Stretched link: the whole card opens the product. */}
                    <Link href={`/products/${id}`} className="after:absolute after:inset-0 after:content-[''] after:rounded-card focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand focus-visible:after:ring-offset-2">
                        {name}
                    </Link>
                </h3>

                <div className="flex items-end justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-base font-semibold text-ink tabular-nums">{displayPrice}</span>
                        {displayOriginalPrice && (
                            <span className="text-xs text-muted line-through tabular-nums">{displayOriginalPrice}</span>
                        )}
                    </div>
                    <span className="flex items-center gap-1 text-xs text-muted shrink-0">
                        <FaStar className="h-3 w-3 text-amber-400" aria-hidden />
                        {rating}
                    </span>
                </div>
            </div>
        </article>
    );
};
