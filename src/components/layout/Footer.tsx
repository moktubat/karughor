"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaFacebookF, FaInstagram } from "react-icons/fa";

const linkClass = "hover:text-[#f42222] transition-colors duration-300";

const Footer = () => {
    const pathname = usePathname();
    // The admin area has its own shell.
    if (pathname?.startsWith("/admin")) return null;

    return (
        <footer className="bg-canvas text-ink border-t border-line mt-auto">
            <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                {/* Brand */}
                <div className="lg:col-span-2 max-w-sm">
                    <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
                        <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-control bg-brand text-white text-sm font-bold">K</span>
                        Karughor
                    </Link>
                    <p className="mt-3 text-sm text-muted leading-relaxed">
                        Handcrafted treasures from Bangladeshi artisans, delivered to your door with Cash on Delivery.
                    </p>
                </div>

                {/* Footer links */}
                <nav aria-label="Footer">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">Help</p>
                    <ul className="mt-3 space-y-2 text-sm">
                        <li><Link href="/products" className={linkClass}>All Products</Link></li>
                        <li><Link href="/track-order" className={linkClass}>Track Order</Link></li>
                        <li><Link href="/faq" className={linkClass}>FAQ</Link></li>
                        <li><Link href="/privacy-policy" className={linkClass}>Privacy Policy</Link></li>
                    </ul>
                </nav>

                {/* Social links */}
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">Social links</p>
                    <ul className="mt-3 space-y-2 text-sm">
                        <li>
                            <Link href="https://facebook.com" target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${linkClass}`}>
                                <FaFacebookF className="h-3.5 w-3.5" aria-hidden /> Facebook
                            </Link>
                        </li>
                        <li>
                            <Link href="https://instagram.com" target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${linkClass}`}>
                                <FaInstagram className="h-3.5 w-3.5" aria-hidden /> Instagram
                            </Link>
                        </li>
                    </ul>
                </div>
            </div>

            {/* Bottom text */}
            <div className="border-t border-line">
                <div className="max-w-300 mx-auto px-4 sm:px-6 xl:px-0 py-5 flex flex-col sm:flex-row gap-2 items-center justify-between text-xs text-muted">
                    <p>© {new Date().getFullYear()} Karughor. All Rights Reserved.</p>
                    <p className="italic">Developed by Moktubat</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
