import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import type { Product } from '../types.ts';
import { formatMoney, getCategoryFallbackImage } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { SafeImage } from './SafeImage.tsx';

interface OffersCarouselProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

const AUTO_INTERVAL_MS = 6000;
const SWIPE_THRESHOLD_PX = 42;

/**
 * World-class cinematic 3D space-luxury Offers Banner displaying ONLY real
 * discounted products from the database. Automatically hides when none exist.
 */
export function OffersCarousel({ products, onSelectProduct }: OffersCarouselProps) {
  const { isRtl, t } = useLanguage();
  const discountedProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.discountPrice !== null &&
          Number.isFinite(p.originalPrice) &&
          p.originalPrice > 0 &&
          p.discountPrice < p.originalPrice
      ),
    [products]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const count = discountedProducts.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(goNext, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [count, paused, goNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX;
    touchStartXRef.current = null;
    setPaused(false);
    if (startX === null || endX === undefined || count <= 1) return;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return;
    // Direction-aware swipe for RTL and LTR
    if (isRtl) {
      if (deltaX > 0) goNext();
      else goPrev();
    } else {
      if (deltaX < 0) goNext();
      else goPrev();
    }
  };

  // Hide banner completely when there are no real discounted offers in database.
  if (count === 0) return null;

  const active = discountedProducts[safeIndex];
  const discountPrice = active.discountPrice as number;
  const discountPercent = Math.round(
    ((active.originalPrice - discountPrice) / active.originalPrice) * 100
  );
  const savingsAmount = active.originalPrice - discountPrice;
  const activeImage = active.imageUrl || getCategoryFallbackImage(active.categoryId);
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <section
      aria-label={t('بانر العروض الحصرية', 'Exclusive offers banner')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden border-b border-white/[0.08] bg-[#040308] py-10 sm:py-12 lg:py-16"
    >
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="offer-3d-stage relative overflow-hidden rounded-3xl border border-[#C8CBD6]/18 bg-[radial-gradient(ellipse_at_top_right,rgba(124,58,237,0.22),transparent_52%),radial-gradient(ellipse_at_bottom_left,rgba(56,189,248,0.16),transparent_54%),linear-gradient(135deg,#0B0718_0%,#05040C_52%,#070D1A_100%)] shadow-[0_34px_90px_-34px_rgba(124,58,237,0.58),0_0_0_1px_rgba(200,203,214,0.06)_inset]">
          {/* Atmospheric Blurred Product Artwork Bleed */}
          <div
            key={`bg-${active.id}`}
            aria-hidden="true"
            className="offer-backdrop-enter pointer-events-none absolute inset-0 overflow-hidden"
          >
            <img
              src={activeImage}
              alt=""
              className="h-full w-full object-cover blur-3xl opacity-75 saturate-125"
            />
            <div className="absolute inset-0 bg-[#05040D]/72" />
          </div>

          {/* 3D Horizon Perspective Grid */}
          <div
            aria-hidden="true"
            className="offer-perspective-grid pointer-events-none absolute inset-x-0 bottom-0 h-56 opacity-45"
          />

          {/* Subtle Volumetric Light Blooms (Purple + Cosmic Cyan) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 right-1/4 h-72 w-72 rounded-full bg-[#7C3AED]/26 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-[#38BDF8]/18 blur-3xl"
          />

          {/* Top metallic hairline accent */}
          <div aria-hidden="true" className="metallic-hairline relative z-10 opacity-80" />

          {/* Main Slide Grid */}
          <div
            key={active.id}
            className="offer-slide-enter relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10 p-6 sm:p-10 lg:p-14"
          >
            {/* Copy & Pricing Column */}
            <div className="offer-text-enter lg:col-span-6 flex flex-col justify-center order-2 lg:order-1">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#7C3AED]/55 bg-[#7C3AED]/20 px-3 py-1 text-[12px] font-bold text-[#EDE9FE] shadow-[0_0_20px_rgba(124,58,237,0.28)]">
                  <Sparkles className="h-3.5 w-3.5 text-[#C4B5FD]" />
                  <span>{t('عرض محدود', 'Limited Offer')}</span>
                </span>
                <span className="text-[12px] font-medium text-[#C8CBD6]">
                  {active.category}
                </span>
                {active.duration && (
                  <>
                    <span aria-hidden="true" className="text-[#6E7287]">·</span>
                    <span className="text-[12px] text-[#9A9DB0]">{active.duration}</span>
                  </>
                )}
              </div>

              <h2 className="titanium-gradient-text text-[28px] sm:text-[36px] lg:text-[44px] font-extrabold leading-[1.16] line-clamp-2">
                {active.name}
              </h2>

              {active.description && (
                <p className="mt-3.5 max-w-[46ch] text-[14.5px] leading-[1.85] text-[#C2C5D4] line-clamp-2">
                  {active.description}
                </p>
              )}

              {/* Pricing Row: Big New Price · Strikethrough Old Price · Real Discount % */}
              <div className="mt-7 flex flex-wrap items-end gap-4">
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium text-[#9A9DB0] mb-1">
                    {t('سعر العرض', 'Offer price')}
                  </span>
                  <span className="font-mono text-[38px] sm:text-[48px] font-extrabold tabular-nums leading-none text-white drop-shadow-[0_0_24px_rgba(124,58,237,0.35)]">
                    {formatMoney(discountPrice, active.currency)}
                  </span>
                </div>

                <div className="flex flex-col pb-1">
                  <span className="font-mono text-[19px] sm:text-[22px] tabular-nums text-[#8D90A1] line-through leading-none">
                    {formatMoney(active.originalPrice, active.currency)}
                  </span>
                </div>

                <span
                  dir="ltr"
                  className="mb-1 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/14 px-3 py-1.5 font-mono text-[14px] font-extrabold tabular-nums text-[#E6F4FF] shadow-[0_0_24px_rgba(56,189,248,0.22)]"
                >
                  -{discountPercent}%
                </span>
              </div>

              <p className="mt-2.5 text-[12.5px] text-[#A7AAB8]">
                {t('توفير حقيقي بقيمة', 'You save')}{' '}
                <span className="font-mono font-semibold tabular-nums text-[#ECEEF4]">
                  {formatMoney(savingsAmount, active.currency)}
                </span>
              </p>

              {/* CTA & Navigation Arrows */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => onSelectProduct(active)}
                  className="btn-primary-lux inline-flex h-12 sm:h-13 items-center gap-2.5 rounded-xl px-8 text-[15px] font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t('تسوق الآن', 'Shop Now')}</span>
                  <ArrowIcon className="h-4.5 w-4.5" />
                </button>

                {count > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label={t('العرض السابق', 'Previous offer')}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C8CBD6]/22 bg-[#070512]/80 text-[#ECEEF4] backdrop-blur-md transition-colors hover:border-[#38BDF8]/55 hover:bg-[#130D26] cursor-pointer"
                    >
                      {isRtl ? (
                        <ChevronRight className="h-5 w-5" />
                      ) : (
                        <ChevronLeft className="h-5 w-5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={t('العرض التالي', 'Next offer')}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C8CBD6]/22 bg-[#070512]/80 text-[#ECEEF4] backdrop-blur-md transition-colors hover:border-[#38BDF8]/55 hover:bg-[#130D26] cursor-pointer"
                    >
                      {isRtl ? (
                        <ChevronLeft className="h-5 w-5" />
                      ) : (
                        <ChevronRight className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 3D Floating Product Showcase Column */}
            <div className="offer-media-enter lg:col-span-6 order-1 lg:order-2 flex items-center justify-center">
              <div className="relative w-full max-w-[540px]">
                {/* Ambient Rim Aura Behind 3D Card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr from-[#7C3AED]/38 via-transparent to-[#38BDF8]/30 blur-2xl opacity-80"
                />

                <button
                  type="button"
                  onClick={() => onSelectProduct(active)}
                  aria-label={t(`عرض تفاصيل ${active.name}`, `View ${active.name}`)}
                  className="offer-3d-frame group relative block w-full overflow-hidden rounded-2xl border border-[#C8CBD6]/28 bg-[#070511] shadow-[0_30px_65px_-20px_rgba(0,0,0,0.9),0_0_40px_-14px_rgba(124,58,237,0.55)] cursor-pointer text-left"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <SafeImage
                      src={activeImage}
                      alt={active.name}
                      fallbackTitle={active.name}
                      priority
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05040B]/70 via-transparent to-white/[0.06]"
                    />
                  </div>

                  {/* Floating Corner Real Discount Tag */}
                  <div
                    dir="ltr"
                    className={`pointer-events-none absolute top-3.5 ${
                      isRtl ? 'left-3.5' : 'right-3.5'
                    } rounded-xl border border-[#38BDF8]/45 bg-[#05040C]/85 px-3 py-1.5 font-mono text-[15px] font-extrabold tabular-nums text-white backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.6)]`}
                  >
                    -{discountPercent}%
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Slide Indicators */}
          {count > 1 && (
            <div
              className="relative z-10 flex items-center justify-center gap-2.5 border-t border-white/[0.07] bg-[#05040C]/65 py-4 backdrop-blur-sm"
              role="tablist"
              aria-label={t('التنقل بين العروض', 'Offers navigation')}
            >
              {discountedProducts.map((item, idx) => {
                const isCurrent = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={t(`عرض ${item.name}`, `Offer: ${item.name}`)}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      isCurrent
                        ? 'w-10 bg-gradient-to-l from-[#38BDF8] via-[#C8CBD6] to-[#7C3AED] shadow-[0_0_12px_rgba(124,58,237,0.7)]'
                        : 'w-2.5 bg-white/22 hover:bg-white/45'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
