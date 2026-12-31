import { ArrowLeft, ArrowRight, Database, RefreshCw, ShieldCheck } from 'lucide-react';
import type { Product, StoreCategoryId } from '../types.ts';
import { OFFICIAL_ASSETS } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { OffersCarousel } from './OffersCarousel.tsx';
import { ProductCard } from './ProductCard.tsx';
import { SafeImage } from './SafeImage.tsx';

interface HomeViewProps {
  products: Product[];
  loading: boolean;
  connected: boolean;
  connectionError?: string;
  categoryImages?: Partial<Record<StoreCategoryId, string>>;
  onRetryConnection: () => void;
  onShopCategory: (categoryId: StoreCategoryId) => void;
  onSelectProduct: (product: Product) => void;
  onOpenAdmin: () => void;
}

const MARQUEE_ITEMS_AR = [
  'ألعاب واشتراكات رقمية وبطاقات أصلية لتجربة ألعاب وترفيه استثنائية',
  'ألعاب Xbox واشتراكات Game Pass بتفعيل آمن وسريع',
  'عضوية Fortnite Crew وسكنات وحزم أصلية لحسابك الشخصي',
  'باقات PlayStation Plus الرسمية بجميع فئاتها',
  'عالم الترفيه: Netflix · Disney+ · Shahid · Spotify · YouTube Premium · ChatGPT Plus',
  'خيارات تسليم مرنة: مفتاح تفعيل مباشر أو تفعيل عبر إدارة المتجر',
];

const MARQUEE_ITEMS_EN = [
  'Official digital games, subscriptions & gift cards for an exceptional experience',
  'Xbox Games & Game Pass subscriptions with fast secure activation',
  'Official Fortnite Crew membership, skins & bundles for your personal account',
  'Official PlayStation Plus tiers — Essential, Extra & Deluxe',
  'Entertainment World: Netflix · Disney+ · Shahid · Spotify · YouTube Premium · ChatGPT Plus',
  'Flexible delivery: direct activation key or store-managed activation',
];

const ENTERTAINMENT_BRANDS = [
  'Netflix',
  'Disney+',
  'Shahid',
  'Spotify',
  'YouTube Premium',
  'ChatGPT Plus',
];

