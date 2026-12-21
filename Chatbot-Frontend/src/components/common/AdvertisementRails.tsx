import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { api } from "../../api";
import type { PublicAdvertisement } from "../../types";

function isExternalUrl(url: string): boolean {
    return /^https?:\/\//i.test(url.trim());
}

function AdCard({ ad, compact = false }: { ad: PublicAdvertisement; compact?: boolean }) {
    const external = isExternalUrl(ad.targetUrl);
    return (
        <a
            href={ad.targetUrl}
            target={external ? "_blank" : undefined}
            rel={external ? "sponsored noopener noreferrer" : "sponsored"}
            aria-label={`Quảng cáo: ${ad.title}`}
            className={`group block overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 ${
                compact ? "flex items-center gap-3 p-2.5" : "w-40"
            }`}
        >
            <div className={compact ? "h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100" : "aspect-[3/4] w-full overflow-hidden bg-slate-100"}>
                <img
                    src={ad.imageUrl}
                    alt={ad.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
            </div>
            <div className={compact ? "min-w-0 flex-1" : "p-2.5"}>
                <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="inline-flex rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
                        Quảng cáo
                    </span>
                    {external && <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />}
                </div>
                <p className="line-clamp-2 text-xs font-semibold leading-snug text-slate-900 dark:text-slate-100">
                    {ad.title}
                </p>
            </div>
        </a>
    );
}

export function AdvertisementRails() {
    const [ads, setAds] = useState<PublicAdvertisement[]>([]);

    useEffect(() => {
        let active = true;
        api.getPublicAdvertisements()
            .then((res) => {
                if (active) setAds(res.items ?? []);
            })
            .catch(() => {
                if (active) setAds([]);
            });
        return () => {
            active = false;
        };
    }, []);

    if (ads.length === 0) return null;

    const leftAd = ads.find((a) => a.placement === "left");
    const rightAd = ads.find((a) => a.placement === "right");

    return (
        <>
            {/* Desktop wide rails (>= 1536px): outside max-w-7xl content, never overlaps or causes horizontal scroll */}
            {leftAd && (
                <aside
                    aria-label="Quảng cáo bên trái"
                    className="pointer-events-auto fixed left-3 top-28 z-20 hidden 2xl:block"
                >
                    <AdCard ad={leftAd} />
                </aside>
            )}
            {rightAd && (
                <aside
                    aria-label="Quảng cáo bên phải"
                    className="pointer-events-auto fixed right-3 top-28 z-20 hidden 2xl:block"
                >
                    <AdCard ad={rightAd} />
                </aside>
            )}

            {/* Smaller viewports (< 1536px): compact inline section in normal document flow */}
            <section
                aria-label="Khu vực quảng cáo"
                className="mx-auto my-6 max-w-7xl px-4 sm:px-6 2xl:hidden"
            >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {leftAd && <AdCard ad={leftAd} compact />}
                    {rightAd && <AdCard ad={rightAd} compact />}
                </div>
            </section>
        </>
    );
}
