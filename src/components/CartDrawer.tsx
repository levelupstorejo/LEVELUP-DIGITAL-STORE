import { apiUrl } from '../api.ts';
import { useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, OrderRecord, PaymentMethodId } from '../types.ts';
import {
  CLIQ_PAYMENT_CONFIG,
  formatMoney,
  getFulfillmentLabels,
  getPaymentMethodLabels,
  getPaymentStatusLabels,
} from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { SafeImage } from './SafeImage.tsx';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onRemove: (index: number) => void;
  onOrderCreated: (order: OrderRecord) => void;
  onGoToTrack: (orderNumber: string, phone: string) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onOrderCreated,
  onGoToTrack,
}: CartDrawerProps) {
  const { lang, isRtl, t } = useLanguage();
  const fulfillmentLabels = getFulfillmentLabels(lang);
  const paymentMethodLabels = getPaymentMethodLabels(lang);
  const paymentStatusLabels = getPaymentStatusLabels(lang);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('cliq');
  const [customerNote, setCustomerNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [cliqCopied, setCliqCopied] = useState(false);

  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(
    `cliq-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  const rotateIdempotencyKey = () => {
    idempotencyKeyRef.current = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  };

  if (!open) return null;

  const currency = items[0]?.currency || 'JOD';
  const originalSubtotal = items.reduce(
    (acc, it) => acc + it.originalPrice * it.quantity,
    0
  );
  const totalAmount = items.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0);
  const totalDiscount = Math.max(0, originalSubtotal - totalAmount);

  const isCliq = paymentMethod === 'cliq';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting || createdOrder) return;
    submitLockRef.current = true;
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          paymentMethod,
          customerNote: isCliq ? '' : customerNote,
          idempotencyKey: idempotencyKeyRef.current,
          items: items.map((it) => ({
            productId: it.productId,
            quantity: it.quantity,
            fulfillmentMethod: it.fulfillmentMethod,
            accountIdentifier: it.accountIdentifier,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || t('تعذر إرسال الطلب.', 'Could not submit order.'));
      } else if (data.order) {
        setCreatedOrder(data.order);
        onOrderCreated(data.order);
      }
    } catch {
      setError(
        t(
          'حدث خطأ في الاتصال بالخادم. يرجى المحاولة مجدداً.',
          'Connection error. Please try again.'
        )
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleCopyCliqAlias = async () => {
    try {
      await navigator.clipboard.writeText(CLIQ_PAYMENT_CONFIG.alias);
      setCliqCopied(true);
      setTimeout(() => setCliqCopied(false), 2600);
    } catch {
      // Fallback selection copy for restricted iframe clipboard permissions
      try {
        const temp = document.createElement('textarea');
        temp.value = CLIQ_PAYMENT_CONFIG.alias;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        setCliqCopied(true);
        setTimeout(() => setCliqCopied(false), 2600);
      } catch {
        // Ignore if copy is blocked entirely
      }
    }
  };

  const handleCopyOrder = async () => {
    if (!createdOrder) return;
    try {
      await navigator.clipboard.writeText(createdOrder.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleClose = () => {
    setError('');
    if (createdOrder) {
      rotateIdempotencyKey();
    }
    setCreatedOrder(null);
    setCliqCopied(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t('سلة المشتريات', 'Shopping cart')}
    >
      <div
        className="absolute inset-0 bg-[#040308]/78 backdrop-blur-sm"
        onClick={handleClose}
      />

      <aside
        className={`relative z-10 flex h-full w-full max-w-[470px] flex-col ${
          isRtl ? 'border-r' : 'border-l'
        } border-[#C8CBD6]/14 bg-[#080614] shadow-2xl`}
      >
        <div className="flex h-[72px] items-center justify-between border-b border-white/[0.08] px-5">
          <div className="flex items-center gap-2.5 text-white">
            <ShoppingBag className="h-5 w-5 text-[#7C3AED]" />
            <h2 className="text-[17px] font-bold">{t('سلة المشتريات', 'Shopping cart')}</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#B8BBCB] hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
            aria-label={t('إغلاق السلة', 'Close cart')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {createdOrder ? (
            <div className="flex flex-col items-center text-center py-6">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#C8CBD6]/20 bg-[#130D26] text-[#ECEEF4]">
                <CheckCircle2 className="h-8 w-8 text-[#7C3AED]" />
              </div>
              <h3 className="text-[22px] font-extrabold text-white">
                {t('تم تسجيل طلبك بنجاح', 'Your order has been placed')}
              </h3>
              <p className="mt-2 text-[14px] text-[#B8BBCB]">
                {t(
                  'احتفظ برقم الطلب الفريد لمتابعة حالة الدفع والتفعيل والتسليم.',
                  'Save your unique order number to track payment, activation, and delivery status.'
                )}
              </p>

              <div className="mt-6 w-full rounded-xl border border-[#C8CBD6]/20 bg-[#0D0A1B] p-4">
                <p className="text-[12px] text-[#9A9DB0] mb-1">
                  {t('رقم الطلب الفريد', 'Unique order number')}
                </p>
                <div className="flex items-center justify-center gap-2">
                  <span
                    dir="ltr"
                    className="font-mono text-[20px] font-bold tabular-nums text-white"
                  >
                    {createdOrder.orderNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyOrder}
                    className="rounded-md p-1.5 text-[#C8CBD6] hover:bg-white/10 hover:text-white cursor-pointer"
                    aria-label={t('نسخ رقم الطلب', 'Copy order number')}
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
                {copied && (
                  <p className="mt-1 text-[12px] text-[#C8CBD6]">{t('تم النسخ', 'Copied')}</p>
                )}
              </div>

              <div
                className={`mt-5 w-full space-y-2.5 border-t border-white/[0.08] pt-4 text-[13px] ${
                  isRtl ? 'text-right' : 'text-left'
                }`}
              >
                <div className="flex justify-between">
                  <span className="text-[#8D90A1]">{t('العميل', 'Customer')}</span>
                  <span className="text-white font-medium">{createdOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8D90A1]">{t('طريقة الدفع', 'Payment method')}</span>
                  <span className="text-[#ECEEF4]">
                    {paymentMethodLabels[createdOrder.paymentMethod as PaymentMethodId] ||
                      createdOrder.paymentMethod ||
                      t('التنسيق مع الإدارة', 'Coordinate with store team')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8D90A1]">{t('حالة الدفع', 'Payment status')}</span>
                  <span className="text-[#C4B5FD] font-semibold">
                    {paymentStatusLabels[createdOrder.paymentStatus]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8D90A1]">{t('الإجمالي', 'Total')}</span>
                  <span className="font-mono tabular-nums text-white font-bold">
                    {formatMoney(createdOrder.totalAmount, createdOrder.currency)}
                  </span>
                </div>
                {createdOrder.paymentMethod === 'cliq' && (
                  <p className="mt-3 rounded-xl border border-[#7C3AED]/30 bg-[#130D26]/80 p-3 text-[12px] leading-relaxed text-[#D6D9E6]">
                    {t(
                      'تم استلام طلبك بحالة "بانتظار الدفع". سيقوم فريق المتجر بمراجعة تحويل CliQ وتأكيد الدفع قبل بدء التجهيز والتسليم.',
                      'Your order is recorded as "Awaiting payment". Our team will verify your CliQ transfer before processing and delivery.'
                    )}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  const num = createdOrder.orderNumber;
                  const ph = createdOrder.customerPhone;
                  handleClose();
                  onGoToTrack(num, ph);
                }}
                className="btn-primary-lux mt-7 h-12 w-full rounded-xl text-[14px] font-bold text-white cursor-pointer"
              >
                {t('متابعة حالة الطلب الآن', 'Track order status now')}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="h-10 w-10 text-[#6F7286] mb-3" />
              <p className="text-[16px] font-semibold text-white">
                {t('السلة فارغة حالياً', 'Your cart is empty')}
              </p>
              <p className="mt-1.5 text-[13px] text-[#9A9DB0]">
                {t(
                  'اختر أي منتج رقمي وأضفه إلى السلة لإتمام طلبك.',
                  'Pick any digital product and add it to your cart to place an order.'
                )}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                {items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.fulfillmentMethod}-${idx}`}
                    className="flex gap-3.5 rounded-xl border border-white/[0.08] bg-[#0D0A1B] p-3"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackTitle={item.name}
                      className="h-16 w-20 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[14px] font-semibold text-white line-clamp-1">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemove(idx)}
                          className="text-[#8D90A1] hover:text-rose-300 transition-colors cursor-pointer"
                          aria-label={t('حذف من السلة', 'Remove from cart')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#9A9DB0]">
                        {fulfillmentLabels[item.fulfillmentMethod].short} · {item.duration}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(idx, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-white/12 text-white hover:bg-white/10 cursor-pointer"
                            aria-label={t('تقليل الكمية', 'Decrease quantity')}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="font-mono text-[13px] tabular-nums w-5 text-center text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(idx, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-white/12 text-white hover:bg-white/10 cursor-pointer"
                            aria-label={t('زيادة الكمية', 'Increase quantity')}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="font-mono text-[14px] font-bold tabular-nums text-white">
                          {formatMoney(item.unitPrice * item.quantity, item.currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4 border-t border-white/[0.08] pt-5">
                <h3 className="text-[15px] font-bold text-white">
                  {t('بيانات إتمام الطلب', 'Checkout details')}
                </h3>
                <div>
                  <label htmlFor="checkout-name" className="block text-[12px] text-[#B8BBCB] mb-1.5">
                    {t('الاسم الكامل *', 'Full name *')}
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t('أدخل اسمك الكامل', 'Enter your full name')}
                    className="h-11 w-full rounded-lg border border-white/14 bg-[#05040B] px-3.5 text-[14px] text-white placeholder:text-[#74778C] focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-phone" className="block text-[12px] text-[#B8BBCB] mb-1.5">
                    {t('رقم الهاتف / واتساب *', 'Phone / WhatsApp *')}
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    dir="ltr"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+965 XXXXXXXX"
                    className={`h-11 w-full rounded-lg border border-white/14 bg-[#05040B] px-3.5 text-[14px] text-white ${
                      isRtl ? 'text-right' : 'text-left'
                    } placeholder:text-[#74778C] focus:border-[#7C3AED] focus:outline-none`}
                  />
                </div>
                <div>
                  <label htmlFor="checkout-pay" className="block text-[12px] text-[#B8BBCB] mb-1.5">
                    {t('طريقة الدفع المفضلة', 'Preferred payment method')}
                  </label>
                  <select
                    id="checkout-pay"
                    value={paymentMethod}
                    onChange={(e) => {
                      setPaymentMethod(e.target.value as PaymentMethodId);
                      rotateIdempotencyKey();
                    }}
                    className="h-11 w-full rounded-lg border border-white/14 bg-[#05040B] px-3.5 text-[14px] text-white focus:border-[#7C3AED] focus:outline-none"
                  >
                    {Object.entries(paymentMethodLabels).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                {isCliq ? (
                  <div className="rounded-2xl border border-[#7C3AED]/40 bg-gradient-to-b from-[#130D26] via-[#0C081B] to-[#080512] p-4 space-y-4 shadow-[0_0_32px_rgba(124,58,237,0.12)]">
                    {/* Official CliQ header + Bank */}
                    <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-11 min-w-[78px] items-center justify-center rounded-xl border border-[#C8CBD6]/22 bg-[#05040B] px-3"
                          aria-label="CliQ"
                        >
                          <span
                            dir="ltr"
                            className="text-[19px] font-black tracking-tight text-white"
                          >
                            CliQ
                          </span>
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-white">
                            {t(
                              `${CLIQ_PAYMENT_CONFIG.bankNameAr} (${CLIQ_PAYMENT_CONFIG.bankNameEn})`,
                              `${CLIQ_PAYMENT_CONFIG.bankNameEn} (${CLIQ_PAYMENT_CONFIG.bankNameAr})`
                            )}
                          </p>
                          <p className="text-[11px] text-[#9A9DB0]">
                            {t('العملة: الدينار الأردني (JOD)', 'Currency: Jordanian Dinar (JOD)')}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Alias & Copy button */}
                    <div className="rounded-xl border border-[#C8CBD6]/16 bg-[#05040B]/90 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] text-[#9A9DB0]">
                          {t('معرّف CliQ', 'CliQ Alias')}
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono text-[18px] font-extrabold tracking-wider text-white"
                        >
                          {CLIQ_PAYMENT_CONFIG.alias}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyCliqAlias}
                        className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/35 bg-[#38BDF8]/10 px-3 text-[12px] font-bold text-[#ECEEF4] transition-colors hover:border-[#38BDF8]/65 hover:bg-[#38BDF8]/16 cursor-pointer"
                      >
                        {cliqCopied ? (
                          <Check className="h-3.5 w-3.5 text-[#38BDF8]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#38BDF8]" />
                        )}
                        <span>
                          {cliqCopied
                            ? t('تم نسخ معرّف CliQ بنجاح', 'CliQ alias copied successfully')
                            : t('نسخ معرّف CliQ', 'Copy CliQ Alias')}
                        </span>
                      </button>
                    </div>

                    {/* Amount due */}
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0B0816] px-3.5 py-2.5">
                      <span className="text-[12px] text-[#B8BBCB]">
                        {t('إجمالي المبلغ المطلوب', 'Total amount due')}
                      </span>
                      <div className={isRtl ? 'text-left' : 'text-right'}>
                        <span className="font-mono text-[18px] font-extrabold tabular-nums text-white">
                          {formatMoney(totalAmount, currency)}
                        </span>
                        {currency !== CLIQ_PAYMENT_CONFIG.currency && (
                          <p className="text-[10px] text-[#9A9DB0]">
                            {t(
                              'التحويل بالدينار الأردني (JOD)',
                              'Transfer in Jordanian Dinar (JOD)'
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Exact 6-step customer instructions */}
                    <div className="space-y-2">
                      <p className="text-[12px] font-bold text-[#ECEEF4]">
                        {t('تعليمات الدفع عبر CliQ', 'CliQ Payment Instructions')}
                      </p>
                      <ol className="space-y-1.5 text-[12px] leading-relaxed text-[#C8CBD6]">
                        {[
                          t('افتح تطبيق البنك.', 'Open your banking app.'),
                          t('اختر خدمة CliQ.', 'Select the CliQ service.'),
                          t(
                            `أدخل المعرّف ${CLIQ_PAYMENT_CONFIG.alias}.`,
                            `Enter alias ${CLIQ_PAYMENT_CONFIG.alias}.`
                          ),
                          t(
                            'تحقق من اسم المستفيد قبل التحويل.',
                            'Verify the beneficiary name before transferring.'
                          ),
                          t('حوّل المبلغ المطلوب.', 'Transfer the required amount.'),
                          t(
                            'ارجع للمتجر واضغط "تم الدفع".',
                            'Return to the store and press "Payment Sent".'
                          ),
                        ].map((step, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#7C3AED]/45 bg-[#7C3AED]/15 font-mono text-[11px] font-bold text-white">
                              {i + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="checkout-note" className="block text-[12px] text-[#B8BBCB] mb-1.5">
                      {t(
                        'ملاحظات إضافية (لا تكتب كلمات مرور أبداً)',
                        'Additional notes (never enter passwords)'
                      )}
                    </label>
                    <textarea
                      id="checkout-note"
                      rows={2}
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      placeholder={t(
                        'وقت التواصل المفضل أو تفاصيل إضافية...',
                        'Preferred contact time or extra details...'
                      )}
                      className="w-full rounded-lg border border-white/14 bg-[#05040B] p-3 text-[14px] text-white placeholder:text-[#74778C] focus:border-[#7C3AED] focus:outline-none resize-none"
                    />
                  </div>
                )}

                {error && (
                  <p className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-3 text-[13px] text-rose-200">
                    {error}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {!createdOrder && items.length > 0 && (
          <div className="border-t border-white/[0.08] bg-[#0B0816] p-5 space-y-2.5">
            {totalDiscount > 0 && (
              <div className="flex items-center justify-between text-[13px] text-[#C8CBD6]">
                <span>{t('قيمة الخصم', 'Discount')}</span>
                <span className="font-mono tabular-nums">
                  -{formatMoney(totalDiscount, currency)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between pb-2">
              <span className="text-[14px] text-[#B8BBCB]">{t('الإجمالي', 'Total')}</span>
              <span className="font-mono text-[22px] font-extrabold tabular-nums text-white">
                {formatMoney(totalAmount, currency)}
              </span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="btn-primary-lux h-12 w-full rounded-xl text-[15px] font-bold text-white disabled:opacity-55 cursor-pointer"
            >
              {submitting
                ? t('جاري تسجيل الطلب...', 'Submitting order...')
                : isCliq
                  ? t('تم الدفع', 'Payment Sent')
                  : t('تأكيد وإرسال الطلب', 'Confirm & place order')}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
