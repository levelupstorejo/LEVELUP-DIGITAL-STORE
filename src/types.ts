export type StoreCategoryId =
  | 'all'
  | 'xbox-games'
  | 'game-pass'
  | 'fortnite-crew'
  | 'fortnite-skins'
  | 'playstation-plus'
  | 'digital-cards'
  | 'entertainment'
  | 'offers';

export type FulfillmentMethodId =
  | 'customer_account'
  | 'store_activation'
  | 'activation_key';

export type PaymentMethodId = 'cliq' | 'bank_transfer' | 'payment_link' | 'contact_admin';

export const CLIQ_PAYMENT_CONFIG = {
  bankNameAr: 'البنك العربي',
  bankNameEn: 'Arab Bank',
  alias: 'LEVELUP2',
  currency: 'JOD',
} as const;

export interface StoreCategoryDef {
  id: StoreCategoryId;
  labelAr: string;
  labelEn: string;
  subtitleAr: string;
  subtitleEn: string;
  image: string;
  subBrands?: string[];
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  categoryId: StoreCategoryId;
  platform: string;
  productType: string;
  duration: string;
  originalPrice: number;
  discountPrice: number | null;
  currency: string;
  stock: number;
  inStock: boolean;
  imageUrl: string;
  galleryImages: string[];
  fulfillmentOptions: FulfillmentMethodId[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  isOffer: boolean;
  badge?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  originalPrice: number;
  currency: string;
  duration: string;
  productType: string;
  quantity: number;
  fulfillmentMethod: FulfillmentMethodId;
  accountIdentifier?: string;
}

export type PaymentStatus = 'pending' | 'paid' | 'rejected' | 'failed' | 'refunded';
export type ActivationStatus = 'pending' | 'in_progress' | 'completed';
export type DeliveryStatus =
  | 'pending'
  | 'processing'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export interface OrderItemSummary {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  fulfillmentMethod: FulfillmentMethodId;
  duration?: string;
  accountIdentifier?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  items: OrderItemSummary[];
  totalAmount: number;
  currency: string;
  paymentMethod?: PaymentMethodId | string;
  paymentStatus: PaymentStatus;
  activationStatus?: ActivationStatus;
  deliveryStatus: DeliveryStatus;
  customerNote?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AppwriteSchemaColumn {
  key: string;
  type: string;
  required: boolean;
  array?: boolean;
  size?: number;
  elements?: string[];
}

export interface ConnectionStatus {
  connected: boolean;
  configured: boolean;
  endpoint: string;
  projectId: string;
  databaseName: string;
  databaseIdFound: boolean;
  apiMode: 'tablesdb' | 'databases' | 'unconnected';
  productsTableReady: boolean;
  ordersTableReady: boolean;
  storageReady: boolean;
  productsColumns: AppwriteSchemaColumn[];
  ordersColumns: AppwriteSchemaColumn[];
  missingConfigHints: string[];
  errorMessage?: string;
}

const OFFICIAL_ASSET_BASE = `${import.meta.env.BASE_URL}src/assets/images/`;

export const OFFICIAL_ASSETS = {
  proGamerHero: `${OFFICIAL_ASSET_BASE}pro_gamer_l_hero_1798749457891.jpg`,
  xboxTitanium: `${OFFICIAL_ASSET_BASE}sec_xbox_titanium_1798749457748.jpg`,
  fortniteCyber: `${OFFICIAL_ASSET_BASE}sec_fortnite_cyber_1798749457928.jpg`,
  psMonolith: `${OFFICIAL_ASSET_BASE}sec_ps_monolith_1798749459483.jpg`,
  entertainmentCinema: `${OFFICIAL_ASSET_BASE}sec_entertainment_cinema_1798749459074.jpg`,
  digitalVaultCards: `${OFFICIAL_ASSET_BASE}sec_digital_vault_cards_1798749459745.jpg`,
} as const;

export const STORE_CATEGORIES: StoreCategoryDef[] = [
  {
    id: 'xbox-games',
    labelAr: 'ألعاب Xbox',
    labelEn: 'Xbox Games',
    subtitleAr: 'ألعاب رقمية رسمية تُفعّل على حسابك الشخصي فقط.',
    subtitleEn: 'Official digital games activated exclusively on your personal account.',
    image: OFFICIAL_ASSETS.xboxTitanium,
  },
  {
    id: 'game-pass',
    labelAr: 'اشتراكات Game Pass',
    labelEn: 'Game Pass Subscriptions',
    subtitleAr: 'باقات Ultimate و Core و PC الرسمية بتفعيل مضمون.',
    subtitleEn: 'Official Ultimate, Core, and PC plans with guaranteed activation.',
    image: OFFICIAL_ASSETS.xboxTitanium,
  },
  {
    id: 'fortnite-crew',
    labelAr: 'Fortnite Crew',
    labelEn: 'Fortnite Crew',
    subtitleAr: 'العضوية الشهرية الرسمية مع الـ Battle Pass والـ V-Bucks.',
    subtitleEn: 'Official monthly membership with Battle Pass and V-Bucks.',
    image: OFFICIAL_ASSETS.fortniteCyber,
  },
  {
    id: 'fortnite-skins',
    labelAr: 'Fortnite Skins',
    labelEn: 'Fortnite Skins',
    subtitleAr: 'حزم وسكنات رقمية أصلية تُفعّل على حسابك الشخصي.',
    subtitleEn: 'Original digital skins and bundles for your personal account.',
    image: OFFICIAL_ASSETS.fortniteCyber,
  },
  {
    id: 'playstation-plus',
    labelAr: 'PlayStation Plus',
    labelEn: 'PlayStation Plus',
    subtitleAr: 'عضويات Essential و Extra و Deluxe الرسمية.',
    subtitleEn: 'Official Essential, Extra, and Deluxe memberships.',
    image: OFFICIAL_ASSETS.psMonolith,
  },
  {
    id: 'digital-cards',
    labelAr: 'Digital Cards',
    labelEn: 'Digital Cards',
    subtitleAr: 'بطاقات شحن رقمية معتمدة لمتاجر الألعاب العالمية.',
    subtitleEn: 'Authorized digital top-up cards for global gaming stores.',
    image: OFFICIAL_ASSETS.digitalVaultCards,
  },
  {
    id: 'entertainment',
    labelAr: 'عالم الترفيه',
    labelEn: 'Entertainment World',
    subtitleAr: 'اشتراكات خاصة ورسمية 100% لأشهر منصات البث والإنتاجية.',
    subtitleEn: '100% private official subscriptions for top streaming and productivity platforms.',
    image: OFFICIAL_ASSETS.entertainmentCinema,
    subBrands: [
      'Netflix',
      'Disney+',
      'Shahid',
      'Spotify',
      'YouTube Premium',
      'ChatGPT Plus',
    ],
  },
  {
    id: 'offers',
    labelAr: 'العروض الحصرية',
    labelEn: 'Exclusive Offers',
    subtitleAr: 'تخفيضات مختارة لفترة محدودة على باقات مختارة.',
    subtitleEn: 'Curated limited-time discounts on selected packages.',
    image: OFFICIAL_ASSETS.digitalVaultCards,
  },
];

export const FULFILLMENT_LABELS: Record<
  FulfillmentMethodId,
  { title: string; description: string; short: string; requiresAccountId: boolean }
> = {
  customer_account: {
    title: 'إرسال حساب العميل لتفعيل الاشتراك',
    description:
      'أدخل البريد الإلكتروني أو اسم المستخدم فقط — لا تدخل كلمة المرور هنا أبداً، ويتم التنسيق معك بأمان عند التفعيل.',
    short: 'تفعيل على حسابك',
    requiresAccountId: true,
  },
  store_activation: {
    title: 'طلب التفعيل بواسطة إدارة المتجر',
    description:
      'يتولى فريق LEVEL UP STORE تجهيز وتفعيل اشتراكك الرسمي مباشرة بعد تأكيد الطلب.',
    short: 'تفعيل بواسطة الإدارة',
    requiresAccountId: false,
  },
  activation_key: {
    title: 'استلام مفتاح تفعيل واستخدامه بنفسك',
    description:
      'تستلم مفتاحاً رقمياً رسمياً لتفعيله بنفسك بكل سهولة وأمان.',
    short: 'مفتاح تفعيل مباشر',
    requiresAccountId: false,
  },
};

export const FULFILLMENT_LABELS_EN: Record<
  FulfillmentMethodId,
  { title: string; description: string; short: string; requiresAccountId: boolean }
> = {
  customer_account: {
    title: 'Activate directly on your account',
    description:
      'Enter your email or username only — never enter your password here. We coordinate activation securely with you.',
    short: 'On your account',
    requiresAccountId: true,
  },
  store_activation: {
    title: 'Activation by store team',
    description:
      'The LEVEL UP STORE team prepares and activates your official subscription right after order confirmation.',
    short: 'Store activation',
    requiresAccountId: false,
  },
  activation_key: {
    title: 'Receive an activation key to redeem yourself',
    description:
      'Receive an official digital key to redeem yourself easily and securely.',
    short: 'Direct key',
    requiresAccountId: false,
  },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  cliq: 'CliQ — البنك العربي',
  bank_transfer: 'تحويل بنكي',
  payment_link: 'رابط دفع إلكتروني / K-Net',
  contact_admin: 'التنسيق عند تواصل الإدارة',
};

export const PAYMENT_METHOD_LABELS_EN: Record<PaymentMethodId, string> = {
  cliq: 'CliQ — Arab Bank',
  bank_transfer: 'Bank transfer',
  payment_link: 'Payment link / K-Net',
  contact_admin: 'Coordinate with store team',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'بانتظار الدفع',
  paid: 'مدفوع',
  rejected: 'مرفوض',
  failed: 'فشل الدفع',
  refunded: 'مسترد',
};

export const PAYMENT_STATUS_LABELS_EN: Record<PaymentStatus, string> = {
  pending: 'Awaiting payment',
  paid: 'Paid',
  rejected: 'Rejected',
  failed: 'Payment failed',
  refunded: 'Refunded',
};

export const ACTIVATION_STATUS_LABELS: Record<ActivationStatus, string> = {
  pending: 'بانتظار التفعيل',
  in_progress: 'جاري التفعيل',
  completed: 'مكتمل التفعيل',
};

export const ACTIVATION_STATUS_LABELS_EN: Record<ActivationStatus, string> = {
  pending: 'Pending activation',
  in_progress: 'In progress',
  completed: 'Activated',
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  pending: 'تم استلام الطلب',
  processing: 'قيد التجهيز',
  ready: 'جاهز للتسليم',
  delivered: 'مكتمل ومسلّم',
  cancelled: 'ملغي',
};

export const DELIVERY_STATUS_LABELS_EN: Record<DeliveryStatus, string> = {
  pending: 'Order received',
  processing: 'Processing',
  ready: 'Ready for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function getFulfillmentLabels(lang: 'ar' | 'en') {
  return lang === 'en' ? FULFILLMENT_LABELS_EN : FULFILLMENT_LABELS;
}

export function getPaymentMethodLabels(lang: 'ar' | 'en') {
  return lang === 'en' ? PAYMENT_METHOD_LABELS_EN : PAYMENT_METHOD_LABELS;
}

export function getPaymentStatusLabels(lang: 'ar' | 'en') {
  return lang === 'en' ? PAYMENT_STATUS_LABELS_EN : PAYMENT_STATUS_LABELS;
}

export function getActivationStatusLabels(lang: 'ar' | 'en') {
  return lang === 'en' ? ACTIVATION_STATUS_LABELS_EN : ACTIVATION_STATUS_LABELS;
}

export function getDeliveryStatusLabels(lang: 'ar' | 'en') {
  return lang === 'en' ? DELIVERY_STATUS_LABELS_EN : DELIVERY_STATUS_LABELS;
}

export const PROHIBITED_SHARED_TERMS = [
  'shared',
  'مشترك',
  'مشتركة',
  'حساب مشترك',
  'حسابات مشتركة',
];

export function formatMoney(amount: number, currency = 'JOD'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency && currency.length === 3 ? currency : 'JOD',
      minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `${safe.toFixed(2)} ${currency || 'JOD'}`;
  }
}

export function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/api/media/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function getCategoryFallbackImage(categoryId: StoreCategoryId): string {
  const found = STORE_CATEGORIES.find((c) => c.id === categoryId);
  return found?.image || OFFICIAL_ASSETS.digitalVaultCards;
}
