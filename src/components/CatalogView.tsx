import { useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import type { Product, StoreCategoryId } from '../types.ts';
import { STORE_CATEGORIES } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { ProductCard } from './ProductCard.tsx';

interface CatalogViewProps {
  products: Product[];
  selectedCategory: StoreCategoryId;
  loading: boolean;
  connected: boolean;
  connectionError?: string;
  onCategoryChange: (cat: StoreCategoryId) => void;
  onSelectProduct: (product: Product) => void;
  onRetryConnection: () => void;
}

export function CatalogView({
  products,
  selectedCategory,
  loading,
  connected,
  connectionError,
  onCategoryChange,
  onSelectProduct,
  onRetryConnection,
}: CatalogViewProps) {
  const { isRtl, t } = useLanguage();
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');

  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      if (selectedCategory === 'offers') {
        if (!p.isOffer && p.discountPrice === null) return false;
      } else if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort(
        (a, b) =>
          (a.discountPrice ?? a.originalPrice) - (b.discountPrice ?? b.originalPrice)
      );
    } else if (sortBy === 'price-desc') {
      list = [...list].sort(
        (a, b) =>
          (b.discountPrice ?? b.originalPrice) - (a.discountPrice ?? a.originalPrice)
      );
    }

    return list;
  }, [products, selectedCategory, sortBy]);

  const activeCategoryDef = STORE_CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10 pt-[108px] pb-16 lg:pb-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-white/[0.08]">
        <div>
          <p
            dir="ltr"
            className={`${isRtl ? 'text-right' : 'text-left'} font-mono text-[12px] text-[#9A9DB0] mb-1.5`}
          >
            {activeCategoryDef ? activeCategoryDef.labelEn : 'LEVEL UP STORE · Catalog'}
          </p>
          <h1 className="titanium-gradient-text text-[32px] lg:text-[42px] font-extrabold">
            {activeCategoryDef
              ? isRtl
                ? activeCategoryDef.labelAr
                : activeCategoryDef.labelEn
              : t('جميع المنتجات الرقمية', 'All Digital Products')}
          </h1>
          <p className="mt-2.5 text-[14px] text-[#B8BBCB] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#7C3AED] shrink-0" />
            <span>
              {t(
                'ألعاب واشتراكات رقمية وبطاقات أصلية 100%',
                '100% official & original digital games, subscriptions & cards'
              )}
            </span>
          </p>
        </div>

        <div className="flex items-center shrink-0">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'price-asc' | 'price-desc')}
            aria-label={t('ترتيب المنتجات', 'Sort products')}
            className="h-11 rounded-xl border border-[#C8CBD6]/14 bg-[#0B0816] px-4 text-[14px] text-white focus:border-[#7C3AED] focus:outline-none"
          >
            <option value="newest">{t('الأحدث', 'Newest')}</option>
            <option value="price-asc">{t('السعر: من الأقل للأعلى', 'Price: Low to High')}</option>
            <option value="price-desc">{t('السعر: من الأعلى للأقل', 'Price: High to Low')}</option>
          </select>
        </div>
      </div>

      {/* Interactive Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto py-6 no-scrollbar">
        <button
          type="button"
          onClick={() => onCategoryChange('all')}
          className={`h-9 rounded-lg px-4 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#7C3AED] text-white'
              : 'border border-white/[0.08] bg-white/[0.025] text-[#B8BBCB] hover:border-[#C8CBD6]/25 hover:text-white'
          }`}
        >
          {t('الكل', 'All')}
        </button>
        {STORE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onCategoryChange(cat.id)}
            className={`h-9 rounded-lg px-4 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-[#7C3AED] text-white'
                : 'border border-white/[0.08] bg-white/[0.025] text-[#B8BBCB] hover:border-[#C8CBD6]/25 hover:text-white'
            }`}
          >
            {isRtl ? cat.labelAr : cat.labelEn}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-[350px] rounded-2xl border border-white/[0.06] bg-[#0B0816] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-obsidian mt-4 rounded-2xl p-10 sm:p-14 text-center">
          <h2 className="text-[22px] font-bold text-white">
            {!connected
              ? t(
                  'بانتظار اتصال Appwrite لعرض المنتجات الحقيقية',
                  'Waiting for Appwrite connection to display live products'
                )
              : t(
                  'لا توجد منتجات مطابقة في هذا القسم حالياً',
                  'No matching products in this category right now'
                )}
          </h2>
          <p className="mt-2.5 text-[14px] text-[#B8BBCB] max-w-[56ch] mx-auto leading-relaxed">
            {!connected
              ? connectionError ||
                t(
                  'أضف متغيرات APPWRITE_API_KEY و APPWRITE_DATABASE_ID في إعدادات الخادم لعرض منتجاتك الفعلية.',
                  'Add APPWRITE_API_KEY and APPWRITE_DATABASE_ID in server secrets to display your live catalog.'
                )
              : t(
                  'لا توجد منتجات في هذا القسم حالياً. جرّب اختيار قسم آخر أو أضف منتجات جديدة من لوحة الإدارة.',
                  'There are no products in this section yet. Try another category or add products from the Admin panel.'
                )}
          </p>
          {!connected && (
            <button
              type="button"
              onClick={onRetryConnection}
              className="btn-titanium mt-6 inline-flex h-11 items-center gap-2 rounded-xl px-6 text-[13px] font-semibold cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>{t('إعادة فحص الاتصال', 'Retry connection')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
}
