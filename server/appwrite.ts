import crypto from 'node:crypto';

import type {
  ActivationStatus,
  AppwriteSchemaColumn,
  ConnectionStatus,
  DeliveryStatus,
  FulfillmentMethodId,
  OrderItemSummary,
  OrderRecord,
  PaymentStatus,
  Product,
  StoreCategoryId,
} from '../src/types.ts';
import { PROHIBITED_SHARED_TERMS, sanitizeImageUrl, STORE_CATEGORIES } from '../src/types.ts';

type EncryptedOrderDelivery = {
  version: 1;
  kind: 'key' | 'instructions';
  iv: string;
  tag: string;
  ciphertext: string;
};

function getOrderDeliveryEncryptionKey(): Buffer {
  const raw = (process.env.ORDER_DELIVERY_ENCRYPTION_KEY || '').trim();
  const key = Buffer.from(raw, 'base64');

  if (
    !raw ||
    key.length !== 32 ||
    key.toString('base64').replace(/=+$/, '') !== raw.replace(/=+$/, '')
  ) {
    throw new Error('Order delivery encryption is not configured correctly.');
  }

  return key;
}

function encryptOrderDelivery(
  kind: 'key' | 'instructions',
  value: string
): string {
  let stage = 'read-key';
  try {
    const key = getOrderDeliveryEncryptionKey();

    stage = 'generate-iv';
    const iv = crypto.randomBytes(12);

    stage = 'create-cipher';
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

    stage = 'encrypt-value';
    const ciphertext = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);

    stage = 'build-payload';
    const payload: EncryptedOrderDelivery = {
      version: 1,
      kind,
      iv: iv.toString('base64'),
      tag: cipher.getAuthTag().toString('base64'),
      ciphertext: ciphertext.toString('base64'),
    };

    return JSON.stringify(payload);
  } catch (error) {
    console.error('[Secure Delivery Diagnostics] Encryption failure:', {
      stage,
      errorName: error instanceof Error ? error.name : 'unknown',
    });
    throw error;
  }
}

function decryptOrderDelivery(
  raw: string
): { kind: 'key' | 'instructions'; value: string } {
  const payload = JSON.parse(raw) as EncryptedOrderDelivery;

  if (
    payload.version !== 1 ||
    (payload.kind !== 'key' && payload.kind !== 'instructions') ||
    typeof payload.iv !== 'string' ||
    typeof payload.tag !== 'string' ||
    typeof payload.ciphertext !== 'string'
  ) {
    throw new Error('Invalid encrypted delivery payload.');
  }

  const isCanonicalBase64 = (value: string) =>
    /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value);

  if (
    !isCanonicalBase64(payload.iv) ||
    !isCanonicalBase64(payload.tag) ||
    !isCanonicalBase64(payload.ciphertext)
  ) {
    throw new Error('Invalid encrypted delivery encoding.');
  }

  const key = getOrderDeliveryEncryptionKey();
  const iv = Buffer.from(payload.iv, 'base64');
  const tag = Buffer.from(payload.tag, 'base64');
  const ciphertext = Buffer.from(payload.ciphertext, 'base64');

  if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
    throw new Error('Invalid encrypted delivery parameters.');
  }

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);

  const value = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString('utf8');

  return { kind: payload.kind, value };
}

export const APPWRITE_DEFAULT_ENDPOINT = 'https://sfo.cloud.appwrite.io/v1';
export const APPWRITE_DEFAULT_PROJECT_ID = '6b36686a0026b656ac23';

export interface AppwriteConfig {
  endpoint: string;
  projectId: string;
  apiKey: string;
  databaseId: string;
  productsTableId: string;
  ordersTableId: string;
  orderDeliveriesTableId: string;
  storageBucketId: string;
}

export function getAppwriteConfig(): AppwriteConfig {
  return {
    endpoint: (process.env.APPWRITE_ENDPOINT || APPWRITE_DEFAULT_ENDPOINT).replace(/\/+$/, ''),
    projectId: process.env.APPWRITE_PROJECT_ID || APPWRITE_DEFAULT_PROJECT_ID,
    apiKey: (process.env.APPWRITE_API_KEY || '').trim(),
    databaseId: (process.env.APPWRITE_DATABASE_ID || '').trim(),
    productsTableId: (process.env.APPWRITE_PRODUCTS_TABLE_ID || 'products').trim(),
    ordersTableId: (process.env.APPWRITE_ORDERS_TABLE_ID || 'orders').trim(),
    orderDeliveriesTableId: (process.env.APPWRITE_ORDER_DELIVERIES_TABLE_ID || '').trim(),
    storageBucketId: (process.env.APPWRITE_STORAGE_BUCKET_ID || '').trim(),
  };
}

interface DiscoveredContext {
  apiMode: 'tablesdb' | 'databases';
  databaseId: string;
  databaseName: string;
  productsTableId: string;
  ordersTableId: string;
  orderDeliveriesTableId: string;
  orderDeliveriesColumns: AppwriteSchemaColumn[];
  productsColumns: AppwriteSchemaColumn[];
  ordersColumns: AppwriteSchemaColumn[];
  storageBucketId: string;
  discoveredAt: number;
}

let cachedContext: DiscoveredContext | null = null;
const CACHE_TTL_MS = 60_000;

// Keys strictly banned from ever being persisted into Appwrite tables.
const BANNED_SENSITIVE_KEY_PATTERN =
  /(password|passcode|passwd|secret|activation_?key|license_?key|redeem_?code|pin_?code|private_?key|card_?number|cvv)/i;

function buildHeaders(config: AppwriteConfig, includeKey = true, json = true): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Appwrite-Project': config.projectId,
  };
  if (includeKey && config.apiKey) {
    headers['X-Appwrite-Key'] = config.apiKey;
  }
  if (json) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function appwriteFetch(
  path: string,
  options: RequestInit = {},
  includeKey = true
): Promise<{ ok: boolean; status: number; data: any; rawText: string }> {
  const config = getAppwriteConfig();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...buildHeaders(config, includeKey, !isFormData),
    ...(options.headers as Record<string, string> | undefined),
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${config.endpoint}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    const rawText = await res.text();
    let data: any = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      data = null;
    }
    return { ok: res.ok, status: res.status, data, rawText };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: { message: err?.message || 'Network error reaching Appwrite' },
      rawText: '',
    };
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeColumnList(rawList: any[]): AppwriteSchemaColumn[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter((c) => c && typeof c.key === 'string')
    .map((c) => ({
      key: String(c.key),
      type: String(c.type || 'string'),
      required: Boolean(c.required),
      array: Boolean(c.array),
      size: typeof c.size === 'number' ? c.size : undefined,
      elements: Array.isArray(c.elements) ? c.elements.map(String) : undefined,
    }));
}

export function clearAppwriteCache(): void {
  cachedContext = null;
}

/**
 * Discovers the existing "Production TablesDB" database and reads the exact
 * existing columns on `products` and `orders` WITHOUT modifying the schema.
 */
