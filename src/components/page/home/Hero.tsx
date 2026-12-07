import Image from 'next/image';
import hero from '@/assets/hero.png';
import { FaHandHoldingHeart, FaMoneyBillWave, FaTruck } from 'react-icons/fa';
import { LinkButton } from '@/components/ui/Button';

const HIGHLIGHTS = [
    { icon: FaHandHoldingHeart, label: 'Handcrafted by artisans' },
    { icon: FaMoneyBillWave, label: 'Cash on Delivery' },
    { icon: FaTruck, label: 'Delivery across Bangladesh' },
];

const Hero = () => {
    return (
        <section className="bg-canvas overflow-hidden">
            <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0 py-10 sm:py-14 lg:py-16 grid items-center gap-8 md:grid-cols-[1.4fr_1fr] md:gap-10">

                {/* Left Content */}
                <div className="text-left animate-page-in">
                    <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-brand-strong ring-1 ring-inset ring-brand/20">
                        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand" />
                        Made in Bangladesh
                    </span>
                    <h1 className="mt-4 text-ink text-[34px] sm:text-5xl lg:text-[58px] font-semibold leading-[1.12] tracking-tight">
                        Discover Bangladesh&apos;s Finest Handcrafted Treasures
                    </h1>

                    <p className="text-muted text-base sm:text-lg leading-relaxed max-w-xl mt-4">
                        From <span className="font-medium text-ink">Jute Rugs</span> to
                        <span className="font-medium text-ink"> Nakshi Kantha</span> — every piece tells a story of Bangladeshi artistry, crafted by skilled artisans and delivered to your doorstep.
                    </p>

                    <div className="flex flex-wrap gap-3 mt-7">
                        <LinkButton href="/products" size="lg">Shop Now</LinkButton>
                        <LinkButton href="/products" size="lg" variant="outline">View All</LinkButton>
                    </div>

                    <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
                        {HIGHLIGHTS.map(({ icon: Icon, label }) => (
                            <li key={label} className="flex items-center gap-2 text-sm text-ink-soft">
                                <Icon className="h-4 w-4 text-brand" aria-hidden />
                                {label}
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Right Image */}
                <div className="relative h-64 sm:h-80 md:h-105">
                    <Image
                        src={hero}
                        alt="Handcrafted products from Bangladesh"
                        fill
                        priority
                        sizes="(max-width: 768px) 100vw, 40vw"
                        style={{ objectFit: 'contain' }}
                    />
                </div>

            </div>
        </section>
    );
};

export default Hero;
