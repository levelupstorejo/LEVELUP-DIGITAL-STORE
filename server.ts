import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  clearAppwriteCache,
  createOrder,
  createProduct,
  deleteProduct,
  deleteOrder,
  deleteStorageFile,
  getConnectionStatus,
  getOrderById,
  getOrderDelivery,
  saveOrderDelivery,
  listOrders,
  listProducts,
  proxyStorageFile,
  trackOrderByNumberAndPhone,
  updateOrderStatus,
  updateProduct,
  uploadProductImage,
  verifyAppwriteAdminLogin,
} from './server/appwrite.ts';
import type {
  ActivationStatus,
  DeliveryStatus,
  FulfillmentMethodId,
  PaymentMethodId,
  PaymentStatus,
  StoreCategoryId,
} from './src/types.ts';
import {
  FULFILLMENT_LABELS,
  STORE_CATEGORIES,
  formatMoney,
  sanitizeImageUrl,
} from './src/types.ts';

const orderTrackRateLimit: express.RequestHandler = async (req, res, next) => {
  const redisUrl = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const redisToken = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();

  if (!redisUrl || !redisToken) {
    res.status(503).json({ error: 'خدمة التحقق غير متاحة مؤقتاً. يرجى المحاولة لاحقاً.' });
    return;
  }

  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const ipHash = crypto.createHash('sha256').update(ip).digest('hex');
  const redisKey = `levelup:order-track:${ipHash}`;

  const script = `
    local count = redis.call('INCR', KEYS[1])
    if count == 1 then
      redis.call('EXPIRE', KEYS[1], ARGV[1])
    end
    local ttl = redis.call('TTL', KEYS[1])
    return {count, ttl}
  `;

  try {
    const response = await fetch(redisUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['EVAL', script, 1, redisKey, 900]),
    });

    if (!response.ok) {
      throw new Error('Redis request failed');
    }

    const data = await response.json();
    const result = data?.result;

    if (
      !Array.isArray(result) ||
      !Number.isFinite(Number(result[0])) ||
      !Number.isFinite(Number(result[1]))
    ) {
      throw new Error('Invalid Redis response');
    }

    const count = Number(result[0]);
    const ttl = Math.max(1, Number(result[1]));

    if (count > 5) {
      res.setHeader('Retry-After', String(ttl));
      res.status(429).json({
        error: 'تم تجاوز عدد محاولات التحقق. يرجى المحاولة لاحقاً.',
      });
      return;
    }

    next();
  } catch {
    res.status(503).json({
      error: 'خدمة التحقق غير متاحة مؤقتاً. يرجى المحاولة لاحقاً.',
    });
  }
};

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Allow the GitHub Pages storefront to call this Render API.
const ALLOWED_FRONTEND_ORIGIN = 'https://levelupstorejo.github.io';

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin === ALLOWED_FRONTEND_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_FRONTEND_ORIGIN);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  if (req.method === 'OPTIONS') {
    res.sendStatus(origin === ALLOWED_FRONTEND_ORIGIN ? 204 : 403);
    return;
  }

  next();
});

app.use(express.json({ limit: '1mb' }));

// Session signing secret: reads env var or generates ephemeral CSPRNG key in memory.
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

