import { FaCompass } from 'react-icons/fa';
import { LinkButton } from '@/components/ui/Button';

export default function NotFound() {
    return (
        <div className="bg-surface w-full min-h-[70vh] flex items-center justify-center px-4 py-16">
            <div className="max-w-md w-full text-center animate-page-in">

                <p className="text-7xl sm:text-8xl font-semibold tracking-tight text-line select-none" aria-hidden>
                    404
                </p>

                <div className="mx-auto -mt-4 mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand ring-4 ring-surface">
                    <FaCompass className="h-6 w-6" aria-hidden />
                </div>

                <h1 className="text-2xl font-semibold tracking-tight text-ink mb-3">
                    Page Not Found
                </h1>

                <p className="text-muted mb-8 leading-relaxed">
                    Looks like this thread got lost. The page you&apos;re looking for
                    doesn&apos;t exist or has been moved.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <LinkButton href="/" size="lg">Go Home</LinkButton>
                    <LinkButton href="/products" size="lg" variant="secondary">Browse Products</LinkButton>
                </div>

            </div>
        </div>
    );
}
