import { Skeleton } from '@/components/ui/Feedback';

export default function ProductDetailsSkeleton() {
    return (
        <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0 py-8 md:py-10" aria-busy="true">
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
    );
}
