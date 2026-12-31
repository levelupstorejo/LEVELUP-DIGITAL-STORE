import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  KeyRound,
  ShieldAlert,
  ShoppingBag,
  UserCheck,
  Wrench,
} from 'lucide-react';
import type { FulfillmentMethodId, Product } from '../types.ts';
import {
  formatMoney,
  getCategoryFallbackImage,
  getFulfillmentLabels,
} from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { SafeImage } from './SafeImage.tsx';

interface ProductDetailViewProps {
  product: Product;
  onBack: () => void;
  onAddToCart: (
    product: Product,
    fulfillmentMethod: FulfillmentMethodId,
    accountIdentifier?: string
  ) => void;
}

export function ProductDetailView({
  product,
  onBack,
  onAddToCart,
}: ProductDetailViewProps) {
  const { lang, isRtl, t } = useLanguage();
  const fulfillmentLabels = getFulfillmentLabels(lang);
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const allImages = [
    product.imageUrl || getCategoryFallbackImage(product.categoryId),
    ...product.galleryImages.filter((url) => url !== product.imageUrl),
  ].filter(Boolean);

  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // STRICTLY only expose fulfillment options enabled by the store owner for this product.
  const availableOptions = product.fulfillmentOptions;
  const [selectedMethod, setSelectedMethod] = useState<FulfillmentMethodId>(
    availableOptions[0] || 'store_activation'
  );
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  const effectivePrice =
    product.discountPrice !== null ? product.discountPrice : product.originalPrice;
  const savings =
    product.discountPrice !== null
      ? Math.max(0, product.originalPrice - product.discountPrice)
      : 0;
  const discountPercent =
    product.discountPrice !== null && product.originalPrice > 0
      ? Math.round((savings / product.originalPrice) * 100)
      : 0;

  const needsAccountId = selectedMethod === 'customer_account';

  const handleAdd = () => {
    if (!product.inStock) return;
    onAddToCart(
      product,
      selectedMethod,
      needsAccountId ? accountIdentifier.trim() : undefined
    );
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const renderMethodIcon = (method: FulfillmentMethodId) => {
    if (method === 'customer_account')
      return <UserCheck className="h-5 w-5 text-[#C8CBD6] shrink-0" />;
    if (method === 'store_activation')
      return <Wrench className="h-5 w-5 text-[#9333EA] shrink-0" />;
    return <KeyRound className="h-5 w-5 text-[#38BDF8] shrink-0" />;
  };

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10 pt-[108px] pb-16 lg:pb-24">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex items-center gap-2 text-[14px] font-medium text-[#B8BBCB] hover:text-white transition-colors cursor-pointer"
      >
        <BackArrow className="h-4 w-4" />
        <span>{t('العودة إلى المتجر', 'Back to store')}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Product Media Column with Thumbnail Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-[100px] space-y-4">
          <div className="surface-obsidian relative aspect-[4/3] w-full overflow-hidden rounded-2xl">
            <SafeImage
              src={allImages[activeImageIdx] || ''}
              alt={product.name}
              fallbackTitle={product.name}
              priority
              className="h-full w-full object-cover"
            />
            {discountPercent > 0 && (
              <span
                dir="ltr"
                className="absolute top-4 right-4 rounded-lg bg-[#7C3AED]/90 px-3 py-1 font-mono text-[13px] font-bold tabular-nums text-white"
              >
                -{discountPercent}%
              </span>
            )}
          </div>

          {allImages.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {allImages.slice(0, 4).map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`relative aspect-[4/3] overflow-hidden rounded-xl border transition-all cursor-pointer ${
                    activeImageIdx === idx
                      ? 'border-[#C8CBD6] ring-1 ring-[#7C3AED]/60'
                      : 'border-white/[0.08] opacity-65 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={url}
                    alt={`${product.name} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/[0.08] pt-5 text-[13px]">
            <div>
              <p className="text-[#8D90A1] mb-1">{t('القسم', 'Category')}</p>
              <p className="font-semibold text-white">{product.category}</p>
            </div>
            <div>
              <p className="text-[#8D90A1] mb-1">{t('المنصة', 'Platform')}</p>
              <p className="font-semibold text-white">{product.platform}</p>
            </div>
            <div>
              <p className="text-[#8D90A1] mb-1">{t('مدة الاشتراك', 'Duration')}</p>
              <p className="font-semibold text-white">{product.duration}</p>
            </div>
            <div>
              <p className="text-[#8D90A1] mb-1">{t('التوفر', 'Availability')}</p>
              <p className="font-semibold text-[#ECEEF4] tabular-nums">
                {product.inStock
                  ? t(`متوفر (${product.stock})`, `In stock (${product.stock})`)
                  : t('نفذت الكمية', 'Out of stock')}
              </p>
            </div>
          </div>
        </div>

        {/* Contiguous Luxury Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="text-[13px] font-medium text-[#C8CBD6] mb-2">
              {product.productType} · {product.platform}
            </p>
            <h1 className="text-[28px] sm:text-[36px] font-extrabold leading-tight text-white">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-baseline gap-3.5">
              <span className="font-mono text-[34px] font-extrabold tabular-nums text-white">
                {formatMoney(effectivePrice, product.currency)}
              </span>
              {product.discountPrice !== null && (
                <>
                  <span className="font-mono text-[19px] tabular-nums text-[#7F8296] line-through">
                    {formatMoney(product.originalPrice, product.currency)}
                  </span>
                  <span className="text-[13px] font-semibold text-[#C8CBD6]">
                    {t('وفر', 'Save')} {formatMoney(savings, product.currency)}
                  </span>
                </>
              )}
            </div>

            {product.description && (
              <p className="mt-5 text-[15px] leading-[1.9] text-[#C8CBD6] whitespace-pre-line">
                {product.description}
              </p>
            )}
          </div>

          <div className="metallic-hairline opacity-60" />

          {/* Available Activation / Fulfillment Options (Strictly Enabled Ones Only) */}
          <div className="space-y-4">
            <h2 className="text-[16px] font-bold text-white">
              {t('خيارات التفعيل المتاحة لهذا المنتج', 'Available activation options')}
            </h2>

            <div className="flex flex-col gap-3">
              {availableOptions.map((methodId) => {
                const info = fulfillmentLabels[methodId];
                const isSelected = selectedMethod === methodId;
                return (
                  <button
                    key={methodId}
                    type="button"
                    onClick={() => setSelectedMethod(methodId)}
                    className={`flex items-start gap-3.5 rounded-xl border p-4 ${
                      isRtl ? 'text-right' : 'text-left'
                    } transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#7C3AED] bg-[#130D26]/90 shadow-[0_12px_32px_-18px_rgba(124,58,237,0.7)]'
                        : 'border-white/[0.09] bg-[#0A0716] hover:border-[#C8CBD6]/26'
                    }`}
                  >
                    <div className="mt-0.5">{renderMethodIcon(methodId)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-semibold text-white">
                        {info.title}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#A7AAB8]">
                        {info.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {needsAccountId && (
              <div className="rounded-xl border border-[#C8CBD6]/20 bg-[#0D0A1B] p-4 space-y-2.5">
                <label
                  htmlFor="pdp-account-id"
                  className="block text-[13px] font-semibold text-white"
                >
                  {t(
                    'البريد الإلكتروني أو اسم المستخدم للحساب (اختياري الآن)',
                    'Account email or username (optional now)'
                  )}
                </label>
                <input
                  id="pdp-account-id"
                  type="text"
                  value={accountIdentifier}
                  onChange={(e) => setAccountIdentifier(e.target.value)}
                  placeholder={t(
                    'example@domain.com أو Gamertag',
                    'example@domain.com or Gamertag'
                  )}
                  className="h-11 w-full rounded-lg border border-white/14 bg-[#05040B] px-3.5 text-[14px] text-white placeholder:text-[#74778C] focus:border-[#7C3AED] focus:outline-none"
                />
                <p className="flex items-start gap-2 text-[12px] leading-relaxed text-[#C8CBD6]">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-[#38BDF8] mt-0.5" />
                  <span>
                    {t(
                      'لحماية حسابك: لا تكتب كلمة المرور هنا أبداً. لا نخزن كلمات مرور العملاء أو مفاتيح التفعيل داخل قاعدة البيانات.',
                      'For your protection: never enter your password here. We never store customer passwords or activation keys in the database.'
                    )}
                  </span>
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleAdd}
            className="btn-primary-lux flex h-13 w-full items-center justify-center gap-2.5 rounded-xl px-6 text-[16px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {addedFeedback ? (
              <>
                <Check className="h-5 w-5" />
                <span>{t('تمت الإضافة إلى السلة', 'Added to cart')}</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-5 w-5" />
                <span>
                  {product.inStock
                    ? t('إضافة إلى السلة', 'Add to cart')
                    : t('غير متوفر حالياً', 'Currently unavailable')}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
