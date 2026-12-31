import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Search, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import type { Product, StoreCategoryId } from '../types.ts';
import { STORE_CATEGORIES, formatMoney, getCategoryFallbackImage } from '../types.ts';
import { SafeImage } from './SafeImage.tsx';

interface SearchOverlayProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onSelectCategory: (categoryId: StoreCategoryId) => void;
}

export function SearchOverlay({
  open,
  products,
  onClose,
  onSelectProduct,
  onSelectCategory,
}: SearchOverlayProps) {
  const { lang, isRtl } = useLanguage();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const matchedCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STORE_CATEGORIES.slice(0, 6);
    return STORE_CATEGORIES.filter(
      (c) =>
        c.labelAr.toLowerCase().includes(q) ||
        c.labelEn.toLowerCase().includes(q) ||
        (c.subBrands || []).some((b) => b.toLowerCase().includes(q))
    );
  }, [query]);

  const matchedProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.platform.toLowerCase().includes(q) ||
          p.productType.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, query]);

  if (!open) return null;

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'البحث في المتجر' : 'Search Store'}
    >
      <div
        className="absolute inset-0 bg-[#040308]/82 backdrop-blur-md"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[680px] overflow-hidden rounded-2xl border border-[#C8CBD6]/18 bg-[#0A0716]/95 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-5 py-4">
          <Search className="h-5 w-5 text-[#C8CBD6] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'ar'
                ? 'ابحث عن Xbox، Game Pass، Fortnite، PlayStation، Netflix...'
                : 'Search Xbox, Game Pass, Fortnite, PlayStation, Netflix...'
            }
            className="flex-1 bg-transparent text-[15px] text-white placeholder:text-[#7F8296] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A7AAB8] hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
            aria-label={lang === 'ar' ? 'إغلاق البحث' : 'Close search'}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-5 space-y-6">
          <div>
            <p className="text-[12px] font-medium text-[#8D90A1] mb-3">
              {lang === 'ar' ? 'الأقسام السريعة' : 'Quick Categories'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {matchedCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.id);
                    onClose();
                  }}
                  className={`flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5 text-[13px] font-medium text-[#ECEEF4] transition-colors hover:border-[#C8CBD6]/30 hover:bg-[#130D26] cursor-pointer ${
                    isRtl ? 'text-right' : 'text-left'
                  }`}
                >
                  <span className="truncate">
                    {lang === 'ar' ? cat.labelAr : cat.labelEn}
                  </span>
                  <ArrowIcon className="h-3.5 w-3.5 text-[#8D90A1] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {products.length > 0 && (
            <div className="border-t border-white/[0.08] pt-5">
              <p className="text-[12px] font-medium text-[#8D90A1] mb-3">
                {lang === 'ar'
                  ? `المنتجات المطابقة (${matchedProducts.length})`
                  : `Matching Products (${matchedProducts.length})`}
              </p>
              {matchedProducts.length === 0 ? (
                <p className="text-[13px] text-[#9A9DB0] py-4 text-center">
                  {lang === 'ar'
                    ? 'لا توجد منتجات تطابق كلمة البحث.'
                    : 'No products match your search.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {matchedProducts.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        onSelectProduct(product);
                        onClose();
                      }}
                      className={`flex w-full items-center gap-3.5 rounded-xl border border-transparent p-2.5 transition-colors hover:border-white/[0.08] hover:bg-white/[0.03] cursor-pointer ${
                        isRtl ? 'text-right' : 'text-left'
                      }`}
                    >
                      <SafeImage
                        src={product.imageUrl || getCategoryFallbackImage(product.categoryId)}
                        alt={product.name}
                        className="h-12 w-16 rounded-lg object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold text-white truncate">
                          {product.name}
                        </p>
                        <p className="text-[12px] text-[#8D90A1]">
                          {product.category} · {product.duration}
                        </p>
                      </div>
                      <span className="font-mono text-[14px] font-semibold tabular-nums text-[#ECEEF4] shrink-0">
                        {formatMoney(product.discountPrice ?? product.originalPrice, product.currency)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
