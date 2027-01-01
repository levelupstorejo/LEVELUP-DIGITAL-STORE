import { apiUrl } from '../api.ts';
import { useState } from 'react';
import { Check, Copy, Search, Eye, EyeOff } from 'lucide-react';
import type { DeliveryStatus, OrderRecord, PaymentMethodId } from '../types.ts';
import {
  formatMoney,
  getActivationStatusLabels,
  getDeliveryStatusLabels,
  getFulfillmentLabels,
  getPaymentMethodLabels,
  getPaymentStatusLabels,
} from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface OrderTrackingViewProps {
  initialOrderNumber?: string;
  initialPhone?: string;
}

const PROGRESS_STEPS: DeliveryStatus[] = [
  'pending',
  'processing',
  'ready',
  'delivered',
];

export function OrderTrackingView({
  initialOrderNumber = '',
  initialPhone = '',
}: OrderTrackingViewProps) {
  const { lang, isRtl, t } = useLanguage();
  const activationLabels = getActivationStatusLabels(lang);
  const deliveryLabels = getDeliveryStatusLabels(lang);
  const fulfillmentLabels = getFulfillmentLabels(lang);
  const paymentMethodLabels = getPaymentMethodLabels(lang);
  const paymentStatusLabels = getPaymentStatusLabels(lang);

  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [delivery, setDelivery] = useState<{ kind: 'key' | 'instructions'; value: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showDeliveryKey, setShowDeliveryKey] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOrder(null);
    setDelivery(null);
    setCopied(false);
    setShowDeliveryKey(false);
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/orders/track'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || t('تعذر العثور على الطلب.', 'Order not found.'));
      } else {
        setOrder(data.order);
        if (
          data.delivery &&
          (data.delivery.kind === 'key' || data.delivery.kind === 'instructions') &&
          typeof data.delivery.value === 'string' &&
          data.delivery.value.length > 0 &&
          data.order?.paymentStatus === 'paid' &&
          data.order?.deliveryStatus === 'delivered'
        ) {
          setDelivery(data.delivery);
        }
      }
    } catch {
      setError(
        t('تعذر الاتصال بالخادم حالياً.', 'Unable to reach the server right now.')
      );
    } finally {
      setLoading(false);
    }
  };

  const currentStepIdx = order ? PROGRESS_STEPS.indexOf(order.deliveryStatus) : -1;

  return (
    <div className="mx-auto w-full max-w-[840px] px-4 sm:px-6 lg:px-8 pt-[112px] pb-20">
      <div className="text-center mb-10">
        <p className="font-mono text-[12px] text-[#9A9DB0] mb-2">ORDER TRACKING</p>
        <h1 className="titanium-gradient-text text-[32px] sm:text-[40px] font-extrabold">
          {t('طلباتي ومتابعة التنفيذ', 'Track your order')}
        </h1>
        <p className="mt-2.5 text-[14px] text-[#B8BBCB]">
          {t(
            'أدخل رقم الطلب الفريد ورقم الهاتف المرتبط به لعرض حالة الدفع والتفعيل والتسليم.',
            'Enter your unique order number and phone number to check payment, activation, and delivery status.'
          )}
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="surface-obsidian rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="track-number" className="block text-[13px] text-[#C8CBD6] mb-2">
              {t('رقم الطلب', 'Order number')}
            </label>
            <input
              id="track-number"
              type="text"
              required
              dir="ltr"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="LU-20261231-XXXX"
              className={`h-11 w-full rounded-xl border border-white/14 bg-[#05040B] px-3.5 font-mono text-[14px] text-white ${
                isRtl ? 'text-right' : 'text-left'
              } placeholder:text-[#74778C] focus:border-[#7C3AED] focus:outline-none`}
            />
          </div>
          <div>
            <label htmlFor="track-phone" className="block text-[13px] text-[#C8CBD6] mb-2">
              {t('رقم الهاتف المستخدم في الطلب', 'Phone number used on the order')}
            </label>
            <input
              id="track-phone"
              type="tel"
              required
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+965 XXXXXXXX"
              className={`h-11 w-full rounded-xl border border-white/14 bg-[#05040B] px-3.5 font-mono text-[14px] text-white ${
                isRtl ? 'text-right' : 'text-left'
              } placeholder:text-[#74778C] focus:border-[#7C3AED] focus:outline-none`}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary-lux inline-flex h-12 items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-white disabled:opacity-55 cursor-pointer"
        >
          <Search className="h-4 w-4" />
          <span>{loading ? t('جاري البحث...', 'Searching...') : t('عرض حالة الطلب', 'Check order status')}</span>
        </button>

        {error && (
          <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-[13px] text-rose-200 text-center">
            {error}
          </p>
        )}
      </form>

      {order && (
        <div className="surface-obsidian mt-8 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div>
              <p className="text-[12px] text-[#8D90A1] mb-1">{t('رقم الطلب', 'Order number')}</p>
              <p dir="ltr" className="font-mono text-[22px] font-bold tabular-nums text-white">
                {order.orderNumber}
              </p>
            </div>
            <div className={isRtl ? 'text-right sm:text-left' : 'text-left sm:text-right'}>
              <p className="text-[12px] text-[#8D90A1] mb-1">
                {t('حالة الدفع · التفعيل · التسليم', 'Payment · Activation · Delivery')}
              </p>
              <p className="text-[13px] font-semibold text-[#ECEEF4]">
                {paymentStatusLabels[order.paymentStatus]} ·{' '}
                {activationLabels[order.activationStatus || 'pending']} ·{' '}
                <span className="text-[#C4B5FD]">
                  {deliveryLabels[order.deliveryStatus]}
                </span>
              </p>
            </div>
          </div>

          {order.deliveryStatus !== 'cancelled' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PROGRESS_STEPS.map((step, i) => {
                const done = currentStepIdx >= i;
                return (
                  <div
                    key={step}
                    className={`rounded-xl border p-3.5 text-center transition-colors ${
                      done
                        ? 'border-[#7C3AED]/60 bg-[#130D26] text-white'
                        : 'border-white/[0.06] bg-[#07050E] text-[#7A7D91]'
                    }`}
                  >
                    <div
                      className={`mx-auto mb-2 flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-mono ${
                        done ? 'bg-[#7C3AED] text-white font-bold' : 'bg-white/[0.08] text-[#8D90A1]'
                      }`}
                    >
                      {done ? <Check className="h-4 w-4" /> : i + 1}
                    </div>
                    <p className="text-[12px] font-medium">{deliveryLabels[step]}</p>
                  </div>
                );
              })}
            </div>
          )}

          {order.paymentMethod && (
            <p className="text-[13px] text-[#B8BBCB]">
              {t('طريقة الدفع:', 'Payment method:')}{' '}
              <span className="text-white font-semibold">
                {paymentMethodLabels[order.paymentMethod as PaymentMethodId] || order.paymentMethod}
              </span>
            </p>
          )}

          {order.items.length > 0 && (
            <div className="border-t border-white/[0.08] pt-5 space-y-2.5">
              <h3 className="text-[14px] font-bold text-white mb-3">
                {t('تفاصيل المنتجات', 'Order items')}
              </h3>
              {order.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${idx}`}
                  className="flex items-center justify-between gap-4 text-[14px]"
                >
                  <div className="min-w-0">
                    <p className="text-white font-medium truncate">
                      {item.name} × {item.quantity}
                    </p>
                    <p className="text-[12px] text-[#8D90A1]">
                      {fulfillmentLabels[item.fulfillmentMethod]?.short || item.fulfillmentMethod}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-[#ECEEF4] shrink-0">
                    {formatMoney(item.unitPrice * item.quantity, order.currency)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between pt-3 border-t border-white/[0.06] text-[15px] font-bold">
                <span className="text-[#C8CBD6]">{t('الإجمالي', 'Total')}</span>
                <span className="font-mono tabular-nums text-white">
                  {formatMoney(order.totalAmount, order.currency)}
                </span>
              </div>
            </div>
          )}

          {delivery && (
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.07] p-4 space-y-3">
              <div>
                <h3 className="text-[15px] font-bold text-white">
                  {delivery.kind === 'key'
                    ? t('مفتاح التفعيل الخاص بطلبك', 'Your activation key')
                    : t('تعليمات الاشتراك الخاصة بطلبك', 'Your subscription instructions')}
                </h3>
                <p className="mt-1 text-[12px] text-[#B8BBCB]">
                  {t('تم تأكيد الدفع والتسليم. احتفظ بهذه البيانات.', 'Payment and delivery are confirmed. Keep these details safe.')}
                </p>
              </div>
              {delivery.kind === 'key' && (
                <button
                  type="button"
                  onClick={() => setShowDeliveryKey((current) => !current)}
                  className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#C4B5FD] cursor-pointer"
                >
                  {showDeliveryKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                  {showDeliveryKey
                    ? t('إخفاء مفتاح التفعيل', 'Hide activation key')
                    : t('إظهار مفتاح التفعيل', 'Show activation key')}
                </button>
              )}

              <pre
                dir="auto"
                className="whitespace-pre-wrap break-words rounded-lg border border-white/10 bg-[#05040B] p-4 text-[14px] leading-relaxed text-white font-sans select-text"
              >
                {delivery.kind === 'key' && !showDeliveryKey
                  ? '••••• ••••• ••••• ••••• •••••'
                  : delivery.value}
              </pre>

              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(delivery.value);
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
                className="btn-primary-lux inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-[13px] font-bold text-white cursor-pointer"
              >
                <Copy className="h-4 w-4" />
                <span>
                  {copied
                    ? t('تم النسخ بنجاح', 'Copied successfully')
                    : delivery.kind === 'key'
                      ? t('نسخ مفتاح التفعيل', 'Copy activation key')
                      : t('نسخ تعليمات الاشتراك', 'Copy subscription instructions')}
                </span>
              </button>
            </div>
          )}

          {order.adminNote && (
            <div className="rounded-xl border border-[#7C3AED]/30 bg-[#130D26]/80 p-4">
              <p className="text-[12px] font-semibold text-[#C8CBD6] mb-1">
                {t('تحديث من إدارة LEVEL UP STORE', 'Update from LEVEL UP STORE')}
              </p>
              <p className="text-[14px] text-white leading-relaxed">{order.adminNote}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