export async function discoverAppwriteContext(force = false): Promise<DiscoveredContext | null> {
  const config = getAppwriteConfig();
  if (!config.apiKey && !config.databaseId) {
    return null;
  }
  if (!force && cachedContext && Date.now() - cachedContext.discoveredAt < CACHE_TTL_MS) {
    return cachedContext;
  }

  let apiMode: 'tablesdb' | 'databases' = 'tablesdb';
  let databaseId = config.databaseId;
  let databaseName = 'Production TablesDB';

  // Auto-discover database ID via server API key when not explicitly set.
  if (config.apiKey) {
    const dbRes = await appwriteFetch('/tablesdb', { method: 'GET' });
    if (dbRes.ok && Array.isArray(dbRes.data?.databases) && dbRes.data.databases.length > 0) {
      apiMode = 'tablesdb';
      const list = dbRes.data.databases;
      const match =
        (databaseId && list.find((d: any) => d.$id === databaseId)) ||
        list.find((d: any) => String(d.name || '').toLowerCase() === 'production tablesdb') ||
        list.find((d: any) => String(d.name || '').toLowerCase().includes('production')) ||
        list[0];
      if (match) {
        databaseId = String(match.$id);
        databaseName = String(match.name || databaseName);
      }
    } else if (!databaseId) {
      // Fallback check for legacy Databases API
      const legacyRes = await appwriteFetch('/databases', { method: 'GET' });
      if (legacyRes.ok && Array.isArray(legacyRes.data?.databases) && legacyRes.data.databases.length > 0) {
        apiMode = 'databases';
        const list = legacyRes.data.databases;
        const match =
          list.find((d: any) => String(d.name || '').toLowerCase().includes('production')) ||
          list[0];
        if (match) {
          databaseId = String(match.$id);
          databaseName = String(match.name || databaseName);
        }
      }
    }
  }

  if (!databaseId) {
    return null;
  }

  // Locate exact table IDs without creating any tables.
  let productsTableId = config.productsTableId;
  let ordersTableId = config.ordersTableId;
  let productsColumns: AppwriteSchemaColumn[] = [];
  let ordersColumns: AppwriteSchemaColumn[] = [];
  let orderDeliveriesTableId = config.orderDeliveriesTableId;
  let orderDeliveriesColumns: AppwriteSchemaColumn[] = [];

  if (config.apiKey && apiMode === 'tablesdb') {
    const tablesRes = await appwriteFetch(`/tablesdb/${encodeURIComponent(databaseId)}/tables`, {
      method: 'GET',
    });
    if (tablesRes.ok && Array.isArray(tablesRes.data?.tables)) {
      const tables = tablesRes.data.tables;
      const prodTable =
        tables.find((t: any) => t.$id === productsTableId) ||
        tables.find((t: any) => String(t.name || '').toLowerCase() === 'products');
      const ordTable =
        tables.find((t: any) => t.$id === ordersTableId) ||
        tables.find((t: any) => String(t.name || '').toLowerCase() === 'orders');
      const deliveryTable = tables.find((t: any) => t.$id === orderDeliveriesTableId) ||
        tables.find((t: any) => String(t.name || '').toLowerCase() === 'order deliveries');
      if (prodTable) productsTableId = String(prodTable.$id);
      if (ordTable) ordersTableId = String(ordTable.$id);
      if (deliveryTable) orderDeliveriesTableId = String(deliveryTable.$id);
    }

    const [pCols, oCols] = await Promise.all([
      appwriteFetch(
        `/tablesdb/${encodeURIComponent(databaseId)}/tables/${encodeURIComponent(productsTableId)}/columns`,
        { method: 'GET' }
      ),
      appwriteFetch(
        `/tablesdb/${encodeURIComponent(databaseId)}/tables/${encodeURIComponent(ordersTableId)}/columns`,
        { method: 'GET' }
      ),
    ]);

    if (pCols.ok) {
      productsColumns = normalizeColumnList(pCols.data?.columns || pCols.data?.attributes || []);
    }
    if (oCols.ok) {
      ordersColumns = normalizeColumnList(oCols.data?.columns || oCols.data?.attributes || []);
    }
      if (orderDeliveriesTableId) {
        const dCols = await appwriteFetch(
          `/tablesdb/${encodeURIComponent(databaseId)}/tables/${encodeURIComponent(orderDeliveriesTableId)}/columns`,
          { method: 'GET' }
        );
        if (dCols.ok) {
          orderDeliveriesColumns = normalizeColumnList(dCols.data?.columns || dCols.data?.attributes || []);
        }
      }
  } else if (config.apiKey && apiMode === 'databases') {
    const [pCols, oCols] = await Promise.all([
      appwriteFetch(
        `/databases/${encodeURIComponent(databaseId)}/collections/${encodeURIComponent(productsTableId)}/attributes`,
        { method: 'GET' }
      ),
      appwriteFetch(
        `/databases/${encodeURIComponent(databaseId)}/collections/${encodeURIComponent(ordersTableId)}/attributes`,
        { method: 'GET' }
      ),
    ]);
    if (pCols.ok) productsColumns = normalizeColumnList(pCols.data?.attributes || []);
    if (oCols.ok) ordersColumns = normalizeColumnList(oCols.data?.attributes || []);
  }

  let storageBucketId = config.storageBucketId;
  if (config.apiKey && !storageBucketId) {
    const bucketsRes = await appwriteFetch('/storage/buckets', { method: 'GET' });
    if (bucketsRes.ok && Array.isArray(bucketsRes.data?.buckets) && bucketsRes.data.buckets.length > 0) {
      storageBucketId = String(bucketsRes.data.buckets[0].$id);
    }
  }

  cachedContext = {
    apiMode,
    databaseId,
    databaseName,
    productsTableId,
    ordersTableId,
    orderDeliveriesTableId,
    orderDeliveriesColumns,
    productsColumns,
    ordersColumns,
    storageBucketId,
    discoveredAt: Date.now(),
  };

  return cachedContext;
}

export async function getConnectionStatus(): Promise<ConnectionStatus> {
  const config = getAppwriteConfig();
  const missingConfigHints: string[] = [];
  if (!config.apiKey) missingConfigHints.push('APPWRITE_API_KEY');
  if (!config.databaseId) missingConfigHints.push('APPWRITE_DATABASE_ID');

  const ctx = await discoverAppwriteContext(true);
  if (!ctx) {
    return {
      connected: false,
      configured: Boolean(config.apiKey || config.databaseId),
      endpoint: config.endpoint,
      projectId: config.projectId,
      databaseName: 'Production TablesDB',
      databaseIdFound: Boolean(config.databaseId),
      apiMode: 'unconnected',
      productsTableReady: false,
      ordersTableReady: false,
      storageReady: false,
      productsColumns: [],
      ordersColumns: [],
      missingConfigHints,
      errorMessage: !config.apiKey
        ? 'بانتظار إضافة مفتاح الخادم السري (APPWRITE_API_KEY) في إعدادات الأسرار للاتصال الآمن بقاعدة البيانات.'
        : 'تعذّر العثور على قاعدة البيانات Production TablesDB — يرجى التحقق من APPWRITE_DATABASE_ID وصلاحيات المفتاح.',
    };
  }

  const rowsPath = buildRowsPath(ctx, ctx.productsTableId);
  const probe = await appwriteFetch(rowsPath, { method: 'GET' }, Boolean(config.apiKey));

  return {
    connected: probe.ok,
    configured: true,
    endpoint: config.endpoint,
    projectId: config.projectId,
    databaseName: ctx.databaseName,
    databaseIdFound: true,
    apiMode: ctx.apiMode,
    productsTableReady: ctx.productsColumns.length > 0 || probe.ok,
    ordersTableReady: ctx.ordersColumns.length > 0,
    storageReady: Boolean(ctx.storageBucketId),
    productsColumns: ctx.productsColumns,
    ordersColumns: ctx.ordersColumns,
    missingConfigHints: config.apiKey ? [] : missingConfigHints,
    errorMessage: probe.ok
      ? undefined
      : probe.data?.message || `Appwrite returned status ${probe.status}`,
  };
}


const CATEGORY_SETTINGS_TABLE_ID = '6b37f2b000169bcaccb9';
const CATEGORY_SETTINGS_KEY = 'category_images';

export async function readCategoryImagesMapFromAppwrite(): Promise<Partial<Record<StoreCategoryId, string>>> {
  const ctx = await discoverAppwriteContext();
  const config = getAppwriteConfig();
  if (!ctx || !config.apiKey) return {};

  const query = JSON.stringify({
    method: 'equal',
    attribute: 'setting_key',
    values: [CATEGORY_SETTINGS_KEY],
  });

  const result = await appwriteFetch(
    `${buildRowsPath(ctx, CATEGORY_SETTINGS_TABLE_ID)}?queries[]=${encodeURIComponent(query)}`
  );

  if (!result.ok || !Array.isArray(result.data?.rows)) return {};

  const row = result.data.rows[0];
  if (!row || typeof row.setting_value !== 'string') return {};

  try {
    const parsed = JSON.parse(row.setting_value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    const clean: Partial<Record<StoreCategoryId, string>> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!STORE_CATEGORIES.some((category) => category.id === key)) continue;
      const safe = sanitizeImageUrl(value);
      if (safe) clean[key as StoreCategoryId] = safe;
    }
    return clean;
  } catch {
    return {};
  }
}

