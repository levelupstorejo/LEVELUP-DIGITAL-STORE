import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Product } from '../types.ts';
import { formatMoney, getCategoryFallbackImage } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { SafeImage } from './SafeImage.tsx';

interface ProductCardProps {
  product: Product;
  rankIndex?: number;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, rankIndex, onSelect }: ProductCardProps) {
  const { isRtl, t } = useLanguage();
  const effectivePrice =
    product.discountPrice !== null ? product.discountPrice : product.originalPrice;
  const discountPercent =
    product.discountPrice !== null && product.originalPrice > 0
      ? Math.round(
          ((product.originalPrice - product.discountPrice) / product.originalPrice) * 100
        )
      : 0;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <article
      onClick={() => onSelect(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(product);
        }
      }}
      className="surface-obsidian surface-obsidian-hover group flex h-full flex-col overflow-hidden rounded-2xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8CBD6]/60"
    >
      {/* Dominant 4:3 High-Resolution Media Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#06040D]">
        <SafeImage
          src={product.imageUrl || getCategoryFallbackImage(product.categoryId)}
          alt={product.name}
          fallbackTitle={product.name}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0816] via-transparent to-[#040308]/20 opacity-90" />

        {rankIndex !== undefined && (
          <span
            dir="ltr"
            className="absolute top-3.5 left-3.5 font-mono text-[13px] font-bold tabular-nums text-[#ECEEF4] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
          >
            {String(rankIndex + 1).padStart(2, '0')}
          </span>
        )}

        {discountPercent > 0 && (
          <span
            dir="ltr"
            className="absolute top-3.5 right-3.5 font-mono text-[12px] font-semibold tabular-nums text-[#ECEEF4] bg-[#7C3AED]/85 backdrop-blur-sm px-2.5 py-0.5 rounded-md"
          >
            -{discountPercent}%
          </span>
        )}
      </div>

      {/* Crisp Editorial Body with Aligned Baseline */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[12px] text-[#9A9DB0] truncate mb-2">
          <span>{product.category}</span>
          {product.duration && (
            <>
              <span aria-hidden="true">·</span>
              <span>{product.duration}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className={product.inStock ? 'text-[#C8CBD6]' : 'text-[#8D90A1]'}>
            {product.inStock ? t('متوفر', 'In stock') : t('نفذت الكمية', 'Out of stock')}
          </span>
        </div>

        <h3 className="text-[16px] font-bold leading-snug text-white line-clamp-2 group-hover:text-[#D8C7FF] transition-colors">
          {product.name}
        </h3>

        <div className="mt-auto pt-4">
          <div className="metallic-hairline opacity-55 mb-3.5" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-[18px] font-bold tabular-nums text-white">
                {formatMoney(effectivePrice, product.currency)}
              </span>
              {product.discountPrice !== null && (
                <span className="font-mono text-[13px] tabular-nums text-[#7F8296] line-through">
                  {formatMoney(product.originalPrice, product.currency)}
                </span>
              )}
            </div>

            <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#C8CBD6]/16 bg-white/[0.04] px-3 text-[12px] font-semibold text-[#ECEEF4] transition-colors group-hover:border-[#7C3AED] group-hover:bg-[#7C3AED] group-hover:text-white whitespace-nowrap shrink-0">
              <span>{product.inStock ? t('عرض المنتج', 'View') : t('التفاصيل', 'Details')}</span>
              <ArrowIcon
                className={`h-3.5 w-3.5 transition-transform ${
                  isRtl ? 'group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'
                }`}
              />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