// Optional first-run in-memory admin hash ONLY when ADMIN_PASSWORD env is unset.
// Never stored in Appwrite database or local files.
let claimedAdminHash: string | null = null;
let claimedAdminSalt: string | null = null;

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')): {
  hash: string;
  salt: string;
} {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signAdminToken(payload: {
  email: string;
  authMode: 'appwrite' | 'env_password' | 'claimed_session';
}): string {
  const body = Buffer.from(
    JSON.stringify({
      email: payload.email,
      authMode: payload.authMode,
      exp: Date.now() + SESSION_TTL_MS,
      jti: crypto.randomBytes(12).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyAdminToken(token: string | undefined): {
  email: string;
  authMode: 'appwrite' | 'env_password' | 'claimed_session';
} | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (!timingSafeMatch(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return {
      email: String(parsed.email || 'admin'),
      authMode: parsed.authMode || 'env_password',
    };
  } catch {
    return null;
  }
}

function getBearerToken(req: express.Request): string | undefined {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return undefined;
  return auth.slice(7).trim();
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const session = verifyAdminToken(getBearerToken(req));
  if (!session) {
    res.status(401).json({ error: 'غير مصرح لك بالوصول إلى لوحة الإدارة. يرجى تسجيل الدخول.' });
    return;
  }
  (req as any).adminSession = session;
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('صيغة الصورة غير مدعومة. المسموح: JPG, PNG, WEBP.'));
    }
  },
});

const ALLOWED_CATEGORY_IDS = new Set<string>(STORE_CATEGORIES.map((c) => c.id));
const CATEGORY_IMAGES_FILE = path.resolve(process.cwd(), 'data', 'category-images.json');

function isValidImageBuffer(buffer: Buffer, mimeType: string): boolean {
  if (!buffer || buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function parseMediaProxyUrl(url: string): { bucketId: string; fileId: string } | null {
  const match = url.match(/^\/api\/media\/([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)$/);
  if (!match) return null;
  return {
    bucketId: decodeURIComponent(match[1]),
    fileId: decodeURIComponent(match[2]),
  };
}

function readCategoryImagesMap(): Partial<Record<StoreCategoryId, string>> {
  try {
    if (!fs.existsSync(CATEGORY_IMAGES_FILE)) return {};
    const raw = fs.readFileSync(CATEGORY_IMAGES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Partial<Record<StoreCategoryId, string>> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!ALLOWED_CATEGORY_IDS.has(key)) continue;
      const safeUrl = sanitizeImageUrl(value);
      if (safeUrl) {
        clean[key as StoreCategoryId] = safeUrl;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function writeCategoryImagesMap(map: Partial<Record<StoreCategoryId, string>>): boolean {
  try {
    const dir = path.dirname(CATEGORY_IMAGES_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpFile = `${CATEGORY_IMAGES_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(map, null, 2), 'utf8');
    fs.renameSync(tmpFile, CATEGORY_IMAGES_FILE);
    return true;
  } catch {
    return false;
  }
}

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `LU-${y}${m}${d}-${rand}`;
}

// ---------- Public Storefront API ----------

app.get('/api/status', async (_req, res) => {
  const status = await getConnectionStatus();
  // Return safe public connectivity info only (detailed schema stays admin-only).
  res.json({
    connected: status.connected,
    configured: status.configured,
    databaseName: status.databaseName,
    productsCountHint: status.productsTableReady ? 'ready' : 'pending',
    missingConfigHints: status.missingConfigHints,
    errorMessage: status.errorMessage,
  });
});

app.get('/api/products', async (_req, res) => {
  const result = await listProducts();
  res.json(result);
});

app.get('/api/category-images', async (_req, res) => {
  const status = await getConnectionStatus();
  res.json({
    images: readCategoryImagesMap(),
    storageReady: status.storageReady,
  });
});

// Short-lived in-memory idempotency guard to prevent duplicate orders on rapid double-clicks.
const ORDER_IDEMPOTENCY_TTL_MS = 5 * 60 * 1000;
const orderIdempotencyCache = new Map<
  string,
  { status: 'in_flight' | 'done'; expiresAt: number; order?: unknown }
>();

function pruneOrderIdempotencyCache(): void {
  const now = Date.now();
  for (const [key, entry] of orderIdempotencyCache.entries()) {
    if (entry.expiresAt <= now) {
      orderIdempotencyCache.delete(key);
    }
  }
}

app.post('/api/orders', async (req, res) => {
  pruneOrderIdempotencyCache();
  const {
    customerName,
    customerPhone,
    items,
    customerNote,
    paymentMethod,
    idempotencyKey,
  } = req.body || {};

  const safeIdempotencyKey =
    typeof idempotencyKey === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(idempotencyKey.trim())
      ? idempotencyKey.trim()
      : '';

  if (safeIdempotencyKey) {
    const existingEntry = orderIdempotencyCache.get(safeIdempotencyKey);
    if (existingEntry) {
      if (existingEntry.status === 'done' && existingEntry.order) {
        res.status(200).json({ order: existingEntry.order, duplicatePrevented: true });
        return;
      }
      res.status(409).json({
        error: 'جاري تسجيل طلبك بالفعل، يرجى الانتظار لحظات وعدم الضغط مرة أخرى.',
      });
      return;
    }
  }

  const allowedPaymentMethods: PaymentMethodId[] = [
    'cliq',
    'bank_transfer',
    'payment_link',
    'contact_admin',
  ];
  const safePaymentMethod: PaymentMethodId = allowedPaymentMethods.includes(paymentMethod)
    ? paymentMethod
    : 'contact_admin';

  if (typeof customerName !== 'string' || customerName.trim().length < 2) {
    res.status(400).json({ error: 'يرجى إدخال الاسم الكامل بشكل صحيح.' });
    return;
  }
  const cleanPhone = typeof customerPhone === 'string' ? customerPhone.replace(/[^\d+\s-]/g, '').trim() : '';
  if (cleanPhone.replace(/\D/g, '').length < 7) {
    res.status(400).json({ error: 'يرجى إدخال رقم هاتف صحيح للتواصل ومتابعة الطلب.' });
    return;
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 25) {
    res.status(400).json({ error: 'سلة المشتريات فارغة أو غير صالحة.' });
    return;
  }

  // Re-verify prices and fulfillment availability against authoritative server catalog.
  const catalog = await listProducts();
  if (!catalog.connected) {
    res.status(503).json({
      error: 'قاعدة البيانات غير متصلة حالياً. يرجى المحاولة بعد ربط Appwrite في إعدادات الخادم.',
    });
    return;
  }

  const verifiedItems = [];
  let totalAmount = 0;
  let currency = 'USD';

  for (const rawItem of items) {
    const product = catalog.products.find((p) => p.id === String(rawItem?.productId || ''));
    if (!product) {
      res.status(400).json({ error: 'أحد المنتجات في السلة لم يعد متوفراً.' });
      return;
    }
    if (!product.inStock || product.stock <= 0) {
      res.status(400).json({ error: `المنتج "${product.name}" غير متوفر حالياً في المخزون.` });
      return;
    }
    const qty = Math.min(product.stock, Math.max(1, Math.floor(Number(rawItem?.quantity) || 1)));
    const method = String(rawItem?.fulfillmentMethod || '') as FulfillmentMethodId;
    if (!product.fulfillmentOptions.includes(method)) {
      res.status(400).json({ error: `خيار التفعيل المحدد غير متاح للمنتج "${product.name}".` });
      return;
    }

    const unitPrice = product.discountPrice !== null ? product.discountPrice : product.originalPrice;
    totalAmount += unitPrice * qty;
    currency = product.currency || currency;

    // Never accept password-like text inside accountIdentifier.
    const accountIdRaw = typeof rawItem?.accountIdentifier === 'string' ? rawItem.accountIdentifier.trim() : '';
    verifiedItems.push({
      productId: product.id,
      name: product.name,
      quantity: qty,
      unitPrice,
      fulfillmentMethod: method,
      duration: product.duration,
      accountIdentifier: method === 'customer_account' ? accountIdRaw.slice(0, 120) : '',
    });
  }

  if (safeIdempotencyKey) {
    orderIdempotencyCache.set(safeIdempotencyKey, {
      status: 'in_flight',
      expiresAt: Date.now() + ORDER_IDEMPOTENCY_TTL_MS,
    });
  }

  const orderNumber = generateOrderNumber();
  const created = await createOrder({
    orderNumber,
    customerName: customerName.trim().slice(0, 100),
    customerPhone: cleanPhone.slice(0, 28),
    items: verifiedItems,
    totalAmount: Number(totalAmount.toFixed(2)),
    currency,
    paymentMethod: safePaymentMethod,
    customerNote: typeof customerNote === 'string' ? customerNote.trim().slice(0, 400) : '',
  });

  if (!created.ok) {
    if (safeIdempotencyKey) {
      orderIdempotencyCache.delete(safeIdempotencyKey);
    }
    res.status(502).json({ error: created.error || 'تعذر تسجيل الطلب.' });
    return;
  }

  if (safeIdempotencyKey) {
    orderIdempotencyCache.set(safeIdempotencyKey, {
      status: 'done',
      expiresAt: Date.now() + ORDER_IDEMPOTENCY_TTL_MS,
      order: created.order,
    });
  }

  res.status(201).json({ order: created.order });
});

app.post('/api/orders/track', orderTrackRateLimit, async (req, res) => {
  const { orderNumber, phone } = req.body || {};
  if (typeof orderNumber !== 'string' || typeof phone !== 'string') {
    res.status(400).json({ error: 'يرجى إدخال رقم الطلب ورقم الهاتف.' });
    return;
  }
  const result = await trackOrderByNumberAndPhone(orderNumber, phone);
  if (!result.ok) {
    res.status(404).json({ error: result.error });
    return;
  }
  const order = result.order!;
  let delivery = null;

  if (
    order.paymentStatus === 'paid' &&
    order.deliveryStatus === 'delivered'
  ) {
    const storedDelivery = await getOrderDelivery(order.id);
    if (!storedDelivery.ok) {
      console.error('[Secure Delivery] Read failed:', storedDelivery.error);
    } else if (!storedDelivery.delivery) {
      console.error('[Secure Delivery] No delivery returned.');
    } else {
      console.info('[Secure Delivery] Delivery read successfully.');
      delivery = storedDelivery.delivery;
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  res.json({ order, delivery });
});

// Safe image proxy for Appwrite Storage files (keeps API key on server).
app.get('/api/media/:bucketId/:fileId', async (req, res) => {
  const { bucketId, fileId } = req.params;
  if (!/^[a-zA-Z0-9._-]+$/.test(bucketId) || !/^[a-zA-Z0-9._-]+$/.test(fileId)) {
    res.status(400).send('Invalid media identifier');
    return;
  }
  try {
    const upstream = await proxyStorageFile(bucketId, fileId);
    if (!upstream.ok) {
      res.status(upstream.status).send('Image unavailable');
      return;
    }
    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      res.status(403).send('Forbidden media type');
      return;
    }
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    const arrayBuffer = await upstream.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));
  } catch {
    res.status(502).send('Media proxy error');
  }
});

// ---------- Admin Auth API ----------

app.get('/api/admin/session', (req, res) => {
  const session = verifyAdminToken(getBearerToken(req));
  const envPasswordConfigured = Boolean((process.env.ADMIN_PASSWORD || '').trim());
  res.json({
    authenticated: Boolean(session),
    email: session?.email,
    authMode: session?.authMode,
    envPasswordConfigured,
    firstRunClaimAvailable: !envPasswordConfigured && !claimedAdminHash,
  });
});

app.post('/api/admin/claim', (req, res) => {
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPassword) {
    res.status(403).json({ error: 'كلمة مرور الإدارة محددة بالفعل في متغيرات الخادم.' });
    return;
  }
  if (claimedAdminHash) {
    res.status(409).json({ error: 'تم تعيين كلمة مرور الإدارة مسبقاً لهذه الجلسة.' });
    return;
  }
  const { password, email } = req.body || {};
  if (typeof password !== 'string' || password.length < 8) {
    res.status(400).json({ error: 'اختر كلمة مرور إدارة قوية لا تقل عن 8 أحرف.' });
    return;
  }
  const hashed = hashPassword(password);
  claimedAdminHash = hashed.hash;
  claimedAdminSalt = hashed.salt;

  const adminEmail =
    typeof email === 'string' && email.includes('@')
      ? email.trim().toLowerCase()
      : process.env.ADMIN_EMAIL || 'admin@levelup.store';
  const token = signAdminToken({ email: adminEmail, authMode: 'claimed_session' });
  res.status(201).json({ token, email: adminEmail, authMode: 'claimed_session' });
});

app.post('/api/admin/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'يرجى إدخال كلمة المرور.' });
    return;
  }

  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

  // 1) Server ADMIN_PASSWORD check (always overrides claimed fallback).
  if (envPassword) {
    const matchesEmail = !envEmail || !email || String(email).trim().toLowerCase() === envEmail;
    if (matchesEmail && timingSafeMatch(password, envPassword)) {
      const token = signAdminToken({
        email: envEmail || 'admin@levelup.store',
        authMode: 'env_password',
      });
      res.json({ token, email: envEmail || 'admin@levelup.store', authMode: 'env_password' });
      return;
    }
  } else if (claimedAdminHash && claimedAdminSalt) {
    const check = hashPassword(password, claimedAdminSalt);
    if (timingSafeMatch(check.hash, claimedAdminHash)) {
      const token = signAdminToken({
        email: envEmail || 'admin@levelup.store',
        authMode: 'claimed_session',
      });
      res.json({ token, email: envEmail || 'admin@levelup.store', authMode: 'claimed_session' });
      return;
    }
  }

  // 2) Appwrite Account email login (verifies directly against Appwrite; zero passwords stored in DB).
  if (typeof email === 'string' && email.includes('@')) {
    const verified = await verifyAppwriteAdminLogin(email.trim(), password);
    if (verified.ok && verified.email) {
      const token = signAdminToken({ email: verified.email, authMode: 'appwrite' });
      res.json({ token, email: verified.email, authMode: 'appwrite' });
      return;
    }
  }

  res.status(401).json({ error: 'بيانات دخول الإدارة غير صحيحة.' });
});

// ---------- Protected Admin Routes ----------

app.get('/api/admin/status', requireAdmin, async (_req, res) => {
  clearAppwriteCache();
  const status = await getConnectionStatus();
  res.json(status);
});

app.get('/api/admin/products', requireAdmin, async (_req, res) => {
  const result = await listProducts();
  res.json(result);
});

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const result = await createProduct(req.body || {});
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(201).json({ product: result.product });
});

app.patch('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const result = await updateProduct(req.params.id, req.body || {});
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ product: result.product });
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const result = await deleteProduct(req.params.id);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  upload.single('image')(req, res, async (err: any) => {
    if (err) {
      res.status(400).json({ error: err?.message || 'فشل معالجة الصورة المرفوعة.' });
      return;
    }
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'لم يتم اختيار ملف صورة.' });
      return;
    }
    const uploaded = await uploadProductImage(file.buffer, file.originalname, file.mimetype);
    if (!uploaded.ok) {
      res.status(400).json({ error: uploaded.error });
      return;
    }
    res.status(201).json({ url: uploaded.url });
  });
});

app.post('/api/admin/category-images/:categoryId', requireAdmin, (req, res) => {
  const categoryId = String(req.params.categoryId || '').trim();
  if (!ALLOWED_CATEGORY_IDS.has(categoryId)) {
    res.status(400).json({ error: 'معرّف القسم غير صالح.' });
    return;
  }

  upload.single('image')(req, res, async (err: any) => {
    if (err) {
      res.status(400).json({ error: err?.message || 'فشل معالجة الصورة المرفوعة.' });
      return;
    }
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'يرجى اختيار صورة أولاً.' });
      return;
    }
    if (!isValidImageBuffer(file.buffer, file.mimetype)) {
      res.status(400).json({
        error: 'ملف الصورة غير صالح أو تالف. يرجى رفع صورة JPG أو PNG أو WEBP حقيقية.',
      });
      return;
    }

    const currentMap = readCategoryImagesMap();
    const oldUrl = currentMap[categoryId as StoreCategoryId];

    // Upload to Appwrite Storage first; never delete old image before upload + save succeed.
    const uploaded = await uploadProductImage(file.buffer, file.originalname, file.mimetype);
    if (!uploaded.ok || !uploaded.url) {
      res.status(503).json({
        error:
          uploaded.error ||
          'تعذر رفع الصورة إلى Appwrite Storage. يرجى التأكد من ربط مفتاح API و Storage Bucket.',
      });
      return;
    }

    const nextMap: Partial<Record<StoreCategoryId, string>> = {
      ...currentMap,
      [categoryId as StoreCategoryId]: uploaded.url,
    };

    const saved = writeCategoryImagesMap(nextMap);
    if (!saved) {
      // Best-effort cleanup of newly uploaded orphaned file if mapping save failed.
      if (uploaded.bucketId && uploaded.fileId) {
        await deleteStorageFile(uploaded.bucketId, uploaded.fileId);
      }
      res.status(500).json({
        error: 'تعذر حفظ رابط الصورة الجديدة. لم يتم حذف الصورة القديمة.',
      });
      return;
    }

    // Only delete old Appwrite Storage file if no other category references it.
    if (oldUrl && oldUrl !== uploaded.url) {
      const stillReferenced = Object.entries(nextMap).some(
        ([k, v]) => k !== categoryId && v === oldUrl
      );
      if (!stillReferenced) {
        const parsedOld = parseMediaProxyUrl(oldUrl);
        if (
          parsedOld &&
          !(parsedOld.bucketId === uploaded.bucketId && parsedOld.fileId === uploaded.fileId)
        ) {
          await deleteStorageFile(parsedOld.bucketId, parsedOld.fileId);
        }
      }
    }

    res.status(200).json({
      ok: true,
      categoryId,
      imageUrl: uploaded.url,
      images: nextMap,
    });
  });
});

app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
  const result = await listOrders();
  res.json(result);
});

app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const { paymentStatus, activationStatus, deliveryStatus, adminNote } = req.body || {};
  const allowedPay: PaymentStatus[] = ['pending', 'paid', 'rejected', 'failed', 'refunded'];
  const allowedAct: ActivationStatus[] = ['pending', 'in_progress', 'completed'];
  const allowedDel: DeliveryStatus[] = ['pending', 'processing', 'ready', 'delivered', 'cancelled'];

  if (paymentStatus && !allowedPay.includes(paymentStatus)) {
    res.status(400).json({ error: 'حالة الدفع غير صالحة.' });
    return;
  }
  if (activationStatus && !allowedAct.includes(activationStatus)) {
    res.status(400).json({ error: 'حالة التفعيل غير صالحة.' });
    return;
  }
  if (deliveryStatus && !allowedDel.includes(deliveryStatus)) {
    res.status(400).json({ error: 'حالة التسليم غير صالحة.' });
    return;
  }

  const existingOrder = await getOrderById(req.params.id);
  const nextPaymentStatus: PaymentStatus =
    paymentStatus || existingOrder?.paymentStatus || 'pending';
  const triesToPrepareOrDeliver =
    (activationStatus && activationStatus !== 'pending') ||
    deliveryStatus === 'processing' ||
    deliveryStatus === 'ready' ||
    deliveryStatus === 'delivered';

  if (triesToPrepareOrDeliver && nextPaymentStatus === 'rejected') {
    res.status(409).json({
      error: 'لا يمكن تجهيز أو تفعيل أو تسليم طلب تم رفض دفعه.',
    });
    return;
  }
  if (
    triesToPrepareOrDeliver &&
    existingOrder?.paymentMethod === 'cliq' &&
    nextPaymentStatus !== 'paid'
  ) {
    res.status(409).json({
      error: 'يجب تأكيد استلام الدفع عبر CliQ أولاً قبل تجهيز أو تسليم الطلب.',
    });
    return;
  }

  const updated = await updateOrderStatus(req.params.id, {
    paymentStatus,
    activationStatus:
      paymentStatus === 'rejected' ? 'pending' : activationStatus,
    deliveryStatus:
      paymentStatus === 'rejected' &&
      existingOrder &&
      (existingOrder.deliveryStatus === 'processing' ||
        existingOrder.deliveryStatus === 'ready')
        ? 'pending'
        : deliveryStatus,
    adminNote: typeof adminNote === 'string' ? adminNote : undefined,
  });
  if (!updated.ok) {
    res.status(400).json({ error: updated.error });
    return;
  }
  res.json({ order: updated.order });
});

app.delete('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const result = await deleteOrder(req.params.id);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

/**
 * Secure order delivery: encrypted at rest and released only after payment
 * confirmation and delivered status.
 */
app.post('/api/admin/orders/:id/handoff', requireAdmin, async (req, res) => {
  const { deliveryType, payloadValue, instructions, markDelivered } = req.body || {};

  if (deliveryType !== 'key' && deliveryType !== 'instructions') {
    res.status(400).json({ error: 'نوع التسليم غير صالح.' });
    return;
  }

  if (typeof payloadValue !== 'string' || !payloadValue.trim()) {
    res.status(400).json({ error: 'يرجى إدخال مفتاح التفعيل أو تفاصيل الاشتراك.' });
    return;
  }

  if (instructions !== undefined && typeof instructions !== 'string') {
    res.status(400).json({ error: 'صيغة التعليمات الإضافية غير صالحة.' });
    return;
  }

  const existingOrder = await getOrderById(req.params.id);
  if (!existingOrder) {
    res.status(404).json({ error: 'الطلب غير موجود.' });
    return;
  }

  if (existingOrder.paymentStatus !== 'paid') {
    res.status(409).json({ error: 'لا يمكن تسليم الطلب قبل تأكيد استلام كامل المبلغ.' });
    return;
  }

  const cleanPayload = payloadValue.trim();
  const cleanInstructions = typeof instructions === 'string' ? instructions.trim() : '';
  const secureValue = cleanInstructions
    ? `${cleanPayload}\n\nتعليمات إضافية:\n${cleanInstructions}`
    : cleanPayload;

  const saved = await saveOrderDelivery(
    existingOrder.id,
    deliveryType,
    secureValue
  );

  if (!saved.ok) {
    res.status(503).json({ error: saved.error || 'تعذر حفظ بيانات التسليم بأمان.' });
    return;
  }

  const safeStatusNote = deliveryType === 'key'
    ? 'تم حفظ مفتاح التفعيل مشفّراً، ويظهر للعميل بعد تأكيد التسليم.'
    : 'تم حفظ تعليمات الاشتراك مشفّرة، وتظهر للعميل بعد تأكيد التسليم.';

  if (markDelivered === true) {
    const updated = await updateOrderStatus(req.params.id, {
      deliveryStatus: 'delivered',
      adminNote: safeStatusNote,
    });

    if (!updated.ok) {
      res.status(503).json({
        error: 'تم حفظ بيانات التسليم مشفّرة، لكن تعذر تحديث حالة الطلب. أعد المحاولة من لوحة الإدارة.',
        deliverySaved: true,
        delivered: false,
      });
      return;
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    handoffMessage: markDelivered === true
      ? 'تم حفظ بيانات التسليم مشفّرة وتحديث الطلب كمُسلّم. سيجد العميل بياناته في صفحة طلباتي بعد التحقق.'
      : 'تم حفظ بيانات التسليم مشفّرة. لن تظهر للعميل حتى يتم تحديث حالة الطلب إلى مُسلّم.',
    whatsappUrl: null,
    safeStatusNote,
    persistedSecrets: true,
    deliverySaved: true,
    delivered: markDelivered === true,
  });
});

// ---------- Frontend Serving ----------

const distDir = path.resolve(process.cwd(), 'dist');

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`LEVEL UP STORE server running on http://localhost:${port}`);
  });
}

// Keep unused reference lint-clean
void FULFILLMENT_LABELS;

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