export async function writeCategoryImagesMapToAppwrite(
  map: Partial<Record<StoreCategoryId, string>>
): Promise<boolean> {
  const ctx = await discoverAppwriteContext();
  const config = getAppwriteConfig();
  if (!ctx || !config.apiKey) return false;

  const clean: Partial<Record<StoreCategoryId, string>> = {};
  for (const [key, value] of Object.entries(map)) {
    if (!STORE_CATEGORIES.some((category) => category.id === key)) continue;
    const safe = sanitizeImageUrl(value);
    if (safe) clean[key as StoreCategoryId] = safe;
  }

  const query = JSON.stringify({
    method: 'equal',
    attribute: 'setting_key',
    values: [CATEGORY_SETTINGS_KEY],
  });

  const list = await appwriteFetch(
    `${buildRowsPath(ctx, CATEGORY_SETTINGS_TABLE_ID)}?queries[]=${encodeURIComponent(query)}`
  );
  if (!list.ok) return false;

  const data = {
    setting_key: CATEGORY_SETTINGS_KEY,
    setting_value: JSON.stringify(clean),
  };
  const existing = Array.isArray(list.data?.rows) ? list.data.rows[0] : null;

  const saved = existing?.$id
    ? await appwriteFetch(
        buildRowsPath(ctx, CATEGORY_SETTINGS_TABLE_ID, String(existing.$id)),
        { method: 'PATCH', body: JSON.stringify({ data }) }
      )
    : await appwriteFetch(
        buildRowsPath(ctx, CATEGORY_SETTINGS_TABLE_ID),
        {
          method: 'POST',
          body: JSON.stringify(
            ctx.apiMode === 'tablesdb'
              ? { rowId: 'unique()', data }
              : { documentId: 'unique()', data }
          ),
        }
      );

  return saved.ok;
}

function buildRowsPath(ctx: DiscoveredContext, tableId: string, rowId?: string): string {
  const db = encodeURIComponent(ctx.databaseId);
  const tbl = encodeURIComponent(tableId);
  const base =
    ctx.apiMode === 'tablesdb'
      ? `/tablesdb/${db}/tables/${tbl}/rows`
      : `/databases/${db}/collections/${tbl}/documents`;
  return rowId ? `${base}/${encodeURIComponent(rowId)}` : base;
}

function pickValue(row: Record<string, any>, aliases: string[]): any {
  for (const key of aliases) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
      return row[key];
    }
  }
  const lowerEntries = Object.entries(row).map(([k, v]) => [k.toLowerCase(), v] as const);
  for (const key of aliases) {
    const found = lowerEntries.find(([k]) => k === key.toLowerCase());
    if (found && found[1] !== undefined && found[1] !== null && found[1] !== '') {
      return found[1];
    }
  }
  return undefined;
}

function mapCategoryToId(raw: string): StoreCategoryId {
  const s = (raw || '').toLowerCase().trim();
  if (s.includes('game pass') || s.includes('gamepass') || s.includes('جيم باس')) return 'game-pass';
  if (s.includes('xbox') || s.includes('إكس بوكس') || s.includes('اكس بوكس')) return 'xbox-games';
  if (s.includes('crew') || s.includes('كرو')) return 'fortnite-crew';
  if (s.includes('fortnite') || s.includes('skin') || s.includes('فورتنايت') || s.includes('سكن'))
    return 'fortnite-skins';
  if (s.includes('playstation') || s.includes('ps plus') || s.includes('psn') || s.includes('بلايستيشن'))
    return 'playstation-plus';
  if (s.includes('card') || s.includes('بطاق') || s.includes('gift')) return 'digital-cards';
  if (
    s.includes('entertain') ||
    s.includes('ترفيه') ||
    s.includes('netflix') ||
    s.includes('disney') ||
    s.includes('shahid') ||
    s.includes('spotify') ||
    s.includes('youtube') ||
    s.includes('chatgpt')
  )
    return 'entertainment';
  if (s.includes('offer') || s.includes('عرض') || s.includes('عروض') || s.includes('deal'))
    return 'offers';
  return 'digital-cards';
}

function normalizeFulfillmentOptions(raw: any): FulfillmentMethodId[] {
  const valid: FulfillmentMethodId[] = [];
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.startsWith('[')
        ? (() => {
            try {
              const p = JSON.parse(raw);
              return Array.isArray(p) ? p : [raw];
            } catch {
              return raw.split(/[,|;]+/);
            }
          })()
        : raw.split(/[,|;]+/)
      : [];

  for (const item of list) {
    const s = String(item || '').toLowerCase().trim();
    if (!s) continue;
    if (
      s === 'customer_account' ||
      s.includes('account') ||
      s.includes('حسابه') ||
      s.includes('حسابك') ||
      s.includes('إرسال')
    ) {
      if (!valid.includes('customer_account')) valid.push('customer_account');
    } else if (
      s === 'store_activation' ||
      s.includes('store') ||
      s.includes('admin') ||
      s.includes('إدارة') ||
      s.includes('المتجر')
    ) {
      if (!valid.includes('store_activation')) valid.push('store_activation');
    } else if (
      s === 'activation_key' ||
      s.includes('key') ||
      s.includes('code') ||
      s.includes('مفتاح') ||
      s.includes('كود')
    ) {
      if (!valid.includes('activation_key')) valid.push('activation_key');
    }
  }

  return valid;
}

function isSharedAccountViolation(text: string): boolean {
  const lower = (text || '').toLowerCase();
  return PROHIBITED_SHARED_TERMS.some((term) => lower.includes(term));
}

function parseBool(v: any): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v > 0;
  if (typeof v === 'string') {
    return ['true', '1', 'yes', 'on', 'نعم'].includes(v.trim().toLowerCase());
  }
  return false;
}

