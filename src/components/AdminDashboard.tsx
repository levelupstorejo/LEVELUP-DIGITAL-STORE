import { apiUrl } from '../api.ts';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ActivationStatus,
  ConnectionStatus,
  DeliveryStatus,
  FulfillmentMethodId,
  OrderRecord,
  PaymentMethodId,
  PaymentStatus,
  Product,
  StoreCategoryId,
} from '../types.ts';
import {
  STORE_CATEGORIES,
  formatMoney,
  getActivationStatusLabels,
  getDeliveryStatusLabels,
  getFulfillmentLabels,
  getPaymentMethodLabels,
  getPaymentStatusLabels,
} from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { CategoryImagesManager } from './CategoryImagesManager.tsx';
import { LanguageSwitcher } from './LanguageSwitcher.tsx';
import { SafeImage } from './SafeImage.tsx';

interface AdminDashboardProps {
  onCatalogChanged: () => void;
  categoryImages: Partial<Record<StoreCategoryId, string>>;
  onCategoryImagesChanged: (next: Partial<Record<StoreCategoryId, string>>) => void;
}

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'category-images'
  | 'orders'
  | 'connection';

interface ProductFormState {
  id?: string;
  name: string;
  description: string;
  category: string;
  platform: string;
  productType: string;
  duration: string;
  originalPrice: string;
  discountPrice: string;
  currency: string;
  stock: string;
  inStock: boolean;
  imageUrl: string;
  galleryImagesText: string;
  fulfillmentOptions: FulfillmentMethodId[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  isOffer: boolean;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  name: '',
  description: '',
  category: STORE_CATEGORIES[0].labelEn,
  platform: 'Xbox',
  productType: 'اشتراك رقمي خاص',
  duration: 'شهر واحد',
  originalPrice: '',
  discountPrice: '',
  currency: 'JOD',
  stock: '10',
  inStock: true,
  imageUrl: '',
  galleryImagesText: '',
  fulfillmentOptions: ['store_activation', 'activation_key'],
  isFeatured: false,
  isBestSeller: false,
  isNew: true,
  isOffer: false,
};

export function AdminDashboard({
  onCatalogChanged,
  categoryImages,
  onCategoryImagesChanged,
}: AdminDashboardProps) {
  const { lang, isRtl, t } = useLanguage();
  const activationLabels = getActivationStatusLabels(lang);
  const deliveryLabels = getDeliveryStatusLabels(lang);
  const fulfillmentLabels = getFulfillmentLabels(lang);
  const paymentMethodLabels = getPaymentMethodLabels(lang);
  const paymentStatusLabels = getPaymentStatusLabels(lang);
  const textStart = isRtl ? 'text-right' : 'text-left';

  // Token kept strictly in React memory (never localStorage / sessionStorage).
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [sessionInfo, setSessionInfo] = useState<{
    firstRunClaimAvailable: boolean;
    envPasswordConfigured: boolean;
  } | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [status, setStatus] = useState<ConnectionStatus | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Order search & filter
  const [orderQuery, setOrderQuery] = useState('');
  const [orderDeliveryFilter, setOrderDeliveryFilter] = useState<'all' | DeliveryStatus>('all');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  // Encrypted order delivery modal
  const [handoffOrder, setHandoffOrder] = useState<OrderRecord | null>(null);
  const [handoffType, setHandoffType] = useState<'key' | 'instructions'>('key');
  const [handoffPayload, setHandoffPayload] = useState('');
  const [handoffInstructions, setHandoffInstructions] = useState('');
  const [handoffMarkDelivered, setHandoffMarkDelivered] = useState(true);
  const [handoffResult, setHandoffResult] = useState<{
    handoffMessage: string;
    whatsappUrl: string | null;
  } | null>(null);
  const [handoffBusy, setHandoffBusy] = useState(false);

  useEffect(() => {
    fetch(apiUrl('/api/admin/session'))
      .then((r) => r.json())
      .then((d) =>
        setSessionInfo({
          firstRunClaimAvailable: Boolean(d.firstRunClaimAvailable),
          envPasswordConfigured: Boolean(d.envPasswordConfigured),
        })
      )
      .catch(() => null);
  }, []);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers || {});
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return fetch(apiUrl(url), { ...options, headers });
    },
    [token]
  );

  const loadAdminData = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const [statusRes, prodRes, ordRes] = await Promise.all([
        authFetch('/api/admin/status'),
        authFetch('/api/admin/products'),
        authFetch('/api/admin/orders'),
      ]);
      if (statusRes.status === 401) {
        setToken(null);
        return;
      }
      const statusJson = await statusRes.json();
      const prodJson = await prodRes.json();
      const ordJson = await ordRes.json();
      setStatus(statusJson);
      setProducts(Array.isArray(prodJson.products) ? prodJson.products : []);
      setOrders(Array.isArray(ordJson.orders) ? ordJson.orders : []);
    } catch {
      setFeedback({
        type: 'err',
        text: t('تعذر تحديث بيانات لوحة الإدارة.', 'Failed to refresh admin data.'),
      });
    } finally {
      setLoadingData(false);
    }
  }, [authFetch, token]);

  useEffect(() => {
    if (token) loadAdminData();
  }, [token, loadAdminData]);

  // Real calculated sales & inventory analytics strictly from Appwrite data.
  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
    const paidRevenue = paidOrders.reduce((acc, o) => acc + o.totalAmount, 0);
    const currency = orders[0]?.currency || products[0]?.currency || 'JOD';
    const pendingActivation = orders.filter(
      (o) => o.deliveryStatus !== 'delivered' && o.deliveryStatus !== 'cancelled'
    ).length;
    const lowStock = products.filter((p) => p.stock <= 3).length;
    const categoryCounts = STORE_CATEGORIES.map((cat) => ({
      id: cat.id,
      labelAr: cat.labelAr,
      labelEn: cat.labelEn,
      count:
        cat.id === 'offers'
          ? products.filter((p) => p.isOffer || p.discountPrice !== null).length
          : products.filter((p) => p.categoryId === cat.id).length,
    }));
    return { paidRevenue, currency, pendingActivation, lowStock, categoryCounts };
  }, [products, orders]);

  const pendingPaymentOrders = useMemo(
    () => orders.filter((ord) => ord.paymentStatus === 'pending'),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (orderDeliveryFilter !== 'all' && ord.deliveryStatus !== orderDeliveryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.customerName.toLowerCase().includes(q) ||
        ord.customerPhone.toLowerCase().includes(q) ||
        ord.items.some((item) => (item.accountIdentifier || '').toLowerCase().includes(q))
      );
    });
  }, [orders, orderQuery, orderDeliveryFilter]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = sessionInfo?.firstRunClaimAvailable
        ? '/api/admin/claim'
        : '/api/admin/login';
      const res = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || t('تعذر تسجيل الدخول.', 'Could not sign in.'));
      } else if (data.token) {
        setToken(data.token);
        setAdminEmail(data.email || loginEmail);
        setLoginPassword('');
        setSessionInfo((prev) =>
          prev ? { ...prev, firstRunClaimAvailable: false } : prev
        );
      }
    } catch {
      setAuthError(t('حدث خطأ في الاتصال بالخادم.', 'Server connection error.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const openNewProduct = () => {
    setForm(EMPTY_PRODUCT_FORM);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.category,
      platform: p.platform || '',
      productType: p.productType,
      duration: p.duration,
      originalPrice: String(p.originalPrice),
      discountPrice: p.discountPrice !== null ? String(p.discountPrice) : '',
      currency: p.currency || 'JOD',
      stock: String(p.stock),
      inStock: p.inStock,
      imageUrl: p.imageUrl,
      galleryImagesText: p.galleryImages.join('\n'),
      fulfillmentOptions: p.fulfillmentOptions.length
        ? p.fulfillmentOptions
        : ['store_activation'],
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isNew: p.isNew,
      isOffer: p.isOffer,
    });
    setProductModalOpen(true);
  };

  const toggleOption = (opt: FulfillmentMethodId) => {
    setForm((prev) => {
      const exists = prev.fulfillmentOptions.includes(opt);
      const next = exists
        ? prev.fulfillmentOptions.filter((x) => x !== opt)
        : [...prev.fulfillmentOptions, opt];
      return { ...prev, fulfillmentOptions: next };
    });
  };

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setImagePreviewUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return previewUrl;
    });
    setUploadingImage(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await authFetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || t('فشل رفع الصورة.', 'Image upload failed.') });
      } else if (data.url) {
        setForm((prev) => ({ ...prev, imageUrl: data.url }));
        setFeedback({
          type: 'ok',
          text: t('تم رفع الصورة بنجاح إلى Appwrite Storage.', 'Image uploaded to Appwrite Storage.'),
        });
      }
    } catch {
      setFeedback({ type: 'err', text: t('خطأ أثناء رفع الصورة.', 'Error while uploading image.') });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingImage) {
      setFeedback({
        type: 'err',
        text: t('انتظر حتى يكتمل رفع الصورة.', 'Please wait until the image upload finishes.'),
      });
      return;
    }
    if (form.fulfillmentOptions.length === 0) {
      setFeedback({
        type: 'err',
        text: t(
          'اختر طريقة تفعيل واحدة على الأقل للمنتج.',
          'Select at least one activation option.'
        ),
      });
      return;
    }
    setSavingProduct(true);
    setFeedback(null);
    const galleryImages = form.galleryImagesText
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: form.name,
      description: form.description,
      category: form.category,
      platform: form.platform,
      productType: form.productType,
      duration: form.duration,
      originalPrice: Number(form.originalPrice) || 0,
      discountPrice: form.discountPrice.trim() !== '' ? Number(form.discountPrice) : null,
      currency: form.currency,
      stock: Math.max(0, Math.floor(Number(form.stock) || 0)),
      inStock: form.inStock && Number(form.stock) > 0,
      imageUrl: form.imageUrl,
      galleryImages,
      fulfillmentOptions: form.fulfillmentOptions,
      isFeatured: form.isFeatured,
      isBestSeller: form.isBestSeller,
      isNew: form.isNew,
      isOffer: form.isOffer,
    };
    try {
      const url = form.id
        ? `/api/admin/products/${encodeURIComponent(form.id)}`
        : '/api/admin/products';
      const method = form.id ? 'PATCH' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || (!form.id && !data?.product)) {
        setFeedback({
          type: 'err',
          text: data?.error || t('لم يتم تأكيد إضافة المنتج. لم يتم إغلاق النافذة.', 'Product creation could not be confirmed.')
        });
      } else {
        setFeedback({
          type: 'ok',
          text: form.id
            ? t('تم تحديث المنتج بنجاح.', 'Product updated.')
            : t('تمت إضافة المنتج بنجاح.', 'Product added.'),
        });
        setProductModalOpen(false);
        await loadAdminData();
        onCatalogChanged();
      }
    } catch {
      setFeedback({ type: 'err', text: t('تعذر الاتصال بالخادم.', 'Could not reach server.') });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || t('تعذر حذف المنتج.', 'Failed to delete product.') });
      } else {
        setFeedback({ type: 'ok', text: t('تم حذف المنتج من قاعدة البيانات.', 'Product removed.') });
        await loadAdminData();
        onCatalogChanged();
      }
    } catch {
      setFeedback({ type: 'err', text: t('تعذر الاتصال بالخادم.', 'Could not reach server.') });
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    patch: {
      paymentStatus?: PaymentStatus;
      activationStatus?: ActivationStatus;
      deliveryStatus?: DeliveryStatus;
    }
  ) => {
    setFeedback(null);
    setBusyOrderId(orderId);
    try {
      const res = await authFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || t('تعذر تحديث حالة الطلب.', 'Failed to update order.') });
      } else {
        setFeedback({ type: 'ok', text: t('تم تحديث حالة الطلب بنجاح.', 'Order status updated.') });
        await loadAdminData();
      }
    } catch {
      setFeedback({ type: 'err', text: t('تعذر الاتصال بالخادم.', 'Could not reach server.') });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string, orderNumber: string) => {
    const confirmed = window.confirm(
      t(
        `تأكيد الحذف النهائي للطلب ${orderNumber}؟ سيتم حذف بيانات التسليم المرتبطة به أيضاً، ولا يمكن التراجع عن العملية.`,
        `Permanently delete order ${orderNumber} and its secure delivery data? This cannot be undone.`
      )
    );
    if (!confirmed) return;

    setFeedback(null);
    setDeletingOrderId(orderId);
    try {
      const res = await authFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'err',
          text: data?.error || t('تعذر حذف الطلب.', 'Could not delete order.'),
        });
      } else {
        setFeedback({
          type: 'ok',
          text: t('تم حذف الطلب وبيانات التسليم المرتبطة به نهائياً.', 'Order and related delivery data permanently deleted.'),
        });
        await loadAdminData();
      }
    } catch {
      setFeedback({
        type: 'err',
        text: t('تعذر الاتصال بالخادم.', 'Could not reach server.'),
      });
    } finally {
      setDeletingOrderId(null);
    }
  };

  const handlePrepareHandoff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoffOrder) return;
    setHandoffBusy(true);
    try {
      const res = await authFetch(
        `/api/admin/orders/${encodeURIComponent(handoffOrder.id)}/handoff`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: handoffOrder.customerName,
            customerPhone: handoffOrder.customerPhone,
            orderNumber: handoffOrder.orderNumber,
            totalAmount: handoffOrder.totalAmount,
            currency: handoffOrder.currency,
            deliveryType: handoffType,
            payloadValue: handoffPayload,
            instructions: handoffInstructions,
            markDelivered: handoffMarkDelivered,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'err',
          text: data?.error || t('تعذر حفظ بيانات التسليم.', 'Failed to save delivery details.'),
        });
      } else {
        setHandoffResult({
          handoffMessage: data.handoffMessage,
          whatsappUrl: data.whatsappUrl,
        });
        setHandoffPayload('');
        setFeedback({
          type: 'ok',
          text: t(
            'تم حفظ بيانات التسليم مشفّرة داخل النظام.',
            'Delivery details were encrypted and saved securely.'
          ),
        });
        await loadAdminData();
      }
    } catch {
      setFeedback({ type: 'err', text: t('تعذر الاتصال بالخادم.', 'Could not reach server.') });
    } finally {
      setHandoffBusy(false);
    }
  };

  // ---------- Protected Login Gate ----------
  if (!token) {
    return (
      <div className="mx-auto w-full max-w-[460px] px-4 pt-[128px] pb-24">
        <div className="surface-obsidian rounded-2xl p-7 sm:p-9">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-[#C8CBD6]/20 bg-[#130D26] text-[#C8CBD6]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-center text-[24px] font-extrabold text-white">
            {sessionInfo?.firstRunClaimAvailable
              ? t('تهيئة حساب الإدارة الأول', 'Initialize Admin Session')
              : t('بوابة الإدارة (ADMIN)', 'Admin Portal')}
          </h1>
          <p className="mt-2 text-center text-[13px] leading-relaxed text-[#A7AAB8]">
            {sessionInfo?.firstRunClaimAvailable
              ? t(
                  'لم يتم ضبط ADMIN_PASSWORD بعد. عيّن كلمة مرور جلسة مؤقتة في ذاكرة الخادم للدخول الآن، أو اضبطها بشكل دائم عبر إعدادات الأسرار.',
                  'ADMIN_PASSWORD is not configured yet. Set a temporary in-memory password to sign in now, or set it permanently in server secrets.'
                )
              : t(
                  'منطقة محمية مخصصة لحساب الإدارة الوحيد فقط. يتم التحقق عبر الخادم دون تخزين كلمات المرور في قاعدة البيانات.',
                  'Protected area for the authorized store administrator only. Verified server-side without storing passwords in the database.'
                )}
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-[12px] text-[#B8BBCB] mb-1.5">
                {t('البريد الإلكتروني للإدارة', 'Admin email')}
              </label>
              <input
                id="admin-email"
                type="email"
                dir="ltr"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@levelup.store"
                className={`h-11 w-full rounded-xl border border-white/14 bg-[#05040B] px-3.5 text-[14px] text-white ${textStart} placeholder:text-[#74778C] focus:border-[#7C3AED] focus:outline-none`}
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="block text-[12px] text-[#B8BBCB] mb-1.5">
                {t('كلمة المرور', 'Password')}
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                dir="ltr"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className={`h-11 w-full rounded-xl border border-white/14 bg-[#05040B] px-3.5 text-[14px] text-white ${textStart} placeholder:text-[#74778C] focus:border-[#7C3AED] focus:outline-none`}
              />
            </div>

            {authError && (
              <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-[13px] text-rose-200">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="btn-primary-lux h-11 w-full rounded-xl text-[14px] font-bold text-white disabled:opacity-55 cursor-pointer"
            >
              {authLoading
                ? t('جاري التحقق...', 'Verifying...')
                : sessionInfo?.firstRunClaimAvailable
                  ? t('إنشاء الجلسة والدخول', 'Create session & sign in')
                  : t('تسجيل الدخول', 'Sign in')}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navTabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: t('الإحصائيات', 'Analytics'), icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'products', label: t(`المنتجات (${products.length})`, `Products (${products.length})`), icon: <Package className="h-4 w-4" /> },
    { id: 'categories', label: t('الأقسام', 'Categories'), icon: <Layers className="h-4 w-4" /> },
    { id: 'category-images', label: t('إدارة صور الأقسام', 'Category Images'), icon: <ImageIcon className="h-4 w-4" /> },
    { id: 'orders', label: t(`الطلبات (${orders.length})`, `Orders (${orders.length})`), icon: <ShoppingCart className="h-4 w-4" /> },
    { id: 'connection', label: 'Appwrite', icon: <Database className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10 pt-[108px] pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <p className="text-[12px] text-[#C8CBD6] mb-1 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#7C3AED]" />
            <span>
              {t('جلسة إدارة محمية', 'Protected admin session')} · {adminEmail}
            </span>
          </p>
          <h1 className="titanium-gradient-text text-[28px] lg:text-[32px] font-extrabold">
            {t('لوحة تحكم LEVEL UP STORE', 'LEVEL UP STORE Admin')}
          </h1>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadAdminData}
            className="btn-titanium inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13px] font-medium cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
            <span>{t('تحديث', 'Refresh')}</span>
          </button>
          <button
            type="button"
            onClick={() => setToken(null)}
            className="btn-titanium inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13px] font-medium cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>{t('خروج', 'Sign out')}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`mt-5 flex items-center justify-between rounded-xl border px-4 py-3 text-[13px] ${
            feedback.type === 'ok'
              ? 'border-[#C8CBD6]/25 bg-[#130D26] text-[#ECEEF4]'
              : 'border-rose-400/35 bg-rose-500/10 text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 hover:opacity-80 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation (horizontal scroll on mobile) */}
        <aside className="lg:col-span-3 surface-obsidian rounded-2xl p-2.5 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
          {navTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex h-10 items-center gap-2.5 rounded-xl px-4 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-[#B8BBCB] hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
          <div className="hidden lg:block mt-3 pt-3 border-t border-white/[0.08] px-1">
            <LanguageSwitcher />
          </div>
        </aside>

        {/* Main Workspace Panel */}
        <div className="lg:col-span-9 min-w-0">
          {/* TAB 1: Dashboard & Live Sales Analytics */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="surface-obsidian rounded-2xl p-5">
                  <p className="text-[12px] text-[#8D90A1] mb-2">
                    {t('إجمالي المبيعات المدفوعة', 'Paid revenue')}
                  </p>
                  <p className="font-mono text-[24px] font-extrabold tabular-nums text-white">
                    {formatMoney(metrics.paidRevenue, metrics.currency)}
                  </p>
                </div>
                <div className="surface-obsidian rounded-2xl p-5">
                  <p className="text-[12px] text-[#8D90A1] mb-2">
                    {t('إجمالي الطلبات', 'Total orders')}
                  </p>
                  <p className="font-mono text-[24px] font-extrabold tabular-nums text-white">
                    {orders.length}
                  </p>
                </div>
                <div className="surface-obsidian rounded-2xl p-5">
                  <p className="text-[12px] text-[#8D90A1] mb-2">
                    {t('بانتظار التنفيذ', 'Pending fulfillment')}
                  </p>
                  <p className="font-mono text-[24px] font-extrabold tabular-nums text-[#C4B5FD]">
                    {metrics.pendingActivation}
                  </p>
                </div>
                <div className="surface-obsidian rounded-2xl p-5">
                  <p className="text-[12px] text-[#8D90A1] mb-2">
                    {t('مخزون منخفض (≤ 3)', 'Low stock (≤ 3)')}
                  </p>
                  <p className="font-mono text-[24px] font-extrabold tabular-nums text-white">
                    {metrics.lowStock}
                  </p>
                </div>
              </div>

              <div className="surface-obsidian rounded-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-[16px] font-bold text-white">
                    {t('توزيع المنتجات حسب الأقسام', 'Products by category')}
                  </h2>
                  <button
                    type="button"
                    onClick={openNewProduct}
                    className="btn-primary-lux inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-[12px] font-bold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t('إضافة منتج', 'Add product')}</span>
                  </button>
                </div>

                <div className="space-y-3.5">
                  {metrics.categoryCounts.map((c) => {
                    const pct = products.length > 0 ? Math.round((c.count / products.length) * 100) : 0;
                    return (
                      <div key={c.id} className="space-y-1.5">
                        <div className="flex justify-between text-[13px]">
                          <span className="text-[#ECEEF4] font-medium">
                            {isRtl ? c.labelAr : c.labelEn}
                          </span>
                          <span className="font-mono tabular-nums text-[#9A9DB0]">
                            {c.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-gradient-to-l from-[#C8CBD6] to-[#7C3AED] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Products Management */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={openNewProduct}
                  className="btn-primary-lux inline-flex h-10 items-center gap-2 rounded-xl px-5 text-[13px] font-bold text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('إضافة منتج جديد', 'Add new product')}</span>
                </button>
              </div>
              <div className="surface-obsidian overflow-x-auto rounded-2xl">
                {products.length === 0 ? (
                  <div className="p-10 text-center text-[#A7AAB8] text-[14px]">
                    {status?.connected
                      ? t(
                          'لا توجد منتجات في جدول products حالياً. اضغط على "إضافة منتج جديد".',
                          'No products in the products table yet. Click "Add new product".'
                        )
                      : t(
                          'قاعدة البيانات غير متصلة بعد — راجع تبويب "Appwrite".',
                          'Database not connected yet — check the "Appwrite" tab.'
                        )}
                  </div>
                ) : (
                  <table className={`w-full ${textStart} text-[14px]`}>
                    <thead className="border-b border-white/[0.08] text-[12px] text-[#8D90A1]">
                      <tr>
                        <th className="p-4 font-medium">{t('المنتج', 'Product')}</th>
                        <th className="p-4 font-medium">{t('القسم', 'Category')}</th>
                        <th className="p-4 font-medium">{t('السعر / الخصم', 'Price / Sale')}</th>
                        <th className="p-4 font-medium">{t('المخزون', 'Stock')}</th>
                        <th className="p-4 font-medium">{t('خيارات التفعيل', 'Activation')}</th>
                        <th className="p-4 font-medium">{t('إجراءات', 'Actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {products.map((p) => (
                        <tr key={p.id} className="hover:bg-white/[0.02]">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <SafeImage
                                src={p.imageUrl}
                                alt={p.name}
                                className="h-11 w-14 rounded-lg object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-white truncate max-w-[210px]">
                                  {p.name}
                                </p>
                                <p className="text-[12px] text-[#8D90A1]">
                                  {p.platform} · {p.duration}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-[#C8CBD6]">{p.category}</td>
                          <td className="p-4 font-mono tabular-nums whitespace-nowrap">
                            <span className="text-white font-semibold">
                              {formatMoney(p.discountPrice ?? p.originalPrice, p.currency)}
                            </span>
                            {p.discountPrice !== null && (
                              <span className={`${isRtl ? 'mr-2' : 'ml-2'} text-[12px] text-[#7A7D91] line-through`}>
                                {formatMoney(p.originalPrice, p.currency)}
                              </span>
                            )}
                          </td>
                          <td className="p-4 font-mono tabular-nums text-[#ECEEF4]">{p.stock}</td>
                          <td className="p-4 text-[12px] text-[#A7AAB8]">
                            {p.fulfillmentOptions
                              .map((m) => fulfillmentLabels[m].short)
                              .join(' · ')}
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditProduct(p)}
                                className="rounded-lg border border-white/12 p-2 text-[#C8CBD6] hover:border-[#7C3AED] hover:text-white cursor-pointer"
                                aria-label={t('تعديل المنتج', 'Edit product')}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id)}
                                className="rounded-lg border border-white/12 p-2 text-[#C8CBD6] hover:border-rose-400 hover:text-rose-300 cursor-pointer"
                                aria-label={t('حذف المنتج', 'Delete product')}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Official Categories Overview */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {STORE_CATEGORIES.map((cat) => {
                const count = metrics.categoryCounts.find((c) => c.id === cat.id)?.count || 0;
                return (
                  <div key={cat.id} className="surface-obsidian rounded-2xl p-5 flex items-start justify-between gap-4">
                    <div>
                      <p dir="ltr" className={`${textStart} font-mono text-[11px] text-[#8D90A1] mb-1`}>
                        {cat.labelEn}
                      </p>
                      <h3 className="text-[16px] font-bold text-white">
                        {isRtl ? cat.labelAr : cat.labelEn}
                      </h3>
                      <p className="mt-1 text-[12px] text-[#A7AAB8]">
                        {isRtl ? cat.subtitleAr : cat.subtitleEn}
                      </p>
                    </div>
                    <span className="font-mono text-[20px] font-bold tabular-nums text-[#ECEEF4] shrink-0">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3B: Category Images Management */}
          {activeTab === 'category-images' && (
            <CategoryImagesManager
              authFetch={authFetch}
              storageReady={Boolean(status?.storageReady)}
              categoryImages={categoryImages}
              onImagesChanged={onCategoryImagesChanged}
              onFeedback={setFeedback}
            />
          )}

          {/* TAB 4: Orders & Fulfillment Management */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              {/* Pending Payment Confirmation Section */}
              <div className="surface-obsidian rounded-2xl p-5 sm:p-6 border border-[#7C3AED]/30">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#7C3AED]/40 bg-[#130D26] text-[#C4B5FD]">
                      <Clock className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-bold text-white">
                        {t('طلبات بانتظار تأكيد الدفع', 'Orders Awaiting Payment Confirmation')}
                      </h2>
                      <p className="text-[12px] text-[#9A9DB0]">
                        {t(
                          'تحقق من وصول الحوالة قبل تأكيد الدفع للسماح بتجهيز الطلب.',
                          'Verify incoming transfer before confirming payment to allow fulfillment.'
                        )}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[13px] font-bold tabular-nums rounded-lg border border-[#7C3AED]/40 bg-[#130D26] px-3 py-1 text-[#ECEEF4]">
                    {pendingPaymentOrders.length}
                  </span>
                </div>

                {pendingPaymentOrders.length === 0 ? (
                  <p className="rounded-xl border border-white/[0.06] bg-[#07050E] p-4 text-center text-[13px] text-[#8D90A1]">
                    {t(
                      'لا توجد طلبات بانتظار تأكيد الدفع حالياً.',
                      'No orders are currently awaiting payment confirmation.'
                    )}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingPaymentOrders.map((ord) => {
                      const isBusy = busyOrderId === ord.id;
                      const formattedDate = (() => {
                        try {
                          return new Date(ord.createdAt).toLocaleString(
                            isRtl ? 'ar-JO' : 'en-GB',
                            {
                              year: 'numeric',
                              month: 'short',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            }
                          );
                        } catch {
                          return ord.createdAt;
                        }
                      })();

                      return (
                        <div
                          key={ord.id}
                          className="rounded-xl border border-white/[0.1] bg-[#090615] p-4 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2 border-b border-white/[0.07] pb-2.5">
                              <div>
                                <p dir="ltr" className={`font-mono text-[15px] font-bold tabular-nums text-white ${textStart}`}>
                                  {ord.orderNumber}
                                </p>
                                <p className="text-[11px] text-[#8D90A1] mt-0.5">{formattedDate}</p>
                              </div>
                              <span className="rounded-md border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#ECEEF4] shrink-0">
                                {ord.paymentMethod === 'cliq'
                                  ? 'CliQ'
                                  : paymentMethodLabels[ord.paymentMethod as PaymentMethodId] ||
                                    ord.paymentMethod ||
                                    '—'}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[12px]">
                              <div>
                                <span className="text-[#8D90A1] block">{t('العميل', 'Customer')}</span>
                                <span className="text-white font-semibold">{ord.customerName}</span>
                              </div>
                              <div>
                                <span className="text-[#8D90A1] block">{t('الهاتف', 'Phone')}</span>
                                <span dir="ltr" className={`font-mono text-[#ECEEF4] block ${textStart}`}>
                                  {ord.customerPhone}
                                </span>
                              </div>
                            </div>

                            <div className="rounded-lg border border-white/[0.06] bg-[#05040B] p-2.5 space-y-1">
                              <span className="text-[11px] text-[#8D90A1] block">
                                {t('المنتج والكمية', 'Product & quantity')}
                              </span>
                              {ord.items.length > 0 ? (
                                ord.items.map((item, idx) => (
                                  <div
                                    key={`${ord.id}-item-${idx}`}
                                    className="flex items-center justify-between gap-2 text-[12px] text-[#ECEEF4]"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <span className="block">{item.name}</span>
                                      {item.accountIdentifier && (
                                        <span
                                          dir="ltr"
                                          className="mt-1 block break-all text-[11px] text-[#38BDF8]"
                                        >
                                          {item.accountIdentifier}
                                        </span>
                                      )}
                                    </div>
                                    <span className="font-mono tabular-nums text-[#C4B5FD] shrink-0">
                                      × {item.quantity}
                                    </span>
                                  </div>
                                ))
                              ) : (
                                <span className="text-[12px] text-[#8D90A1]">—</span>
                              )}
                            </div>

                            <div className="flex items-center justify-between pt-1 text-[13px]">
                              <span className="text-[#9A9DB0]">{t('المبلغ الإجمالي', 'Total amount')}</span>
                              <span className="font-mono text-[16px] font-extrabold tabular-nums text-white">
                                {formatMoney(ord.totalAmount, ord.currency)}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.07]">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleUpdateOrder(ord.id, { paymentStatus: 'paid' })
                              }
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 text-[12px] font-bold text-white transition-colors hover:bg-[#6D28D9] disabled:opacity-50 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{t('تأكيد الدفع', 'Confirm Payment')}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleUpdateOrder(ord.id, { paymentStatus: 'rejected' })
                              }
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/10 px-3 text-[12px] font-bold text-rose-200 transition-colors hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>{t('رفض الدفع', 'Reject Payment')}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    className={`pointer-events-none absolute ${
                      isRtl ? 'right-3.5' : 'left-3.5'
                    } top-1/2 -translate-y-1/2 h-4 w-4 text-[#8D90A1]`}
                  />
                  <input
                    type="search"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder={t(
                      'ابحث برقم الطلب أو اسم العميل أو الهاتف...',
                      'Search by order number, name, or phone...'
                    )}
                    className={`h-10 w-full rounded-xl border border-white/12 bg-[#0B0816] ${
                      isRtl ? 'pr-10 pl-3' : 'pl-10 pr-3'
                    } text-[13px] text-white placeholder:text-[#74778C] focus:border-[#7C3AED] focus:outline-none`}
                  />
                </div>
                <select
                  value={orderDeliveryFilter}
                  onChange={(e) => setOrderDeliveryFilter(e.target.value as 'all' | DeliveryStatus)}
                  className="h-10 rounded-xl border border-white/12 bg-[#0B0816] px-3 text-[13px] text-white"
                >
                  <option value="all">{t('جميع الحالات', 'All statuses')}</option>
                  {Object.entries(deliveryLabels).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className="surface-obsidian overflow-x-auto rounded-2xl">
                {filteredOrders.length === 0 ? (
                  <div className="p-10 text-center text-[#A7AAB8] text-[14px]">
                    {status?.connected
                      ? t('لا توجد طلبات مطابقة حالياً.', 'No matching orders yet.')
                      : t(
                          'قاعدة البيانات غير متصلة بعد — راجع تبويب "Appwrite".',
                          'Database not connected yet — check the "Appwrite" tab.'
                        )}
                  </div>
                ) : (
                  <table className={`w-full ${textStart} text-[13px]`}>
                    <thead className="border-b border-white/[0.08] text-[12px] text-[#8D90A1]">
                      <tr>
                        <th className="p-4 font-medium">{t('رقم الطلب', 'Order #')}</th>
                        <th className="p-4 font-medium">{t('العميل', 'Customer')}</th>
                        <th className="p-4 font-medium">{t('الإجمالي', 'Total')}</th>
                        <th className="p-4 font-medium">{t('الدفع', 'Payment')}</th>
                        <th className="p-4 font-medium">{t('التفعيل', 'Activation')}</th>
                        <th className="p-4 font-medium">{t('التسليم', 'Delivery')}</th>
                        <th className="p-4 font-medium">{t('الإرسال الآمن', 'Secure handoff')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {filteredOrders.map((ord) => {
                        const isPaymentBlocked =
                          ord.paymentStatus === 'rejected' ||
                          (ord.paymentMethod === 'cliq' && ord.paymentStatus !== 'paid');
                        const blockReason =
                          ord.paymentStatus === 'rejected'
                            ? t(
                                'تم رفض الدفع — لا يمكن تجهيز الطلب.',
                                'Payment rejected — fulfillment blocked.'
                              )
                            : t(
                                'بانتظار تأكيد الدفع عبر CliQ أولاً.',
                                'Awaiting CliQ payment confirmation.'
                              );

                        return (
                          <tr key={ord.id} className="hover:bg-white/[0.02]">
                            <td className="p-4 font-mono tabular-nums text-white" dir="ltr">
                              {ord.orderNumber}
                            </td>
                            <td className="p-4">
                              <p className="font-semibold text-white">{ord.customerName}</p>
                              <p dir="ltr" className={`font-mono text-[11px] text-[#8D90A1] ${textStart}`}>
                                {ord.customerPhone}
                              </p>
                            </td>
                            <td className="p-4 font-mono tabular-nums text-white font-semibold whitespace-nowrap">
                              {formatMoney(ord.totalAmount, ord.currency)}
                            </td>
                            <td className="p-4">
                              <select
                                value={ord.paymentStatus}
                                disabled={busyOrderId === ord.id}
                                onChange={(e) =>
                                  handleUpdateOrder(ord.id, {
                                    paymentStatus: e.target.value as PaymentStatus,
                                  })
                                }
                                className="h-8 rounded-lg border border-white/12 bg-[#05040B] px-2 text-[12px] text-white disabled:opacity-50"
                              >
                                {Object.entries(paymentStatusLabels).map(([k, v]) => (
                                  <option key={k} value={k}>
                                    {v}
                                  </option>
                                ))}
                              </select>
                              {ord.paymentMethod && (
                                <p className="mt-1 text-[11px] text-[#9A9DB0]">
                                  {ord.paymentMethod === 'cliq'
                                    ? 'CliQ'
                                    : paymentMethodLabels[ord.paymentMethod as PaymentMethodId] ||
                                      ord.paymentMethod}
                                </p>
                              )}
                            </td>
                            <td className="p-4">
                              <select
                                value={ord.activationStatus || 'pending'}
                                disabled={busyOrderId === ord.id}
                                title={isPaymentBlocked ? blockReason : undefined}
                                onChange={(e) =>
                                  handleUpdateOrder(ord.id, {
                                    activationStatus: e.target.value as ActivationStatus,
                                  })
                                }
                                className="h-8 rounded-lg border border-white/12 bg-[#05040B] px-2 text-[12px] text-white disabled:opacity-50"
                              >
                                {Object.entries(activationLabels).map(([k, v]) => (
                                  <option
                                    key={k}
                                    value={k}
                                    disabled={isPaymentBlocked && k !== 'pending'}
                                  >
                                    {v}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="p-4">
                              <select
                                value={ord.deliveryStatus}
                                disabled={busyOrderId === ord.id}
                                title={isPaymentBlocked ? blockReason : undefined}
                                onChange={(e) =>
                                  handleUpdateOrder(ord.id, {
                                    deliveryStatus: e.target.value as DeliveryStatus,
                                  })
                                }
                                className="h-8 rounded-lg border border-white/12 bg-[#05040B] px-2 text-[12px] text-white disabled:opacity-50"
                              >
                                {Object.entries(deliveryLabels).map(([k, v]) => (
                                  <option
                                    key={k}
                                    value={k}
                                    disabled={
                                      isPaymentBlocked &&
                                      (k === 'processing' || k === 'ready' || k === 'delivered')
                                    }
                                  >
                                    {v}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="p-4">
                              <button
                                type="button"
                                onClick={() => {
                                  const rawPhone = ord.customerPhone.trim();
                                  let phone = rawPhone.replace(/\\D/g, '');
                                  if (rawPhone.startsWith('00')) phone = phone.slice(2);
                                  else if (rawPhone.startsWith('+')) phone = rawPhone.replace(/\\D/g, '');
                                  else if (phone.startsWith('0')) phone = '962' + phone.slice(1);
                                  else if (phone.length === 9) phone = '962' + phone;

                                  const message = `مرحباً ${ord.customerName} 👋
تم استلام طلبك بنجاح لدى LEVEL UP STORE 🎮
رقم طلبك: ${ord.orderNumber}
احتفظ بالرقم لمتابعة حالة طلبك.
شكراً لثقتك فينا ❤️`;

                                  window.open(
                                    `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
                                    '_blank',
                                    'noopener,noreferrer'
                                  );
                                }}
                                className="mb-2 inline-flex h-8 items-center gap-1.5 rounded-lg border border-green-500/35 bg-green-500/10 px-3 text-[12px] font-semibold text-green-300 hover:bg-green-500/20 cursor-pointer whitespace-nowrap"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>{t('إرسال واتساب', 'Send WhatsApp')}</span>
                              </button>
                              <button
                                type="button"
                                disabled={isPaymentBlocked}
                                title={isPaymentBlocked ? blockReason : undefined}
                                onClick={() => {
                                  setHandoffOrder(ord);
                                  setHandoffPayload('');
                                  setHandoffInstructions('');
                                  setHandoffResult(null);
                                }}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C8CBD6]/24 bg-[#130D26] px-3 text-[12px] font-semibold text-[#ECEEF4] hover:border-[#7C3AED] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                <span>{t('إرسال التفعيل', 'Send activation')}</span>
                              </button>
                              <button
                                type="button"
                                disabled={deletingOrderId === ord.id || busyOrderId === ord.id}
                                onClick={() => handleDeleteOrder(ord.id, ord.orderNumber)}
                                title={t('حذف الطلب نهائياً', 'Permanently delete order')}
                                className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-950/30 px-3 text-[12px] font-semibold text-red-300 hover:border-red-400 hover:text-red-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>{deletingOrderId === ord.id ? t('جارٍ الحذف...', 'Deleting...') : t('حذف نهائي', 'Delete permanently')}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: Appwrite Schema Inspector */}
          {activeTab === 'connection' && status && (
            <div className="surface-obsidian rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 border-b border-white/[0.08] pb-6">
                <div>
                  <p className="text-[12px] text-[#8D90A1] mb-1">
                    {t('حالة الاتصال', 'Connection status')}
                  </p>
                  <p className={`text-[15px] font-bold ${status.connected ? 'text-[#ECEEF4]' : 'text-[#C4B5FD]'}`}>
                    {status.connected
                      ? t('متصل بنجاح', 'Connected')
                      : t('بانتظار الإعداد', 'Pending setup')}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#8D90A1] mb-1">Project ID</p>
                  <p dir="ltr" className={`font-mono text-[13px] text-white ${textStart}`}>
                    {status.projectId}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#8D90A1] mb-1">Database</p>
                  <p className="text-[14px] text-white font-semibold">{status.databaseName}</p>
                </div>
                <div>
                  <p className="text-[12px] text-[#8D90A1] mb-1">
                    {t('Storage للصور', 'Image Storage')}
                  </p>
                  <p className="text-[14px] text-white">
                    {status.storageReady
                      ? t('جاهز لرفع الصور', 'Ready for uploads')
                      : t('أضف APPWRITE_STORAGE_BUCKET_ID', 'Add APPWRITE_STORAGE_BUCKET_ID')}
                  </p>
                </div>
              </div>

              {status.missingConfigHints.length > 0 && (
                <div className="rounded-xl border border-[#7C3AED]/30 bg-[#130D26]/80 p-4 text-[13px] text-[#ECEEF4] leading-relaxed">
                  <p className="font-bold mb-1">
                    {t(
                      'متغيرات البيئة المطلوبة في إعدادات الأسرار (Secrets):',
                      'Required environment variables in server Secrets:'
                    )}
                  </p>
                  <p dir="ltr" className={`font-mono ${textStart} text-[#C4B5FD]`}>
                    {status.missingConfigHints.join(' · ')}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-[14px] font-bold text-white mb-2">
                    {t(
                      `الأعمدة الحالية في جدول products (${status.productsColumns.length})`,
                      `Columns in products table (${status.productsColumns.length})`
                    )}
                  </h3>
                  <p className="text-[12px] text-[#A7AAB8] font-mono leading-relaxed">
                    {status.productsColumns.length > 0
                      ? status.productsColumns.map((c) => `${c.key} (${c.type})`).join(' · ')
                      : t('لم تتم قراءة الأعمدة بعد.', 'Columns not loaded yet.')}
                  </p>
                </div>
                <div>
                  <h3 className="text-[14px] font-bold text-white mb-2">
                    {t(
                      `الأعمدة الحالية في جدول orders (${status.ordersColumns.length})`,
                      `Columns in orders table (${status.ordersColumns.length})`
                    )}
                  </h3>
                  <p className="text-[12px] text-[#A7AAB8] font-mono leading-relaxed">
                    {status.ordersColumns.length > 0
                      ? status.ordersColumns.map((c) => `${c.key} (${c.type})`).join(' · ')
                      : t('لم تتم قراءة الأعمدة بعد.', 'Columns not loaded yet.')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-[#040308]/82 backdrop-blur-sm" onClick={() => setProductModalOpen(false)} />
          <div className="relative z-10 max-h-[90vh] w-full max-w-[700px] overflow-y-auto rounded-2xl border border-[#C8CBD6]/16 bg-[#090714] p-6 sm:p-7">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-5">
              <h2 className="text-[20px] font-bold text-white">
                {form.id ? t('تعديل المنتج', 'Edit product') : t('إضافة منتج جديد', 'Add new product')}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="rounded-lg p-1.5 text-[#A7AAB8] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('اسم المنتج *', 'Product name *')}
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#05040B] px-3 text-[14px] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('القسم', 'Category')}
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#05040B] px-3 text-[14px] text-white"
                  >
                    {STORE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.labelEn}>
                        {isRtl ? `${c.labelAr} (${c.labelEn})` : c.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] text-[#B8BBCB] mb-1">
                  {t('وصف المنتج', 'Description')}
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-white/14 bg-[#05040B] p-3 text-[14px] text-white resize-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('السعر الأصلي *', 'Original price *')}
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.originalPrice}
                    onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#05040B] px-3 font-mono text-[14px] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('سعر الخصم', 'Sale price')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.discountPrice}
                    onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#05040B] px-3 font-mono text-[14px] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('المخزون', 'Stock')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#05040B] px-3 font-mono text-[14px] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('العملة', 'Currency')}
                  </label>
                  <input
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
                    maxLength={3}
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#05040B] px-3 font-mono text-[14px] text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('المنصة', 'Platform')}
                  </label>
                  <input
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                    placeholder="Xbox / PlayStation / PC"
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#05040B] px-3 text-[14px] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('نوع المنتج', 'Product type')}
                  </label>
                  <input
                    value={form.productType}
                    onChange={(e) => setForm({ ...form, productType: e.target.value })}
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#05040B] px-3 text-[14px] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('مدة الاشتراك', 'Duration')}
                  </label>
                  <input
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#05040B] px-3 text-[14px] text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] text-[#B8BBCB] mb-1.5">
                  {t('الصورة الرئيسية', 'Main image')}
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    dir="ltr"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className={`h-10 flex-1 rounded-lg border border-white/14 bg-[#05040B] px-3 text-[13px] text-white ${textStart}`}
                  />
                  <label className="btn-titanium inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-medium whitespace-nowrap">
                    <Upload className="h-4 w-4" />
                    <span>
                      {uploadingImage
                        ? t('جاري الرفع...', 'Uploading...')
                        : t('رفع صورة', 'Upload image')}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>
                {(imagePreviewUrl || form.imageUrl.trim()) && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#05040B] p-2">
                    <p className="mb-2 text-xs text-[#B8BBCB]">
                      {t('معاينة الصورة', 'Image preview')}
                    </p>
                    <img
                      src={imagePreviewUrl || form.imageUrl}
                      alt={form.name || 'Product preview'}
                      className="max-h-52 w-full rounded-lg object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[12px] text-[#B8BBCB] mb-1">
                  {t(
                    'صور إضافية (اختياري — رابط واحد في كل سطر)',
                    'Gallery images (optional — one URL per line)'
                  )}
                </label>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={form.galleryImagesText}
                  onChange={(e) => setForm({ ...form, galleryImagesText: e.target.value })}
                  placeholder="https://..."
                  className={`w-full rounded-lg border border-white/14 bg-[#05040B] p-2.5 text-[12px] text-white ${textStart} resize-none font-mono`}
                />
              </div>

              <div>
                <p className="text-[12px] text-[#B8BBCB] mb-2">
                  {t(
                    'خيارات التفعيل المتاحة لهذا المنتج (تُعرض المتاحة فقط للعميل)',
                    'Enabled activation options (only checked options are shown to customers)'
                  )}
                </p>
                <div className="flex flex-col gap-2">
                  {(['customer_account', 'store_activation', 'activation_key'] as FulfillmentMethodId[]).map(
                    (opt) => (
                      <label key={opt} className="flex items-center gap-2.5 text-[13px] text-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.fulfillmentOptions.includes(opt)}
                          onChange={() => toggleOption(opt)}
                          className="h-4 w-4 accent-[#7C3AED]"
                        />
                        <span>{fulfillmentLabels[opt].title}</span>
                      </label>
                    )
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-2 text-[13px] text-[#ECEEF4]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isNew}
                    onChange={(e) => setForm({ ...form, isNew: e.target.checked })}
                    className="h-4 w-4 accent-[#7C3AED]"
                  />
                  <span>{t('أحدث المنتجات', 'Latest releases')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isOffer}
                    onChange={(e) => setForm({ ...form, isOffer: e.target.checked })}
                    className="h-4 w-4 accent-[#7C3AED]"
                  />
                  <span>{t('العروض الحصرية', 'Exclusive offers')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBestSeller}
                    onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                    className="h-4 w-4 accent-[#7C3AED]"
                  />
                  <span>{t('الأكثر مبيعاً', 'Best sellers')}</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-white/[0.08] pt-5">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="btn-titanium h-10 rounded-lg px-5 text-[13px] font-medium cursor-pointer"
                >
                  {t('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || uploadingImage}
                  className="btn-primary-lux h-10 rounded-lg px-6 text-[13px] font-bold text-white disabled:opacity-55 cursor-pointer"
                >
                  {savingProduct ? t('جاري الحفظ...', 'Saving...') : t('حفظ المنتج', 'Save product')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* One-Time Zero-Persistence Delivery Handoff Modal */}
      {handoffOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-[#040308]/82 backdrop-blur-sm" onClick={() => setHandoffOrder(null)} />
          <div className="relative z-10 max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[#C8CBD6]/16 bg-[#090714] p-6">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-5">
              <div>
                <h2 className="text-[18px] font-bold text-white">
                  {t('تسليم الطلب للعميل', 'Customer order delivery')}
                </h2>
                <p className="text-[12px] text-[#C8CBD6] mt-0.5">
                  {t(
                    'يتم حفظ بيانات التسليم مشفّرة، ولا تظهر للعميل إلا بعد تأكيد الدفع والتسليم.',
                    'Delivery details are encrypted and shown to the customer only after payment and delivery are confirmed.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHandoffOrder(null)}
                className="rounded-lg p-1.5 text-[#A7AAB8] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {handoffResult ? (
              <div className="space-y-4">
                <pre className="whitespace-pre-wrap rounded-xl border border-white/10 bg-[#05040B] p-4 text-[13px] text-[#ECEEF4] font-sans leading-relaxed">
                  {handoffResult.handoffMessage}
                </pre>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(handoffResult.handoffMessage)}
                    className="btn-titanium inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg text-[13px] font-semibold cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                    <span>{t('نسخ التأكيد', 'Copy confirmation')}</span>
                  </button>
                  {handoffResult.whatsappUrl && (
                    <a
                      href={handoffResult.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary-lux inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg text-[13px] font-bold text-white"
                    >
                      <span>{t('إرسال عبر واتساب', 'Send via WhatsApp')}</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handlePrepareHandoff} className="space-y-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setHandoffType('key')}
                    className={`flex-1 h-9 rounded-lg text-[13px] font-semibold cursor-pointer ${
                      handoffType === 'key'
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-white/[0.05] text-[#B8BBCB]'
                    }`}
                  >
                    {t('مفتاح تفعيل مباشر', 'Direct activation key')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHandoffType('instructions')}
                    className={`flex-1 h-9 rounded-lg text-[13px] font-semibold cursor-pointer ${
                      handoffType === 'instructions'
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-white/[0.05] text-[#B8BBCB]'
                    }`}
                  >
                    {t('تعليمات الاشتراك', 'Subscription instructions')}
                  </button>
                </div>

                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {handoffType === 'key'
                      ? t('مفتاح التفعيل (يُحفظ مشفّراً ويظهر بعد التسليم)', 'Activation key (encrypted and shown after delivery)')
                      : t('تفاصيل الاشتراك', 'Subscription details')}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={handoffPayload}
                    onChange={(e) => setHandoffPayload(e.target.value)}
                    placeholder={
                      handoffType === 'key'
                        ? 'XXXXX-XXXXX-XXXXX-XXXXX'
                        : t('تم تفعيل اشتراكك الرسمي بنجاح...', 'Your official subscription is now active...')
                    }
                    className="w-full rounded-lg border border-white/14 bg-[#05040B] p-3 font-mono text-[13px] text-white resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[12px] text-[#B8BBCB] mb-1">
                    {t('تعليمات إضافية', 'Extra instructions')}
                  </label>
                  <textarea
                    rows={2}
                    value={handoffInstructions}
                    onChange={(e) => setHandoffInstructions(e.target.value)}
                    placeholder={t('خطوات التفعيل أو الاسترداد...', 'Redemption or setup steps...')}
                    className="w-full rounded-lg border border-white/14 bg-[#05040B] p-3 text-[13px] text-white resize-none"
                  />
                </div>

                <label className="flex items-center gap-2 text-[13px] text-[#ECEEF4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={handoffMarkDelivered}
                    onChange={(e) => setHandoffMarkDelivered(e.target.checked)}
                    className="h-4 w-4 accent-[#7C3AED]"
                  />
                  <span>{t('تحديث حالة الطلب إلى "مكتمل ومسلّم"', 'Mark order as "Delivered"')}</span>
                </label>

                <button
                  type="submit"
                  disabled={handoffBusy}
                  className="btn-primary-lux h-11 w-full rounded-xl text-[14px] font-bold text-white disabled:opacity-55 cursor-pointer"
                >
                  {handoffBusy
                    ? t('جاري التجهيز...', 'Preparing...')
                    : t('حفظ بيانات التسليم بأمان', 'Save delivery securely')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