export function HomeView({
  products,
  loading,
  connected,
  connectionError,
  categoryImages = {},
  onRetryConnection,
  onShopCategory,
  onSelectProduct,
  onOpenAdmin,
}: HomeViewProps) {
  const { isRtl, t } = useLanguage();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const arrowHover = isRtl ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1';
  const alignStart = isRtl ? 'text-right' : 'text-left';
  const marqueeItems = isRtl ? MARQUEE_ITEMS_AR : MARQUEE_ITEMS_EN;

  const offerProducts = products
    .filter((p) => p.isOffer || p.discountPrice !== null)
    .slice(0, 6);
  const latestProducts = (
    products.filter((p) => p.isNew).length > 0
      ? products.filter((p) => p.isNew)
      : products
  ).slice(0, 6);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 6);

  return (
    <div className="flex flex-col">
      {/* 1. CINEMATIC HERO — Official Anime-Cyberpunk PRO GAMER with Glowing 'L' Headphones */}
      <section className="relative overflow-hidden border-b border-[#C8CBD6]/10 bg-[#040308] pt-[74px]">
        <div className="relative mx-auto max-w-[1440px]">
          <div className="absolute inset-0 overflow-hidden">
            <SafeImage
              src={OFFICIAL_ASSETS.proGamerHero}
              alt={t(
                'شخصية PRO GAMER الرسمية لمتجر LEVEL UP STORE',
                'Official PRO GAMER character for LEVEL UP STORE'
              )}
              priority
              className={`hero-bg-drift h-full w-full object-cover ${
                isRtl
                  ? 'object-[18%_18%] lg:object-left'
                  : 'object-[18%_18%] lg:object-right scale-x-[-1]'
              }`}
            />
            {/* Measured cinematic contrast scrims */}
            <div
              className={`absolute inset-0 ${
                isRtl
                  ? 'bg-gradient-to-l from-[#040308] via-[#040308]/86 to-[#040308]/22 lg:from-[#040308] lg:via-[#040308]/68 lg:to-transparent'
                  : 'bg-gradient-to-r from-[#040308] via-[#040308]/86 to-[#040308]/22 lg:from-[#040308] lg:via-[#040308]/68 lg:to-transparent'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#040308] via-transparent to-[#040308]/45" />
          </div>

          <div className="relative z-10 grid min-h-[560px] lg:min-h-[680px] items-center px-4 sm:px-6 lg:px-12 py-16 lg:py-24">
            <div className="max-w-[610px] section-reveal">
              <p className="mb-4 text-[13px] font-medium tracking-[0.04em] text-[#C8CBD6]">
                <span className="text-[#7C3AED]">●</span>{' '}
                {t(
                  'ألعاب · اشتراكات رقمية رسمية · حسابات خاصة 100%',
                  'Games · Official digital subscriptions · 100% private accounts'
                )}
              </p>

              <h1 className="titanium-gradient-text text-[clamp(2.35rem,4.7vw,4rem)] font-extrabold leading-[1.16]">
                {t(
                  'الوجهة الفاخرة لعالم الألعاب والاشتراكات الرقمية',
                  'The premier destination for gaming & digital subscriptions'
                )}
              </h1>

              <p className="mt-5 max-w-[48ch] text-[16px] leading-[1.8] text-[#B8BBCB]">
                {t(
                  'ألعاب واشتراكات رقمية وبطاقات أصلية لتجربة ألعاب وترفيه استثنائية.',
                  'Official digital games, subscriptions, and gift cards for an exceptional gaming and entertainment experience.'
                )}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onShopCategory('all')}
                  className="btn-primary-lux inline-flex h-12 items-center gap-2.5 rounded-xl px-7 text-[15px] font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t('تسوّق الآن', 'Shop now')}</span>
                  <ArrowIcon className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById('exclusive-offers')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="btn-titanium inline-flex h-12 items-center rounded-xl px-6 text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('استكشف العروض', 'Explore offers')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cinematic 3D Offers Banner directly below Hero (real database discounts only) */}
      <OffersCarousel products={products} onSelectProduct={onSelectProduct} />

      {/* 2. Continuous Luxury Ticker Strip */}
      <div
        className="overflow-hidden border-b border-white/[0.07] bg-[#080612] py-3.5"
        aria-label={t('شريط العروض والمميزات', 'Highlights and offers ticker')}
      >
        <div className="animate-marquee-rtl">
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <div
              key={`${i}-${item.slice(0, 10)}`}
              className="flex items-center gap-7 px-7 text-[13px] font-medium text-[#C8CBD6] whitespace-nowrap"
            >
              <span>{item}</span>
              <span aria-hidden="true" className="text-[#7C3AED]">
                /
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. DISTINCT ARCHITECTURAL STORE EXPERIENCES (All 7 Core Store Worlds) */}
      <section
        id="categories"
        className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10 py-16 lg:py-24 space-y-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4">
          <div>
            <p className="text-[12px] font-medium text-[#9A9DB0] mb-1.5">
              {t('أقسام المتجر الرسمية', 'Official store departments')}
            </p>
            <h2 className="text-[28px] lg:text-[36px] font-extrabold text-white">
              {t('تجارب رقمية مصممة لكل منصة', 'Digital worlds tailored for every platform')}
            </h2>
          </div>
          <p className="inline-flex items-center gap-2 text-[13px] text-[#C8CBD6] shrink-0">
            <ShieldCheck className="h-4 w-4 text-[#7C3AED] shrink-0" />
            <span>
              {t(
                'منتجات رقمية رسمية وأصلية 100%',
                '100% official & original digital products'
              )}
            </span>
          </p>
        </div>

        {/* Experience 1 & 2: Xbox Games (Dominant Wide) + Game Pass Subscriptions (Titanium Feature Band) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <button
            type="button"
            onClick={() => onShopCategory('xbox-games')}
            className={`surface-obsidian surface-obsidian-hover group relative lg:col-span-7 overflow-hidden rounded-2xl ${alignStart} cursor-pointer min-h-[300px] sm:min-h-[340px] flex flex-col justify-end`}
          >
            <SafeImage
              src={categoryImages['xbox-games'] || OFFICIAL_ASSETS.xboxTitanium}
              alt={t('ألعاب Xbox الرسمية', 'Official Xbox Games')}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05040B] via-[#05040B]/55 to-transparent" />
            <div className="relative z-10 p-6 sm:p-8">
              <p dir="ltr" className={`${alignStart} font-mono text-[12px] text-[#C8CBD6] mb-1.5`}>
                01 · Xbox Games
              </p>
              <h3 className="text-[26px] sm:text-[30px] font-extrabold text-white">
                {t('ألعاب Xbox الرقمية', 'Xbox Digital Games')}
              </h3>
              <p className="mt-2 max-w-[44ch] text-[14px] text-[#C8CBD6]">
                {t(
                  'مكتبة الألعاب الرسمية المفعّلة مباشرة لحسابك الشخصي بجودة وأمان كاملين.',
                  'An official library activated directly on your personal account with full security.'
                )}
              </p>
              <span className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-white group-hover:text-[#D8C7FF]">
                <span>{t('استكشف ألعاب Xbox', 'Explore Xbox Games')}</span>
                <ArrowIcon className={`h-4 w-4 transition-transform ${arrowHover}`} />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onShopCategory('game-pass')}
            className={`surface-obsidian surface-obsidian-hover group relative overflow-hidden lg:col-span-5 flex flex-col justify-between rounded-2xl p-6 sm:p-8 ${alignStart} cursor-pointer bg-gradient-to-br from-[#130D26]/95 via-[#0B0816] to-[#06040C]`}
          >
            {categoryImages['game-pass'] && (
              <>
                <SafeImage
                  src={categoryImages['game-pass']}
                  alt={t('اشتراكات Game Pass', 'Game Pass Subscriptions')}
                  className="absolute inset-0 h-full w-full object-cover opacity-45 transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05040B]/95 via-[#0B0816]/72 to-[#0B0816]/55" />
              </>
            )}
            <div className="relative z-10">
              <p dir="ltr" className={`${alignStart} font-mono text-[12px] text-[#9A9DB0] mb-3`}>
                02 · Game Pass Subscriptions
              </p>
              <h3 className="text-[26px] sm:text-[30px] font-extrabold text-white leading-tight">
                {t('اشتراكات Game Pass', 'Game Pass Subscriptions')}
              </h3>
              <p className="mt-3 text-[14px] leading-[1.8] text-[#B8BBCB]">
                {t(
                  'مكتبة ضخمة من الألعاب المتاحة من اليوم الأول على الكونسول والكمبيوتر، بتفعيل رسمي وخاص بحسابك.',
                  'A massive catalog of day-one releases on console and PC, activated officially for your personal account.'
                )}
              </p>
            </div>

            <div className="relative z-10 mt-8 space-y-4">
              <div className="metallic-hairline opacity-70" />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium text-[#C8CBD6]">
                <span>Ultimate</span>
                <span aria-hidden="true" className="text-[#7C3AED]">·</span>
                <span>PC Game Pass</span>
                <span aria-hidden="true" className="text-[#7C3AED]">·</span>
                <span>Core</span>
              </div>
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-white group-hover:text-[#D8C7FF]">
                <span>{t('عرض باقات Game Pass', 'View Game Pass plans')}</span>
                <ArrowIcon className={`h-4 w-4 transition-transform ${arrowHover}`} />
              </span>
            </div>
          </button>
        </div>

        {/* Experience 3, 4 & 6: Fortnite Crew (Editorial Split) + Fortnite Skins + Digital Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch">
          <button
            type="button"
            onClick={() => onShopCategory('fortnite-crew')}
            className={`surface-obsidian surface-obsidian-hover group relative lg:col-span-5 overflow-hidden rounded-2xl ${alignStart} cursor-pointer min-h-[300px] flex flex-col justify-end`}
          >
            <SafeImage
              src={categoryImages['fortnite-crew'] || OFFICIAL_ASSETS.fortniteCyber}
              alt={t('عضوية Fortnite Crew', 'Fortnite Crew Membership')}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05040B] via-[#05040B]/55 to-transparent" />
            <div className="relative z-10 p-6 sm:p-7">
              <p dir="ltr" className={`${alignStart} font-mono text-[12px] text-[#C8CBD6] mb-1`}>
                03 · Fortnite Crew
              </p>
              <h3 className="text-[24px] font-extrabold text-white">
                {t('عضوية Fortnite Crew', 'Fortnite Crew')}
              </h3>
              <p className="mt-1.5 text-[13px] text-[#C8CBD6]">
                {t(
                  'الحزمة الشهرية الرسمية مع الـ Battle Pass والـ V-Bucks.',
                  'The official monthly pack with Battle Pass and V-Bucks.'
                )}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onShopCategory('fortnite-skins')}
            className={`surface-obsidian surface-obsidian-hover group relative overflow-hidden lg:col-span-3 flex flex-col justify-between rounded-2xl p-6 ${alignStart} cursor-pointer bg-gradient-to-b from-[#110C22] to-[#07050E]`}
          >
            {categoryImages['fortnite-skins'] && (
              <>
                <SafeImage
                  src={categoryImages['fortnite-skins']}
                  alt={t('سكنات فورتنايت', 'Fortnite Skins')}
                  className="absolute inset-0 h-full w-full object-cover opacity-45 transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05040B]/95 via-[#0B0816]/70 to-[#0B0816]/50" />
              </>
            )}
            <div className="relative z-10">
              <p dir="ltr" className={`${alignStart} font-mono text-[12px] text-[#9A9DB0] mb-3`}>
                04 · Fortnite Skins
              </p>
              <h3 className="text-[22px] font-extrabold text-white">
                {t('سكنات فورتنايت', 'Fortnite Skins')}
              </h3>
              <p className="mt-2.5 text-[13px] leading-relaxed text-[#B8BBCB]">
                {t(
                  'سكنات وحزم أصلية تُسلَّم رسمياً إلى حسابك الشخصي.',
                  'Original skins and bundles delivered officially to your personal account.'
                )}
              </p>
            </div>
            <div className="relative z-10 mt-8 pt-4 border-t border-white/[0.07]">
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-white group-hover:text-[#D8C7FF]">
                <span>{t('تصفح السكنات', 'Browse skins')}</span>
                <ArrowIcon className={`h-4 w-4 transition-transform ${arrowHover}`} />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onShopCategory('digital-cards')}
            className={`surface-obsidian surface-obsidian-hover group relative md:col-span-2 lg:col-span-4 overflow-hidden rounded-2xl ${alignStart} cursor-pointer min-h-[260px] flex flex-col justify-end`}
          >
            <SafeImage
              src={categoryImages['digital-cards'] || OFFICIAL_ASSETS.digitalVaultCards}
              alt={t('البطاقات الرقمية', 'Digital Cards')}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05040B] via-[#05040B]/50 to-transparent" />
            <div className="relative z-10 p-6 sm:p-7">
              <p dir="ltr" className={`${alignStart} font-mono text-[12px] text-[#C8CBD6] mb-1`}>
                05 · Digital Cards
              </p>
              <h3 className="text-[24px] font-extrabold text-white">
                {t('البطاقات الرقمية', 'Digital Cards')}
              </h3>
              <p className="mt-1.5 text-[13px] text-[#C8CBD6]">
                {t(
                  'بطاقات شحن أصلية بتسليم رقمي سريع.',
                  'Official top-up gift cards with fast digital delivery.'
                )}
              </p>
            </div>
          </button>
        </div>

        {/* Experience 5: PlayStation Plus — Architectural Monolith Full-Width Split */}
        <button
          type="button"
          onClick={() => onShopCategory('playstation-plus')}
          className={`surface-obsidian surface-obsidian-hover group grid w-full grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl ${alignStart} cursor-pointer`}
        >
          <div className="lg:col-span-5 flex flex-col justify-center p-6 sm:p-9 lg:p-11 order-2 lg:order-1">
            <p dir="ltr" className={`${alignStart} font-mono text-[12px] text-[#9A9DB0] mb-2`}>
              06 · PlayStation Plus
            </p>
            <h3 className="text-[28px] lg:text-[32px] font-extrabold text-white">
              {t('بلايستيشن بلس الرسمي', 'Official PlayStation Plus')}
            </h3>
            <p className="mt-3 text-[14px] leading-[1.8] text-[#B8BBCB]">
              {t(
                'ارتقِ بتجربة PlayStation مع عضويات رسمية ومضمونة لحسابك الشخصي بكل سلاسة وأمان.',
                'Elevate your PlayStation experience with official, guaranteed memberships activated smoothly on your personal account.'
              )}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-[13px] font-semibold text-[#C8CBD6]">
              <span>Essential</span>
              <span aria-hidden="true" className="text-[#7C3AED]">·</span>
              <span>Extra</span>
              <span aria-hidden="true" className="text-[#7C3AED]">·</span>
              <span>Deluxe</span>
            </div>
            <span className="mt-7 inline-flex items-center gap-2 text-[14px] font-semibold text-white group-hover:text-[#D8C7FF]">
              <span>{t('استعراض اشتراكات PlayStation', 'Browse PlayStation plans')}</span>
              <ArrowIcon className={`h-4 w-4 transition-transform ${arrowHover}`} />
            </span>
          </div>

          <div className="relative lg:col-span-7 min-h-[240px] sm:min-h-[300px] lg:min-h-[340px] overflow-hidden order-1 lg:order-2">
            <SafeImage
              src={categoryImages['playstation-plus'] || OFFICIAL_ASSETS.psMonolith}
              alt="PlayStation Plus"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.035]"
            />
            <div
              className={`absolute inset-0 via-transparent to-transparent hidden lg:block ${
                isRtl
                  ? 'bg-gradient-to-r from-[#0A0716]/75'
                  : 'bg-gradient-to-l from-[#0A0716]/75'
              }`}
            />
          </div>
        </button>

        {/* Experience 7: عالم الترفيه (Entertainment World) — Dark Cinema Showcase */}
        <button
          type="button"
          onClick={() => onShopCategory('entertainment')}
          className={`surface-obsidian surface-obsidian-hover group relative w-full overflow-hidden rounded-2xl ${alignStart} cursor-pointer min-h-[300px] sm:min-h-[340px] flex flex-col justify-end`}
        >
          <SafeImage
            src={categoryImages['entertainment'] || OFFICIAL_ASSETS.entertainmentCinema}
            alt={t('عالم الترفيه', 'Entertainment World')}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.035]"
          />
          <div
            className={`absolute inset-0 ${
              isRtl
                ? 'bg-gradient-to-l from-[#040308]/95 via-[#040308]/72 to-[#040308]/30'
                : 'bg-gradient-to-r from-[#040308]/95 via-[#040308]/72 to-[#040308]/30'
            }`}
          />
          <div className="relative z-10 p-6 sm:p-10 max-w-[700px]">
            <p dir="ltr" className={`${alignStart} font-mono text-[12px] text-[#C8CBD6] mb-2`}>
              07 · Entertainment World
            </p>
            <h3 className="text-[28px] lg:text-[34px] font-extrabold text-white">
              {t('عالم الترفيه والاشتراكات الخاصة', 'Entertainment & private subscriptions')}
            </h3>
            <p className="mt-2.5 text-[14px] leading-[1.8] text-[#C8CBD6]">
              {t(
                'باقات رسمية لأهم منصات المشاهدة والموسيقى والإنتاجية بتجربة رقمية فاخرة.',
                'Official packages for leading streaming, music, and productivity platforms.'
              )}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-semibold text-[#ECEEF4]">
              {ENTERTAINMENT_BRANDS.map((brand, idx) => (
                <span key={brand} className="inline-flex items-center gap-4">
                  <span>{brand}</span>
                  {idx < ENTERTAINMENT_BRANDS.length - 1 && (
                    <span aria-hidden="true" className="text-[#7C3AED]">·</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </button>
      </section>

      {/* 4. DYNAMIC LIVE SECTIONS: Exclusive Offers · Latest Products · Best Sellers */}
      <div className="border-t border-white/[0.06] bg-[#06040C]/90">
        {loading ? (
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-16">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-[340px] rounded-2xl border border-white/[0.06] bg-[#0B0816] animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : products.length === 0 ? (
          <section
            id="exclusive-offers"
            className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20"
          >
            <div className="surface-obsidian rounded-2xl p-8 sm:p-12 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#C8CBD6]/16 bg-[#130D26] text-[#C8CBD6]">
                <Database className="h-6 w-6" />
              </div>
              <h2 className="text-[22px] sm:text-[26px] font-extrabold text-white">
                {connected
                  ? t(
                      'لا توجد منتجات منشورة في قاعدة البيانات حالياً',
                      'No products published in the database yet'
                    )
                  : t(
                      'الكتالوج المباشر بانتظار ربط Appwrite',
                      'Live catalog awaiting Appwrite connection'
                    )}
              </h2>
              <p className="mx-auto mt-3 max-w-[60ch] text-[14px] leading-[1.85] text-[#B8BBCB]">
                {connected
                  ? t(
                      'تم الاتصال بنجاح بقاعدة Production TablesDB. يمكنك إضافة منتجاتك الرسمية الآن من لوحة الإدارة لتظهر تلقائياً في العروض الحصرية وأحدث المنتجات والأكثر مبيعاً.',
                      'Connected to Production TablesDB. Add your official products from the Admin panel to display them automatically across Exclusive Offers, Latest Releases, and Best Sellers.'
                    )
                  : connectionError ||
                    t(
                      'حرصاً على مصداقية المتجر لا نعرض منتجات وهمية. أضف APPWRITE_API_KEY و APPWRITE_DATABASE_ID في إعدادات الأسرار لعرض منتجاتك الفعلية مباشرة.',
                      'To keep our catalog authentic, no placeholder products are shown. Add APPWRITE_API_KEY and APPWRITE_DATABASE_ID in server secrets to display your live products.'
                    )}
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onRetryConnection}
                  className="btn-titanium inline-flex h-11 items-center gap-2 rounded-xl px-5 text-[14px] font-semibold cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>{t('إعادة فحص الاتصال', 'Retry connection')}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="btn-primary-lux inline-flex h-11 items-center gap-2 rounded-xl px-6 text-[14px] font-semibold text-white cursor-pointer"
                >
                  <span>{t('الدخول إلى لوحة الإدارة', 'Open Admin panel')}</span>
                  <ArrowIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Section 8: Exclusive Offers */}
            {offerProducts.length > 0 && (
              <section
                id="exclusive-offers"
                className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20"
              >
                <div className="flex items-end justify-between gap-4 mb-9">
                  <div>
                    <p className="font-mono text-[12px] text-[#C8CBD6] mb-1.5">
                      08 · Exclusive Offers
                    </p>
                    <h2 className="text-[28px] lg:text-[34px] font-extrabold text-white">
                      {t('العروض الحصرية', 'Exclusive Offers')}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onShopCategory('offers')}
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#C8CBD6] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t('جميع العروض', 'All offers')}</span>
                    <ArrowIcon className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {offerProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={onSelectProduct}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Section 9: Latest Products */}
            {latestProducts.length > 0 && (
              <section
                id="latest-products"
                className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20 border-t border-white/[0.06]"
              >
                <div className="flex items-end justify-between gap-4 mb-9">
                  <div>
                    <p className="font-mono text-[12px] text-[#9A9DB0] mb-1.5">
                      09 · Latest Releases
                    </p>
                    <h2 className="text-[28px] lg:text-[34px] font-extrabold text-white">
                      {t('أحدث المنتجات', 'Latest Releases')}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onShopCategory('all')}
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#C8CBD6] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t('عرض المتجر بالكامل', 'View full catalog')}</span>
                    <ArrowIcon className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {latestProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={onSelectProduct}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Section 10: Best Sellers */}
            {bestSellers.length > 0 && (
              <section
                id="best-sellers"
                className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20 border-t border-white/[0.06]"
              >
                <div className="mb-9">
                  <p className="font-mono text-[12px] text-[#C8CBD6] mb-1.5">
                    10 · Best Sellers
                  </p>
                  <h2 className="text-[28px] lg:text-[34px] font-extrabold text-white">
                    {t('المنتجات الأكثر مبيعاً', 'Best Sellers')}
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {bestSellers.map((product, idx) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      rankIndex={idx}
                      onSelect={onSelectProduct}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