function parseNum(v: any, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeProductRow(row: Record<string, any>): Product | null {
  const id = String(row.$id || row.id || '');
  if (!id) return null;

  const name = String(pickValue(row, ['name', 'title', 'productName', 'product_name']) || '');
  const description = String(
    pickValue(row, ['description', 'desc', 'details', 'summary']) || ''
  );
  const category = String(
    pickValue(row, ['category', 'section', 'categoryName', 'category_name', 'group']) || ''
  );
  const productType = String(
    pickValue(row, ['productType', 'product_type', 'type', 'kind']) || 'اشتراك رقمي خاص'
  );

  // Strictly block shared accounts from ever appearing in the storefront.
  if (isSharedAccountViolation(`${name} ${category} ${productType}`)) {
    return null;
  }

  const originalPrice = parseNum(
    pickValue(row, ['originalPrice', 'original_price', 'price', 'regularPrice', 'regular_price']),
    0
  );
  const rawDiscount = pickValue(row, [
    'discountPrice',
    'discount_price',
    'salePrice',
    'sale_price',
    'offerPrice',
    'offer_price',
    'finalPrice',
    'final_price',
  ]);
  const discountCandidate = rawDiscount !== undefined ? parseNum(rawDiscount, NaN) : NaN;
  const discountPrice =
    Number.isFinite(discountCandidate) && discountCandidate >= 0 && discountCandidate < originalPrice
      ? discountCandidate
      : null;

  const rawStock = pickValue(row, ['stock', 'quantity', 'qty', 'inventory', 'availableQty']);
  const stock = rawStock !== undefined ? Math.max(0, Math.floor(parseNum(rawStock, 0))) : 1;
  const explicitInStock = pickValue(row, ['inStock', 'in_stock', 'available', 'isActive', 'is_active', 'active']);
  const inStock = explicitInStock !== undefined ? parseBool(explicitInStock) && stock > 0 : stock > 0;

  const rawImage = pickValue(row, [
    'imageUrl',
    'image_url',
    'image',
    'cover',
    'coverUrl',
    'cover_url',
    'thumbnail',
    'img',
  ]);

  const rawOptions = pickValue(row, [
    'fulfillmentOptions',
    'fulfillment_options',
    'activationOptions',
    'activation_options',
    'deliveryOptions',
    'delivery_options',
    'deliveryMethods',
    'methods',
  ]);
  const parsedOptions = normalizeFulfillmentOptions(rawOptions);
  // Check individual boolean flags if present on existing table schema
  if (parseBool(pickValue(row, ['allowCustomerAccount', 'allow_customer_account']))) {
    if (!parsedOptions.includes('customer_account')) parsedOptions.push('customer_account');
  }
  if (parseBool(pickValue(row, ['allowStoreActivation', 'allow_store_activation']))) {
    if (!parsedOptions.includes('store_activation')) parsedOptions.push('store_activation');
  }
  if (parseBool(pickValue(row, ['allowActivationKey', 'allow_activation_key']))) {
    if (!parsedOptions.includes('activation_key')) parsedOptions.push('activation_key');
  }

  const rawGallery = pickValue(row, [
    'galleryImages',
    'gallery_images',
    'gallery',
    'images',
    'additionalImages',
    'additional_images',
  ]);
  const galleryList = Array.isArray(rawGallery)
    ? rawGallery.map(sanitizeImageUrl).filter(Boolean)
    : typeof rawGallery === 'string'
      ? rawGallery
          .split(/[\n,]+/)
          .map((s) => sanitizeImageUrl(s.trim()))
          .filter(Boolean)
      : [];

  return {
    id,
    name: name || 'منتج رقمي',
    description,
    category: category || 'منتجات رقمية',
    categoryId: mapCategoryToId(category || name),
    platform: String(
      pickValue(row, ['platform', 'console', 'device', 'system']) || category || 'رقمي'
    ),
    productType,
    duration: String(
      pickValue(row, ['duration', 'subscriptionDuration', 'subscription_duration', 'period']) ||
        'حسب الباقة'
    ),
    originalPrice,
    discountPrice,
    currency: String(pickValue(row, ['currency', 'currencyCode']) || 'JOD').toUpperCase(),
    stock,
    inStock,
    imageUrl: sanitizeImageUrl(rawImage),
    galleryImages: galleryList,
    fulfillmentOptions: parsedOptions.length > 0 ? parsedOptions : ['store_activation'],
    isFeatured: parseBool(pickValue(row, ['isFeatured', 'is_featured', 'featured'])),
    isBestSeller: parseBool(
      pickValue(row, ['isBestSeller', 'is_best_seller', 'bestSeller', 'bestseller', 'popular'])
    ),
    isNew: parseBool(pickValue(row, ['isNew', 'is_new', 'latest'])),
    isOffer:
      parseBool(pickValue(row, ['isOffer', 'is_offer', 'onSale', 'on_sale', 'exclusive'])) ||
      discountPrice !== null,
    badge: pickValue(row, ['badge', 'label'])
      ? String(pickValue(row, ['badge', 'label']))
      : undefined,
    createdAt: row.$createdAt ? String(row.$createdAt) : undefined,
    updatedAt: row.$updatedAt ? String(row.$updatedAt) : undefined,
  };
}

function normalizeOrderItems(raw: any): OrderItemSummary[] {
  if (!raw) return [];
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? (() => {
          try {
            const p = JSON.parse(raw);
            return Array.isArray(p) ? p : [];
          } catch {
            return [];
          }
        })()
      : [];

  return list.map((item: any) => ({
    productId: String(item.productId || item.id || ''),
    name: String(item.name || item.title || 'منتج'),
    quantity: Math.max(1, Math.floor(parseNum(item.quantity, 1))),
    unitPrice: parseNum(item.unitPrice ?? item.price, 0),
    fulfillmentMethod:
      normalizeFulfillmentOptions([item.fulfillmentMethod || item.method])[0] ||
      'store_activation',
    duration: item.duration ? String(item.duration) : undefined,
    accountIdentifier: item.accountIdentifier ? String(item.accountIdentifier) : undefined,
  }));
}

export function normalizeOrderRow(row: Record<string, any>): OrderRecord | null {
  const id = String(row.$id || row.id || '');
  if (!id) return null;

  let details: any = {};
  const rawDetails = row.delivery_details;
  if (typeof rawDetails === 'string' && rawDetails.trim()) {
    try { details = JSON.parse(rawDetails); }
    catch { details = { legacyDetails: rawDetails }; }
  } else if (rawDetails && typeof rawDetails === 'object') {
    details = rawDetails;
  }
  if (Array.isArray(details)) details = { items: details };

  const rawPayment = String(
    pickValue(row, ['paymentStatus', 'payment_status', 'payStatus']) || 'pending'
  ).toLowerCase();
  const paymentStatus: PaymentStatus =
    ['pending', 'paid', 'rejected', 'failed', 'refunded'].includes(rawPayment)
      ? (rawPayment as PaymentStatus)
      : 'pending';

  const rawDelivery = String(
    pickValue(row, ['deliveryStatus', 'delivery_status', 'status', 'orderStatus', 'order_status']) ||
      'pending'
  ).toLowerCase();
  const deliveryStatus: DeliveryStatus = [
    'pending', 'processing', 'ready', 'delivered', 'cancelled',
  ].includes(rawDelivery)
    ? (rawDelivery as DeliveryStatus)
    : rawDelivery === 'completed' ? 'delivered' : 'pending';

  const rawActivation = String(
    pickValue(row, ['activationStatus', 'activation_status']) || ''
  ).toLowerCase();
  const activationStatus: ActivationStatus =
    ['pending', 'in_progress', 'completed'].includes(rawActivation)
      ? (rawActivation as ActivationStatus)
      : deliveryStatus === 'delivered' ? 'completed'
      : deliveryStatus === 'processing' ? 'in_progress' : 'pending';

  const storedItems = pickValue(row, ['items', 'orderItems', 'order_items', 'products']);
  const primaryItems = storedItems ?? details.items;
  const fallbackItems = row.product_name ? [{
    productId: row.product_id || '',
    name: row.product_name,
    quantity: row.quantity || 1,
    unitPrice: row.product_price || 0,
    fulfillmentMethod: row.activation_method || 'store_activation',
  }] : [];

  return {
    id,
    orderNumber: String(
      pickValue(row, ['orderNumber', 'order_number', 'orderCode', 'order_code', 'number']) || id
    ),
    customerName: String(
      pickValue(row, ['customerName', 'customer_name', 'name', 'buyerName']) || ''
    ),
    customerPhone: String(
      pickValue(row, ['customerPhone', 'customer_phone', 'phone', 'mobile', 'whatsapp']) || ''
    ),
    items: normalizeOrderItems(primaryItems ?? fallbackItems),
    totalAmount: parseNum(
      pickValue(row, ['totalAmount', 'total_amount', 'total_price', 'total', 'amount', 'price']),
      0
    ),
    currency: String(row.currency || details.currency || 'JOD').toUpperCase(),
    paymentMethod: pickValue(row, ['paymentMethod', 'payment_method'])
      ? String(pickValue(row, ['paymentMethod', 'payment_method']))
      : undefined,
    paymentStatus,
    activationStatus,
    deliveryStatus,
    customerNote: pickValue(row, ['customerNote', 'customer_note', 'notes', 'note'])
      ? String(pickValue(row, ['customerNote', 'customer_note', 'notes', 'note']))
      : undefined,
    adminNote: pickValue(row, ['adminNote', 'admin_note', 'instructions', 'fulfillmentNote'])
      ? String(pickValue(row, ['adminNote', 'admin_note', 'instructions', 'fulfillmentNote']))
      : details.adminNote ? String(details.adminNote) : undefined,
    createdAt: String(row.$createdAt || pickValue(row, ['createdAt', 'created_at']) || new Date().toISOString()),
    updatedAt: row.$updatedAt ? String(row.$updatedAt) : undefined,
  };
}

/**
 * Coerces a candidate value to match the exact existing Appwrite column type,
 * and strictly strips any sensitive keys (passwords / activation keys).
 */
function coerceToColumnType(value: any, col: AppwriteSchemaColumn): any {
  if (value === undefined) return undefined;
  const type = col.type.toLowerCase();

  if (col.array) {
    const arr = Array.isArray(value) ? value : [value];
    if (type === 'integer') return arr.map((v) => Math.floor(parseNum(v, 0)));
    if (type === 'double' || type === 'float') return arr.map((v) => parseNum(v, 0));
    if (type === 'boolean') return arr.map(parseBool);
    return arr.map((v) => (typeof v === 'string' ? v : JSON.stringify(v)));
  }

  if (value === null) return null;

  if (type === 'integer') return Math.floor(parseNum(value, 0));
  if (type === 'double' || type === 'float') return parseNum(value, 0);
  if (type === 'boolean') return parseBool(value);
  if (type === 'string' || type === 'email' || type === 'url' || type === 'enum') {
    const str = typeof value === 'string' ? value : JSON.stringify(value);
    if (col.size && str.length > col.size) {
      return str.slice(0, col.size);
    }
    return str;
  }
  return value;
}

/**
 * Maps canonical domain fields strictly onto the EXISTING columns discovered in Appwrite.
 * Never invents or duplicates column names.
 */
function mapFieldsToExistingColumns(
  columns: AppwriteSchemaColumn[],
  candidateGroups: Array<{ aliases: string[]; value: any }>
): Record<string, any> {
  const payload: Record<string, any> = {};

  if (columns.length === 0) {
    // Fail closed: never guess Appwrite column names when schema is unavailable.
    return payload;
  }

  for (const col of columns) {
    if (col.key.startsWith('$')) continue;
    if (BANNED_SENSITIVE_KEY_PATTERN.test(col.key)) continue;

    const lowerCol = col.key.toLowerCase();
    for (const group of candidateGroups) {
      if (group.value === undefined) continue;
      const matched = group.aliases.some((alias) => alias.toLowerCase() === lowerCol);
      if (matched) {
        const coerced = coerceToColumnType(group.value, col);
        if (coerced !== undefined) {
          payload[col.key] = coerced;
        }
        break;
      }
    }
  }

  return payload;
}

export async function listProducts(): Promise<{
  products: Product[];
  connected: boolean;
  error?: string;
}> {
  const ctx = await discoverAppwriteContext();
  if (!ctx) {
    return {
      products: [],
      connected: false,
      error: 'قاعدة البيانات غير متصلة بعد. أضف APPWRITE_API_KEY و APPWRITE_DATABASE_ID في الإعدادات.',
    };
  }

  const config = getAppwriteConfig();
  const path = `${buildRowsPath(ctx, ctx.productsTableId)}?queries[]=${encodeURIComponent(
    JSON.stringify({ method: 'limit', values: [100] })
  )}`;
  const res = await appwriteFetch(path, { method: 'GET' }, Boolean(config.apiKey));
  if (!res.ok) {
    // Retry without query param in case server expects unencoded default list
    const retry = await appwriteFetch(buildRowsPath(ctx, ctx.productsTableId), { method: 'GET' }, Boolean(config.apiKey));
    if (!retry.ok) {
      return {
        products: [],
        connected: false,
        error: retry.data?.message || `فشل جلب المنتجات (HTTP ${retry.status})`,
      };
    }
    const rawRows = retry.data?.rows || retry.data?.documents || [];
    return {
      products: rawRows.map(normalizeProductRow).filter((p: Product | null): p is Product => Boolean(p)),
      connected: true,
    };
  }

  const rawRows = res.data?.rows || res.data?.documents || [];
  return {
    products: rawRows.map(normalizeProductRow).filter((p: Product | null): p is Product => Boolean(p)),
    connected: true,
  };
}

export async function createProduct(input: Partial<Product>): Promise<{ ok: boolean; product?: Product; error?: string }> {
  if (isSharedAccountViolation(`${input.name || ''} ${input.category || ''} ${input.productType || ''}`)) {
    return { ok: false, error: 'ممنوع إضافة الحسابات المشتركة (Shared Accounts) في متجر LEVEL UP STORE.' };
  }

  const ctx = await discoverAppwriteContext();
  if (!ctx) {
    return { ok: false, error: 'قاعدة البيانات Appwrite غير متصلة.' };
  }

  const data = buildProductPayload(ctx.productsColumns, input);

  // Appwrite requires sort_order when creating a product.
  const sortOrderColumn = ctx.productsColumns.find(
    (col) => col.key.toLowerCase() === 'sort_order'
  );
  if (sortOrderColumn?.required && data[sortOrderColumn.key] === undefined) {
    data[sortOrderColumn.key] = 0;
  }

  const nameColumn = ctx.productsColumns.find((col) =>
    ['name', 'title', 'productname', 'product_name'].includes(col.key.toLowerCase())
  );

  if (!nameColumn || !String(data[nameColumn.key] || '').trim()) {
    return {
      ok: false,
      error: 'تعذر حفظ المنتج: لم يتم العثور على عمود اسم المنتج المطابق في قاعدة البيانات.'
    };
  }

  if (Object.keys(data).length === 0) {
    return { ok: false, error: 'بيانات المنتج فارغة، لم يتم إرسال الطلب.' };
  }

  const res = await appwriteFetch(buildRowsPath(ctx, ctx.productsTableId), {
    method: 'POST',
    body: JSON.stringify(
      ctx.apiMode === 'tablesdb'
        ? { rowId: 'unique()', data }
        : { documentId: 'unique()', data }
    ),
  });

  if (!res.ok) {
    return { ok: false, error: res.data?.message || `فشل إنشاء المنتج (HTTP ${res.status})` };
  }
  const normalized = normalizeProductRow(res.data || {});
  if (!normalized) {
    return {
      ok: false,
      error: 'وصل رد من Appwrite لكن تعذر تأكيد إنشاء المنتج. تحقق من قاعدة البيانات.'
    };
  }
  return { ok: true, product: normalized };
}

export async function updateProduct(
  id: string,
  input: Partial<Product>
): Promise<{ ok: boolean; product?: Product; error?: string }> {
  if (isSharedAccountViolation(`${input.name || ''} ${input.category || ''} ${input.productType || ''}`)) {
    return { ok: false, error: 'ممنوع إضافة أو تحويل المنتجات إلى حسابات مشتركة.' };
  }

  const ctx = await discoverAppwriteContext();
  if (!ctx) {
    return { ok: false, error: 'قاعدة البيانات Appwrite غير متصلة.' };
  }

  const data = buildProductPayload(ctx.productsColumns, input);
  const res = await appwriteFetch(buildRowsPath(ctx, ctx.productsTableId, id), {
    method: 'PATCH',
    body: JSON.stringify({ data }),
  });

  if (!res.ok) {
    return { ok: false, error: res.data?.message || `فشل تحديث المنتج (HTTP ${res.status})` };
  }
  const normalized = normalizeProductRow(res.data || {});
  return { ok: true, product: normalized || undefined };
}

export async function deleteProduct(id: string): Promise<{ ok: boolean; error?: string }> {
  const ctx = await discoverAppwriteContext();
  if (!ctx) {
    return { ok: false, error: 'قاعدة البيانات Appwrite غير متصلة.' };
  }

  const res = await appwriteFetch(buildRowsPath(ctx, ctx.productsTableId, id), {
    method: 'DELETE',
  });
  if (!res.ok) {
    return { ok: false, error: res.data?.message || `فشل حذف المنتج (HTTP ${res.status})` };
  }
  return { ok: true };
}

export async function deleteOrder(id: string): Promise<{ ok: boolean; error?: string }> {
  const cleanId = String(id || '').trim();
  if (!cleanId) return { ok: false, error: 'رقم الطلب غير صالح.' };

  const ctx = await discoverAppwriteContext(true);
  if (!ctx) return { ok: false, error: 'قاعدة البيانات Appwrite غير متصلة.' };

  const existingOrder = await getOrderById(cleanId);
  if (!existingOrder) return { ok: false, error: 'الطلب غير موجود أو تعذر التحقق منه.' };

  // Fail closed: never delete an order if secure-delivery storage cannot be checked.
  if (
    ctx.apiMode !== 'tablesdb' ||
    !ctx.orderDeliveriesTableId ||
    !ctx.orderDeliveriesColumns.some((c) => c.key === 'order_id') ||
    !ctx.orderDeliveriesColumns.some((c) => c.key === 'delivery_payload')
  ) {
    return { ok: false, error: 'تعذر التحقق من جدول بيانات التسليم؛ لم يتم حذف الطلب.' };
  }

  const query = encodeURIComponent(JSON.stringify({
    method: 'equal',
    attribute: 'order_id',
    values: [cleanId],
  }));

  const lookup = await appwriteFetch(
    `${buildRowsPath(ctx, ctx.orderDeliveriesTableId)}?queries[]=${query}`,
    { method: 'GET' }
  );

  if (!lookup.ok || !Array.isArray(lookup.data?.rows)) {
    return { ok: false, error: 'تعذر التحقق من بيانات التسليم؛ لم يتم حذف الطلب.' };
  }

  let deliveryRows = lookup.data.rows;

  // Match the existing read-path fallback when the indexed lookup returns no rows.
  if (deliveryRows.length === 0) {
    const allRowsResult = await appwriteFetch(
      buildRowsPath(ctx, ctx.orderDeliveriesTableId),
      { method: 'GET' }
    );
    if (!allRowsResult.ok || !Array.isArray(allRowsResult.data?.rows)) {
      return { ok: false, error: 'تعذر فحص سجلات التسليم؛ لم يتم حذف الطلب.' };
    }
    deliveryRows = allRowsResult.data.rows.filter(
      (row: Record<string, any>) => String(row.order_id || '').trim() === cleanId
    );
  }

  for (const row of deliveryRows) {
    if (!row?.$id) {
      return { ok: false, error: 'يوجد سجل تسليم بمعرّف غير صالح؛ لم يتم حذف الطلب.' };
    }
  }

  for (const row of deliveryRows) {
    const deletedDelivery = await appwriteFetch(
      buildRowsPath(ctx, ctx.orderDeliveriesTableId, String(row.$id)),
      { method: 'DELETE' }
    );
    if (!deletedDelivery.ok) {
      return {
        ok: false,
        error: 'تعذر حذف أحد سجلات التسليم؛ لم يتم حذف الطلب. يرجى مراجعة السجلات قبل إعادة المحاولة.',
      };
    }
  }

  const deletedOrder = await appwriteFetch(
    buildRowsPath(ctx, ctx.ordersTableId, cleanId),
    { method: 'DELETE' }
  );

  if (!deletedOrder.ok) {
    return {
      ok: false,
      error: 'حُذفت بيانات التسليم لكن تعذر حذف الطلب نفسه. يرجى مراجعة الطلب قبل إعادة المحاولة.',
    };
  }

  return { ok: true };
}

function buildProductPayload(columns: AppwriteSchemaColumn[], input: Partial<Product>): Record<string, any> {
  const safeImage = input.imageUrl !== undefined ? sanitizeImageUrl(input.imageUrl) : undefined;
  const opts = Array.isArray(input.fulfillmentOptions) ? input.fulfillmentOptions : undefined;
  const stockNum = input.stock !== undefined ? Math.max(0, Math.floor(parseNum(input.stock, 0))) : undefined;
  const origPrice = input.originalPrice !== undefined ? Math.max(0, parseNum(input.originalPrice, 0)) : undefined;
  const discPrice =
    input.discountPrice === null
      ? null
      : input.discountPrice !== undefined
        ? Math.max(0, parseNum(input.discountPrice, 0))
        : undefined;

  return mapFieldsToExistingColumns(columns, [
    { aliases: ['name', 'title', 'productName', 'product_name'], value: input.name?.trim() },
    { aliases: ['description', 'desc', 'details', 'summary'], value: input.description?.trim() },
    { aliases: ['category', 'section', 'categoryName', 'category_name', 'group'], value: input.category?.trim() },
    { aliases: ['platform', 'console', 'device', 'system'], value: input.platform?.trim() },
    { aliases: ['productType', 'product_type', 'type', 'kind'], value: input.productType?.trim() },
    { aliases: ['duration', 'subscriptionDuration', 'subscription_duration', 'period'], value: input.duration?.trim() },
    { aliases: ['originalPrice', 'original_price', 'regularPrice', 'regular_price', 'price'], value: origPrice },
    { aliases: ['discountPrice', 'discount_price', 'salePrice', 'sale_price', 'offerPrice', 'offer_price', 'finalPrice'], value: discPrice },
    { aliases: ['currency', 'currencyCode'], value: input.currency?.trim() || 'JOD' },
    { aliases: ['stock', 'quantity', 'qty', 'inventory', 'availableQty'], value: stockNum },
    { aliases: ['inStock', 'in_stock', 'available', 'isActive', 'is_active', 'active'], value: input.inStock },
    { aliases: ['imageUrl', 'image_url', 'image', 'cover', 'coverUrl', 'cover_url', 'thumbnail'], value: safeImage },
    { aliases: ['galleryImages', 'gallery_images', 'gallery', 'images'], value: input.galleryImages?.map(sanitizeImageUrl).filter(Boolean) },
    { aliases: ['fulfillmentOptions', 'fulfillment_options', 'activationOptions', 'activation_options', 'deliveryOptions', 'delivery_options', 'methods'], value: opts },
    { aliases: ['allowCustomerAccount', 'allow_customer_account'], value: opts ? opts.includes('customer_account') : undefined },
    { aliases: ['allowStoreActivation', 'allow_store_activation'], value: opts ? opts.includes('store_activation') : undefined },
    { aliases: ['allowActivationKey', 'allow_activation_key'], value: opts ? opts.includes('activation_key') : undefined },
    { aliases: ['isFeatured', 'is_featured', 'featured'], value: input.isFeatured },
    { aliases: ['isBestSeller', 'is_best_seller', 'bestSeller', 'bestseller', 'popular'], value: input.isBestSeller },
    { aliases: ['isNew', 'is_new', 'latest'], value: input.isNew },
    { aliases: ['isOffer', 'is_offer', 'onSale', 'on_sale', 'exclusive'], value: input.isOffer },
    { aliases: ['badge', 'label'], value: input.badge?.trim() },
  ]);
}

export async function listOrders(): Promise<{ orders: OrderRecord[]; connected: boolean; error?: string }> {
  const ctx = await discoverAppwriteContext();
  if (!ctx) {
    return { orders: [], connected: false, error: 'قاعدة البيانات غير متصلة.' };
  }

  const res = await appwriteFetch(buildRowsPath(ctx, ctx.ordersTableId), { method: 'GET' });
  if (!res.ok) {
    return {
      orders: [],
      connected: false,
      error: res.data?.message || `فشل جلب الطلبات (HTTP ${res.status})`,
    };
  }
  const rawRows = res.data?.rows || res.data?.documents || [];
  const orders = rawRows
    .map(normalizeOrderRow)
    .filter((o: OrderRecord | null): o is OrderRecord => Boolean(o))
    .sort((a: OrderRecord, b: OrderRecord) => b.createdAt.localeCompare(a.createdAt));
  return { orders, connected: true };
}

export async function createOrder(input: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  items: OrderItemSummary[];
  totalAmount: number;
  currency: string;
  paymentMethod?: string;
  customerNote?: string;
}): Promise<{ ok: boolean; order?: OrderRecord; error?: string }> {
  const ctx = await discoverAppwriteContext();
  if (!ctx) {
    return { ok: false, error: 'قاعدة البيانات Appwrite غير متصلة حالياً.' };
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: 'لا يمكن حفظ طلب بدون منتجات.' };
  }

  const cleanItems = input.items.map((item) => ({
    productId: String(item.productId || ''),
    name: String(item.name || 'منتج رقمي'),
    quantity: Math.max(1, Math.floor(parseNum(item.quantity, 1))),
    unitPrice: Math.max(0, parseNum(item.unitPrice, 0)),
    fulfillmentMethod: item.fulfillmentMethod,
    duration: item.duration || '',
    accountIdentifier: (item.accountIdentifier || '').slice(0, 120),
  }));

  const primary = cleanItems[0];
  const methods = [...new Set(cleanItems.map((item) => item.fulfillmentMethod))];
  const activationMethod = methods.length === 1 ? methods[0] : 'multiple';
  const suffix = input.orderNumber.split('-').pop() || '';
  const parsedSequence = /^[0-9a-f]{1,8}$/i.test(suffix) ? parseInt(suffix, 16) : 0;
  const orderSequence = Math.max(1, parsedSequence || (Date.now() % 2147483647));

  const details = JSON.stringify({
    version: 1,
    items: cleanItems,
    adminNote: '',
    currency: input.currency || 'JOD',
  });

  const data = mapFieldsToExistingColumns(ctx.ordersColumns, [
    { aliases: ['orderNumber', 'order_number', 'orderCode', 'order_code', 'number'], value: input.orderNumber },
    { aliases: ['customerName', 'customer_name', 'name', 'buyerName'], value: input.customerName.trim() },
    { aliases: ['customerPhone', 'customer_phone', 'phone', 'mobile', 'whatsapp'], value: input.customerPhone.trim() },
    { aliases: ['product_id'], value: primary.productId },
    { aliases: ['product_name'], value: primary.name },
    { aliases: ['product_price'], value: primary.unitPrice },
    { aliases: ['quantity'], value: primary.quantity },
    { aliases: ['totalAmount', 'total_amount', 'total_price', 'total', 'amount'], value: input.totalAmount },
    { aliases: ['delivery_details'], value: details },
    { aliases: ['order_number_seq'], value: orderSequence },
    { aliases: ['activation_method'], value: activationMethod },
    { aliases: ['orderStatus', 'order_status'], value: 'pending' },
    { aliases: ['deliveryStatus', 'delivery_status', 'status'], value: 'pending' },
    { aliases: ['paymentMethod', 'payment_method'], value: input.paymentMethod || 'contact_admin' },
    { aliases: ['paymentStatus', 'payment_status', 'payStatus'], value: 'pending' },
    { aliases: ['activationStatus', 'activation_status'], value: 'pending' },
    { aliases: ['customerNote', 'customer_note', 'notes', 'note'], value: input.customerNote?.trim() || '' },
  ]);

  const required = [
    'order_number', 'customer_name', 'customer_phone', 'product_id',
    'product_name', 'product_price', 'quantity', 'total_price',
    'order_number_seq', 'activation_method', 'order_status',
    'delivery_status', 'payment_method', 'payment_status',
    'activation_status',
  ];
  const missing = required.filter((key) => data[key] === undefined);
  if (missing.length) {
    return { ok: false, error: 'حقول طلب مطلوبة غير جاهزة: ' + missing.join(', ') };
  }

  const res = await appwriteFetch(buildRowsPath(ctx, ctx.ordersTableId), {
    method: 'POST',
    body: JSON.stringify(
      ctx.apiMode === 'tablesdb'
        ? { rowId: 'unique()', data }
        : { documentId: 'unique()', data }
    ),
  });

  if (!res.ok) {
    return { ok: false, error: res.data?.message || `فشل حفظ الطلب (HTTP ${res.status})` };
  }

  return {
    ok: true,
    order: normalizeOrderRow(res.data || {}) || {
      id: String(res.data?.$id || input.orderNumber),
      orderNumber: input.orderNumber,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      items: cleanItems,
      totalAmount: input.totalAmount,
      currency: input.currency,
      paymentMethod: input.paymentMethod || 'contact_admin',
      paymentStatus: 'pending',
      activationStatus: 'pending',
      deliveryStatus: 'pending',
      customerNote: input.customerNote,
      createdAt: new Date().toISOString(),
    },
  };
}

export async function getOrderById(id: string): Promise<OrderRecord | null> {
  const ctx = await discoverAppwriteContext();
  if (!ctx) return null;
  const res = await appwriteFetch(buildRowsPath(ctx, ctx.ordersTableId, id), { method: 'GET' });
  if (!res.ok || !res.data) return null;
  return normalizeOrderRow(res.data);
}

export async function updateOrderStatus(
  id: string,
  input: {
    paymentStatus?: PaymentStatus;
    activationStatus?: ActivationStatus;
    deliveryStatus?: DeliveryStatus;
    adminNote?: string;
  }
): Promise<{ ok: boolean; order?: OrderRecord; error?: string }> {
  const ctx = await discoverAppwriteContext();
  if (!ctx) return { ok: false, error: 'قاعدة البيانات Appwrite غير متصلة.' };

  const candidates: Array<{ aliases: string[]; value: any }> = [
    { aliases: ['paymentStatus', 'payment_status', 'payStatus'], value: input.paymentStatus },
    { aliases: ['activationStatus', 'activation_status'], value: input.activationStatus },
    { aliases: ['deliveryStatus', 'delivery_status', 'status'], value: input.deliveryStatus },
    { aliases: ['orderStatus', 'order_status'], value: input.deliveryStatus },
  ];

  if (input.adminNote !== undefined) {
    if (!ctx.ordersColumns.some((column) => column.key === 'delivery_details')) {
      return { ok: false, error: 'عمود delivery_details غير متاح لحفظ ملاحظة الإدارة.' };
    }
    const current = await appwriteFetch(buildRowsPath(ctx, ctx.ordersTableId, id), {
      method: 'GET',
    });
    if (!current.ok || !current.data) {
      return { ok: false, error: 'تعذر قراءة الطلب قبل تحديث ملاحظته.' };
    }

    let details: any = {};
    const raw = current.data.delivery_details;
    if (typeof raw === 'string' && raw.trim()) {
      try { details = JSON.parse(raw); }
      catch { details = { legacyDetails: raw }; }
    } else if (raw && typeof raw === 'object') {
      details = raw;
    }
    if (Array.isArray(details)) details = { items: details };
    details.adminNote = input.adminNote.trim();

    candidates.push({ aliases: ['delivery_details'], value: JSON.stringify(details) });
  }

  const data = mapFieldsToExistingColumns(ctx.ordersColumns, candidates);
  const res = await appwriteFetch(buildRowsPath(ctx, ctx.ordersTableId, id), {
    method: 'PATCH',
    body: JSON.stringify({ data }),
  });

  if (!res.ok) {
    return { ok: false, error: res.data?.message || `فشل تحديث حالة الطلب (HTTP ${res.status})` };
  }
  return { ok: true, order: normalizeOrderRow(res.data || {}) || undefined };
}


export async function saveOrderDelivery(
  orderId: string,
  kind: 'key' | 'instructions',
  value: string
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await discoverAppwriteContext(true);
  const config = getAppwriteConfig();

  if (!ctx || !config.apiKey || ctx.apiMode !== 'tablesdb') {
    return { ok: false, error: 'خدمة التسليم الآمن غير جاهزة.' };
  }

  if (
    !ctx.orderDeliveriesTableId ||
    !ctx.orderDeliveriesColumns.some((c) => c.key === 'order_id') ||
    !ctx.orderDeliveriesColumns.some((c) => c.key === 'delivery_payload')
  ) {
    return { ok: false, error: 'مخطط جدول التسليم غير مكتمل.' };
  }

  const cleanOrderId = orderId.trim();
  const cleanValue = value.trim();

  if (!cleanOrderId || !cleanValue || cleanValue.length > 20000) {
    return { ok: false, error: 'بيانات التسليم غير صالحة.' };
  }

  let diagnosticStage = 'encryption';

  try {
    const encrypted = encryptOrderDelivery(kind, cleanValue);
    diagnosticStage = 'lookup';

    const query = encodeURIComponent(JSON.stringify({
      method: 'equal',
      attribute: 'order_id',
      values: [cleanOrderId],
    }));

    const lookup = await appwriteFetch(
      `${buildRowsPath(ctx, ctx.orderDeliveriesTableId)}?queries[]=${query}`,
      { method: 'GET' }
    );

    console.info('[Secure Delivery Diagnostics] Save lookup:', {
      ok: lookup.ok,
      status: lookup.status,
      rowsCount: Array.isArray(lookup.data?.rows) ? lookup.data.rows.length : -1,
    });

    if (!lookup.ok) {
      return { ok: false, error: 'تعذر التحقق من سجل التسليم الحالي.' };
    }

    const rows = lookup.data?.rows || [];
    if (!Array.isArray(rows) || rows.length > 1) {
      return { ok: false, error: 'تعذر ضمان وجود سجل تسليم واحد للطلب.' };
    }

    diagnosticStage = 'write';

    const data = {
      order_id: cleanOrderId,
      delivery_payload: encrypted,
    };

    const existing = rows[0];
    const result = existing?.$id
      ? await appwriteFetch(
          buildRowsPath(ctx, ctx.orderDeliveriesTableId, String(existing.$id)),
          { method: 'PATCH', body: JSON.stringify({ data }) }
        )
      : await appwriteFetch(
          buildRowsPath(ctx, ctx.orderDeliveriesTableId),
          {
            method: 'POST',
            body: JSON.stringify({ rowId: 'unique()', data }),
          }
        );

    console.info('[Secure Delivery Diagnostics] Save write:', {
      ok: result.ok,
      status: result.status,
      updatedExisting: Boolean(existing?.$id),
    });

    if (!result.ok) {
      return { ok: false, error: 'فشل حفظ بيانات التسليم المشفّرة.' };
    }

    console.info('[Secure Delivery Diagnostics] Save completed.');
    return { ok: true };
  } catch (error) {
    console.error('[Secure Delivery Diagnostics] Save exception:', {
      stage: diagnosticStage,
      errorName: error instanceof Error ? error.name : 'unknown',
    });
    return { ok: false, error: 'تعذر تجهيز بيانات التسليم الآمن.' };
  }
}

export async function getOrderDelivery(
  orderId: string
): Promise<{
  ok: boolean;
  delivery?: { kind: 'key' | 'instructions'; value: string };
  error?: string;
}> {
  const ctx = await discoverAppwriteContext(true);
  const config = getAppwriteConfig();

  if (!ctx || !config.apiKey || ctx.apiMode !== 'tablesdb') {
    return { ok: false, error: 'خدمة التسليم الآمن غير جاهزة.' };
  }

  if (
    !ctx.orderDeliveriesTableId ||
    !ctx.orderDeliveriesColumns.some((c) => c.key === 'order_id') ||
    !ctx.orderDeliveriesColumns.some((c) => c.key === 'delivery_payload')
  ) {
    return { ok: false, error: 'مخطط جدول التسليم غير مكتمل.' };
  }

  try {
    const query = encodeURIComponent(JSON.stringify({
      method: 'equal',
      attribute: 'order_id',
      values: [orderId.trim()],
    }));

    const result = await appwriteFetch(
      `${buildRowsPath(ctx, ctx.orderDeliveriesTableId)}?queries[]=${query}`,
      { method: 'GET' }
    );

    console.info('[Secure Delivery Diagnostics] Read lookup:', {
      ok: result.ok,
      status: result.status,
      rowsCount: Array.isArray(result.data?.rows) ? result.data.rows.length : -1,
    });

    if (!result.ok) {
      return { ok: false, error: 'تعذر قراءة بيانات التسليم.' };
    }

    let rows = result.data?.rows || [];

    if (Array.isArray(rows) && rows.length === 0) {
      const allRowsResult = await appwriteFetch(
        buildRowsPath(ctx, ctx.orderDeliveriesTableId),
        { method: 'GET' }
      );
      const allRows = allRowsResult.data?.rows || [];
      const matchingRows = Array.isArray(allRows)
        ? allRows.filter(
            (row: Record<string, any>) =>
              String(row.order_id || '').trim() === orderId.trim()
          )
        : [];

      console.info('[Secure Delivery Diagnostics] Read fallback:', {
        ok: allRowsResult.ok,
        status: allRowsResult.status,
        totalRows: Array.isArray(allRows) ? allRows.length : -1,
        matchingRows: matchingRows.length,
      });

      if (allRowsResult.ok) rows = matchingRows;
    }

    console.info('[Secure Delivery Diagnostics] Read rows after lookup:', {
      rowsCount: Array.isArray(rows) ? rows.length : -1,
    });

    if (!Array.isArray(rows) || rows.length !== 1) {
      return { ok: false, error: 'لا توجد بيانات تسليم صالحة لهذا الطلب.' };
    }

    const payload = rows[0]?.delivery_payload;
    console.info('[Secure Delivery Diagnostics] Payload present:', {
      present: typeof payload === 'string' && payload.length > 0,
    });

    if (typeof payload !== 'string' || !payload) {
      return { ok: false, error: 'بيانات التسليم غير صالحة.' };
    }

    const delivery = decryptOrderDelivery(payload);
    console.info('[Secure Delivery Diagnostics] Decryption succeeded:', {
      kind: delivery.kind,
    });
    return { ok: true, delivery };
  } catch (error) {
    console.error('[Secure Delivery Diagnostics] Read/decrypt exception:', error instanceof Error ? error.name : 'unknown');
    return { ok: false, error: 'تعذر فك تشفير بيانات التسليم.' };
  }
}

export async function trackOrderByNumberAndPhone(
  orderNumber: string,
  phone: string
): Promise<{ ok: boolean; order?: OrderRecord; error?: string }> {
  const list = await listOrders();
  if (!list.connected) {
    return { ok: false, error: list.error || 'تعذر الوصول إلى سجل الطلبات حالياً.' };
  }

  const targetNum = orderNumber.trim().toUpperCase();
  const targetPhone = phone.replace(/\D/g, '');
  if (!targetNum || targetPhone.length < 6) {
    return { ok: false, error: 'يرجى إدخال رقم الطلب ورقم الهاتف المستخدم عند الطلب.' };
  }

  const match = list.orders.find((o) => {
    const oPhone = o.customerPhone.replace(/\D/g, '');
    return (
      o.orderNumber.toUpperCase() === targetNum &&
      (oPhone === targetPhone)
    );
  });

  if (!match) {
    return { ok: false, error: 'لم يتم العثور على طلب مطابق لرقم الطلب ورقم الهاتف المدخل.' };
  }
  return { ok: true, order: match };
}

export async function uploadProductImage(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<{
  ok: boolean;
  url?: string;
  fileId?: string;
  bucketId?: string;
  error?: string;
}> {
  const ctx = await discoverAppwriteContext();
  if (!ctx || !ctx.storageBucketId) {
    return {
      ok: false,
      error: 'لم يتم العثور على Storage Bucket في Appwrite. يرجى ضبط APPWRITE_STORAGE_BUCKET_ID أو ربط مفتاح API الخاص بـ Appwrite على الخادم.',
    };
  }

  const form = new FormData();
  form.append('fileId', 'unique()');
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  form.append('file', blob, filename);

  const res = await appwriteFetch(
    `/storage/buckets/${encodeURIComponent(ctx.storageBucketId)}/files`,
    { method: 'POST', body: form }
  );
  if (!res.ok || !res.data?.$id) {
    return { ok: false, error: res.data?.message || 'فشل رفع الصورة إلى Appwrite Storage.' };
  }
  const fileId = String(res.data.$id);
  const bucketId = ctx.storageBucketId;
  return {
    ok: true,
    fileId,
    bucketId,
    url: `/api/media/${encodeURIComponent(bucketId)}/${encodeURIComponent(fileId)}`,
  };
}

export async function deleteStorageFile(
  bucketId: string,
  fileId: string
): Promise<{ ok: boolean }> {
  if (!/^[a-zA-Z0-9._-]+$/.test(bucketId) || !/^[a-zA-Z0-9._-]+$/.test(fileId)) {
    return { ok: false };
  }
  const config = getAppwriteConfig();
  if (!config.apiKey) return { ok: false };
  const res = await appwriteFetch(
    `/storage/buckets/${encodeURIComponent(bucketId)}/files/${encodeURIComponent(fileId)}`,
    { method: 'DELETE' }
  );
  return { ok: res.ok };
}

export async function verifyAppwriteAdminLogin(
  email: string,
  password: string
): Promise<{ ok: boolean; email?: string; error?: string }> {
  const config = getAppwriteConfig();
  const sessionRes = await appwriteFetch(
    '/account/sessions/email',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    false
  );

  if (!sessionRes.ok) {
    return { ok: false, error: 'بيانات دخول الإدارة غير صحيحة.' };
  }

  const secret = sessionRes.data?.secret;
  const userId = sessionRes.data?.userId;
  let verifiedEmail = String(email).toLowerCase();
  let labels: string[] = [];

  if (secret) {
    const userCheck = await appwriteFetch(
      '/account',
      { method: 'GET', headers: { 'X-Appwrite-Session': String(secret) } },
      false
    );
    if (userCheck.ok) {
      verifiedEmail = String(userCheck.data?.email || verifiedEmail).toLowerCase();
      labels = Array.isArray(userCheck.data?.labels) ? userCheck.data.labels : [];
    }
  } else if (userId && config.apiKey) {
    const adminCheck = await appwriteFetch(`/users/${encodeURIComponent(String(userId))}`, {
      method: 'GET',
    });
    if (adminCheck.ok) {
      verifiedEmail = String(adminCheck.data?.email || verifiedEmail).toLowerCase();
      labels = Array.isArray(adminCheck.data?.labels) ? adminCheck.data.labels : [];
    }
  }

  const configuredAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

  // Only permit the configured ADMIN_EMAIL or users explicitly labeled "admin" in Appwrite.
  const isAllowed = configuredAdminEmail
    ? verifiedEmail === configuredAdminEmail
    : labels.map((l) => l.toLowerCase()).includes('admin');

  if (!isAllowed) {
    return {
      ok: false,
      error: 'هذا الحساب ليس حساب الإدارة المعتمد (ADMIN).',
    };
  }

  return { ok: true, email: verifiedEmail };
}

export async function proxyStorageFile(bucketId: string, fileId: string): Promise<Response> {
  const config = getAppwriteConfig();
  const url = `${config.endpoint}/storage/buckets/${encodeURIComponent(
    bucketId
  )}/files/${encodeURIComponent(fileId)}/view`;
  return fetch(url, {
    headers: buildHeaders(config, Boolean(config.apiKey), false),
  });
}
