import { useState, useEffect } from 'react';
import { CartItem, Order, Product, Category, StockLogItem } from '../types';
import { PRODUCTS as INITIAL_PRODUCTS } from '../data/products';
import { firebaseCloudDb, firebaseDb, collection, onSnapshot, uploadOrderArtwork } from '../config/firebase';
import { enqueueOutboxJob, flushOutboxQueue, writeAuditLog, getStoredOutboxJobs } from '../services/outboxService';
import { sendOrderConfirmationEmail, sendOrderShippedEmail, sendOrderDeliveredEmail } from '../services/emailService';

const STORAGE_KEY = 'a1print_store_data_v20';
const DELETED_IDS_KEY = 'a1print_deleted_product_ids_v20';
const CATEGORIES_KEY = 'a1print_categories_v25';

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'cat-baby-birth-frame',
    name: 'Baby Birth Frame',
    slug: 'baby-birth-frame',
    description: 'Personalized newborn baby birth details & milestone photo frames',
    icon: '👶',
    imageUrl: 'https://lovecraftbyse.com/wp-content/uploads/2026/08/Frame-3-8.png',
    createdAt: '2026-09-06T00:00:00.000Z',
  },
  {
    id: 'cat-birthday-gift',
    name: 'Birthday Gift',
    slug: 'birthday-gift',
    description: 'Special customized birthday photo frames & collage gifts',
    icon: '🎂',
    imageUrl: 'https://lovecraftbyse.com/wp-content/uploads/2026/08/Frame-30-8-1.png',
    createdAt: '2026-09-06T00:00:00.000Z',
  },
  {
    id: 'cat-first-year-photo-frames',
    name: 'First Year Photo Frames',
    slug: 'first-year-photo-frames',
    description: 'Cherish every 12-month baby journey with first year memory frames',
    icon: '👶',
    imageUrl: 'https://lovecraftbyse.com/wp-content/uploads/2026/06/Frame-2-7.png',
    createdAt: '2026-09-06T00:00:00.000Z',
  },
  {
    id: 'cat-family-frame',
    name: 'Family Frame',
    slug: 'family-frame',
    description: 'Beautiful family wall collage & cherished togetherness frames',
    icon: '🎁',
    imageUrl: 'https://lovecraftbyse.com/wp-content/uploads/2026/08/Frame-356-2.png',
    createdAt: '2026-09-06T00:00:00.000Z',
  },
  {
    id: 'cat-marriage-anniversary-gift',
    name: 'Marriage Anniversary Gift',
    slug: 'marriage-anniversary-gift',
    description: 'Heartfelt customized wedding anniversary & couple memory frames',
    icon: '💕',
    imageUrl: 'https://lovecraftbyse.com/wp-content/uploads/2026/08/Frame-74-1.png',
    createdAt: '2026-09-06T00:00:00.000Z',
  },
  {
    id: 'cat-photo-collage-frames',
    name: 'Photo Collage Frames',
    slug: 'photo-collage-frames',
    description: 'Multi-photo mosaic grids & creative memory collages',
    icon: '🖼️',
    imageUrl: 'https://lovecraftbyse.com/wp-content/uploads/2026/06/Frame-17-2.png',
    createdAt: '2026-09-06T00:00:00.000Z',
  },
  {
    id: 'cat-twin-baby-frames',
    name: 'Twin Baby Frames',
    slug: 'twin-baby-frames',
    description: 'Special twin baby birth announcements & milestone photo frames',
    icon: '👶',
    imageUrl: 'https://lovecraftbyse.com/wp-content/uploads/2026/06/Frame-165.png',
    createdAt: '2026-09-06T00:00:00.000Z',
  },
  {
    id: 'cat-gifts-for-brother-sister',
    name: 'Gifts For Brother & Sister',
    slug: 'gifts-for-brother-sister',
    description: 'Memorable sibling bonds, Raksha Bandhan & special brother-sister frames',
    icon: '❤️',
    imageUrl: 'https://lovecraftbyse.com/wp-content/uploads/2026/07/Frame-385-1.png',
    createdAt: '2026-09-06T00:00:00.000Z',
  },
];

export function normalizeProductCategory(p: Product, cats: Category[] = DEFAULT_CATEGORIES): Product {
  if (!p) return p;

  const catRaw = (p.category || '').trim().toLowerCase();
  const labelRaw = (p.categoryLabel || '').trim();

  // 1. Direct match by category slug
  const matchedBySlug = cats.find((c) => c.slug.toLowerCase() === catRaw);
  if (matchedBySlug) {
    return {
      ...p,
      category: matchedBySlug.slug,
      categoryLabel: (labelRaw && labelRaw !== 'Photo Collages') ? labelRaw : matchedBySlug.name,
    };
  }

  // 2. Direct match by category ID (e.g. 'cat-baby-birth-frame')
  const matchedById = cats.find((c) => c.id.toLowerCase() === catRaw);
  if (matchedById) {
    return {
      ...p,
      category: matchedById.slug,
      categoryLabel: (labelRaw && labelRaw !== 'Photo Collages') ? labelRaw : matchedById.name,
    };
  }

  // 3. Match by categoryLabel against category names
  const matchedByName = cats.find((c) => c.name.toLowerCase() === labelRaw.toLowerCase());
  if (matchedByName) {
    return {
      ...p,
      category: matchedByName.slug,
      categoryLabel: matchedByName.name,
    };
  }

  // 4. Legacy short code aliases mapping:
  let targetSlug = '';
  if (catRaw === 'birthday' || catRaw.includes('birthday')) {
    targetSlug = 'birthday-gift';
  } else if (catRaw === 'baby' || catRaw === 'baby-birth' || catRaw.includes('baby-birth')) {
    targetSlug = 'baby-birth-frame';
  } else if (catRaw === 'first-year' || catRaw.includes('first-year') || catRaw.includes('1st-year')) {
    targetSlug = 'first-year-photo-frames';
  } else if (catRaw === 'family' || catRaw.includes('family')) {
    targetSlug = 'family-frame';
  } else if (catRaw === 'couple' || catRaw.includes('anniversary') || catRaw.includes('marriage')) {
    targetSlug = 'marriage-anniversary-gift';
  } else if (catRaw === 'twin' || catRaw.includes('twin')) {
    targetSlug = 'twin-baby-frames';
  } else if (catRaw === 'brother' || catRaw.includes('brother') || catRaw.includes('sister')) {
    targetSlug = 'gifts-for-brother-sister';
  } else if (catRaw === 'collage' || catRaw === 'acrylic' || catRaw.includes('collage')) {
    targetSlug = 'photo-collage-frames';
  }

  if (targetSlug) {
    const found = cats.find((c) => c.slug === targetSlug);
    if (found) {
      return {
        ...p,
        category: found.slug,
        categoryLabel: found.name,
      };
    }
  }

  // 5. Keyword search in product title for accurate categorisation of existing frames
  const titleLower = (p.title || '').toLowerCase();
  if (titleLower.includes('twin')) {
    const found = cats.find((c) => c.slug === 'twin-baby-frames');
    if (found) return { ...p, category: found.slug, categoryLabel: found.name };
  } else if (titleLower.includes('first year') || titleLower.includes('1st year') || titleLower.includes('12 month')) {
    const found = cats.find((c) => c.slug === 'first-year-photo-frames');
    if (found) return { ...p, category: found.slug, categoryLabel: found.name };
  } else if (titleLower.includes('anniversary') || titleLower.includes('wedding') || titleLower.includes('marriage')) {
    const found = cats.find((c) => c.slug === 'marriage-anniversary-gift');
    if (found) return { ...p, category: found.slug, categoryLabel: found.name };
  } else if (titleLower.includes('birthday')) {
    const found = cats.find((c) => c.slug === 'birthday-gift');
    if (found) return { ...p, category: found.slug, categoryLabel: found.name };
  } else if (titleLower.includes('brother') || titleLower.includes('sister') || titleLower.includes('rakhi')) {
    const found = cats.find((c) => c.slug === 'gifts-for-brother-sister');
    if (found) return { ...p, category: found.slug, categoryLabel: found.name };
  } else if (titleLower.includes('family')) {
    const found = cats.find((c) => c.slug === 'family-frame');
    if (found) return { ...p, category: found.slug, categoryLabel: found.name };
  } else if (titleLower.includes('baby') || titleLower.includes('birth') || titleLower.includes('born')) {
    const found = cats.find((c) => c.slug === 'baby-birth-frame');
    if (found) return { ...p, category: found.slug, categoryLabel: found.name };
  }

  // 6. Safe canonical fallback
  const fallback = cats[0] || DEFAULT_CATEGORIES[0];
  return {
    ...p,
    category: p.category || fallback.slug,
    categoryLabel: (labelRaw && labelRaw !== 'Photo Collages') ? labelRaw : fallback.name,
  };
}

interface StoreData {
  products: Product[];
  items: CartItem[];
  orders: Order[];
  categories: Category[];
}

const PERM_DELETED_IDS_KEY = 'a1print_perm_deleted_product_ids_v20';
const APP_CACHE_VERSION_KEY = 'a1print_store_app_version_v26';
const CURRENT_APP_VERSION = 'v26_category_sync_alignment';

function checkAndMigrateStaleCache() {
  try {
    const staleCatIds = ['cat-1', 'cat-2', 'cat-3', 'cat-4', 'cat-5', 'cat-6'];
    const storedCats = getStoredCategories();
    if (storedCats.some((c) => staleCatIds.includes(c.id))) {
      saveStoredCategories(DEFAULT_CATEGORIES);
      memoryData.categories = DEFAULT_CATEGORIES;
    }

    const activeCats = (memoryData.categories && memoryData.categories.length > 0) ? memoryData.categories : DEFAULT_CATEGORIES;

    const storedVer = localStorage.getItem(APP_CACHE_VERSION_KEY);
    if (storedVer !== CURRENT_APP_VERSION) {
      const overrides = getStoredProductOverrides();
      let hasChanges = false;
      Object.keys(overrides).forEach((key) => {
        if (overrides[key]) {
          overrides[key] = normalizeProductCategory(overrides[key], activeCats);
          hasChanges = true;
        }
      });
      if (hasChanges) {
        saveStoredProductOverrides(overrides);
      }

      if (Array.isArray(memoryData.products)) {
        memoryData.products = memoryData.products.map((p) => normalizeProductCategory(p, activeCats));
        saveStoredLocalData(memoryData);
      }

      const master = getStoredMasterProducts();
      if (Array.isArray(master) && master.length > 0) {
        const normalizedMaster = master.map((p) => normalizeProductCategory(p, activeCats));
        localStorage.setItem(MASTER_PRODUCTS_ARCHIVE_KEY, JSON.stringify(normalizedMaster));
      }

      localStorage.setItem(APP_CACHE_VERSION_KEY, CURRENT_APP_VERSION);
    }
  } catch (e) {}
}

function getPermanentlyDeletedProductIds(): Set<string> {
  try {
    const raw = localStorage.getItem(PERM_DELETED_IDS_KEY);
    if (raw) {
      return new Set(JSON.parse(raw));
    }
  } catch (e) {}
  return new Set<string>();
}

function savePermanentlyDeletedProductIds(ids: Set<string>) {
  try {
    localStorage.setItem(PERM_DELETED_IDS_KEY, JSON.stringify(Array.from(ids)));
  } catch (e) {}
}

export function removePermanentProductFromStorage(id: string) {
  // 1. Add to permanent tombstone set
  const permSet = getPermanentlyDeletedProductIds();
  permSet.add(id);
  savePermanentlyDeletedProductIds(permSet);

  // 2. Remove from soft-deleted set
  const delSet = getDeletedProductIds();
  if (delSet.has(id)) {
    delSet.delete(id);
    saveDeletedProductIds(delSet);
  }

  // 3. Remove from admin overrides map
  const overrides = getStoredProductOverrides();
  delete overrides[id];
  saveStoredProductOverrides(overrides);

  // 4. Remove from master archive
  const master = getStoredMasterProducts().filter((p) => p && p.id !== id);
  try {
    localStorage.setItem(MASTER_PRODUCTS_ARCHIVE_KEY, JSON.stringify(master));
  } catch (e) {}
}

function getDeletedProductIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_IDS_KEY);
    if (raw) {
      return new Set(JSON.parse(raw));
    }
  } catch (e) {}
  return new Set<string>();
}

function saveDeletedProductIds(ids: Set<string>) {
  try {
    localStorage.setItem(DELETED_IDS_KEY, JSON.stringify(Array.from(ids)));
  } catch (e) {}
}

function getStoredCategories(): Category[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_KEY);
    if (raw) {
      const parsed: Category[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const staleCatIds = ['cat-1', 'cat-2', 'cat-3', 'cat-4', 'cat-5', 'cat-6'];
        const clean = parsed.filter((c) => c && c.id && !staleCatIds.includes(c.id));
        if (clean.length > 0) return clean;
      }
    }
  } catch (e) {}
  return DEFAULT_CATEGORIES;
}

function saveStoredCategories(categories: Category[]) {
  try {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
  } catch (e) {}
}

function getStoredAdminRemarks(): Record<string, { remark: string; timestamp: string }> {
  try {
    const raw = localStorage.getItem('a1print_admin_order_remarks_v1');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {};
}

const MASTER_ORDERS_ARCHIVE_KEY = 'a1print_master_orders_v1';
const MASTER_PRODUCTS_ARCHIVE_KEY = 'a1print_master_products_archive_v1';

function getStoredMasterOrders(): Order[] {
  try {
    const raw = localStorage.getItem(MASTER_ORDERS_ARCHIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}
  return [];
}

function saveStoredMasterOrders(orders: Order[]) {
  try {
    localStorage.setItem(MASTER_ORDERS_ARCHIVE_KEY, JSON.stringify(orders));
  } catch (e) {}
}

function getStoredMasterProducts(): Product[] {
  try {
    const raw = localStorage.getItem(MASTER_PRODUCTS_ARCHIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}
  return [];
}

// 🛡️ Phase 2 Rule: Never accept an arbitrary full array overwrite. Touch only specific changed records via Delta!
export function applyProductDelta(changedRecords: Product[]) {
  if (!Array.isArray(changedRecords) || changedRecords.length === 0) return;
  const permDeletedIds = getPermanentlyDeletedProductIds();

  const currentMaster = getStoredMasterProducts();
  const masterMap = new Map<string, Product>();
  currentMaster.forEach((p) => { if (p && p.id && !permDeletedIds.has(p.id)) masterMap.set(p.id, p); });

  changedRecords.forEach((p) => {
    if (!p || !p.id || permDeletedIds.has(p.id)) return;
    const existing = masterMap.get(p.id);
    const exVer = existing?.version || 0;
    const pVer = p.version || 1;
    if (!existing || pVer >= exVer) {
      masterMap.set(p.id, p);
    }
  });

  const updatedMaster = Array.from(masterMap.values());
  try {
    localStorage.setItem(MASTER_PRODUCTS_ARCHIVE_KEY, JSON.stringify(updatedMaster));
  } catch (e) {}
}

const PRODUCT_OVERRIDES_KEY = 'a1print_admin_product_overrides_v2';

export function getStoredProductOverrides(): Record<string, Product> {
  try {
    const raw = localStorage.getItem(PRODUCT_OVERRIDES_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {};
}

export function saveStoredProductOverrides(map: Record<string, Product>) {
  try {
    localStorage.setItem(PRODUCT_OVERRIDES_KEY, JSON.stringify(map));
  } catch (e) {}
}

function getStoredLocalData(): StoreData {
  const categories = getStoredCategories();
  const savedRemarks = getStoredAdminRemarks();
  const deletedIds = getDeletedProductIds();
  const permDeletedIds = getPermanentlyDeletedProductIds();
  const masterOrders = getStoredMasterOrders();
  const masterProducts = getStoredMasterProducts().filter((p) => p && p.id && !permDeletedIds.has(p.id));

  let loadedProducts: Product[] = masterProducts;
  let loadedOrders: Order[] = masterOrders;
  let loadedCartItems: CartItem[] = [];

  try {
    const legacyKeys = [STORAGE_KEY, 'a1print_store_data_v20', 'a1print_store_data_v15', 'a1print_store_data_v14', 'a1print_store_data_v1', 'a1print_store_data'];
    let raw: string | null = null;
    for (const key of legacyKeys) {
      const val = localStorage.getItem(key);
      if (val) {
        raw = val;
        break;
      }
    }

    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.products) && parsed.products.length > 0 && loadedProducts.length === 0) {
        // Purge any legacy hardcoded sample products & tombstones from local storage cache
        loadedProducts = parsed.products.filter((p: any) => p && p.id && !permDeletedIds.has(p.id) && !p.isSampleData);
      }
      if (Array.isArray(parsed.orders) && parsed.orders.length > 0) {
        // Union merge with master orders
        const orderMap = new Map<string, Order>();
        masterOrders.concat(parsed.orders).forEach((o) => {
          if (o && o.id) orderMap.set(o.id, o);
        });
        loadedOrders = Array.from(orderMap.values());
      }
      if (Array.isArray(parsed.items)) {
        loadedCartItems = parsed.items;
      }
    }
  } catch (e) {}

  // Merge admin overrides map into loadedProducts for 0ms instant local rendering
  const overridesMap = getStoredProductOverrides();
  Object.values(overridesMap).forEach((overrideProd) => {
    if (overrideProd && overrideProd.id && !permDeletedIds.has(overrideProd.id) && !overrideProd.isSampleData) {
      const idx = loadedProducts.findIndex((p) => p.id === overrideProd.id);
      if (idx >= 0) {
        loadedProducts[idx] = { ...loadedProducts[idx], ...overrideProd };
      } else {
        loadedProducts.push(overrideProd);
      }
    }
  });

  // Filter out permanently deleted tombstones & sample data, while retaining soft-deleted items (isDeleted: true)
  const processedProducts = loadedProducts
    .filter((p: Product) => p && p.id && !permDeletedIds.has(p.id) && !p.isSampleData)
    .map((p: Product) => {
      const isDel = Boolean(p.isDeleted || deletedIds.has(p.id));
      return normalizeProductCategory({ ...p, isDeleted: isDel }, categories);
    });

  // Attach remarks to orders
  const ordersWithRemarks = loadedOrders.map((o: Order) => {
    const saved = savedRemarks[o.id];
    if (saved && saved.remark) {
      return {
        ...o,
        adminRemark: saved.remark,
        adminRemarkTimestamp: saved.timestamp || o.adminRemarkTimestamp,
      };
    }
    return o;
  });

  return {
    products: processedProducts,
    items: loadedCartItems,
    orders: ordersWithRemarks,
    categories,
  };
}

let memoryData: StoreData = getStoredLocalData();

function optimizeDataForLocalStorage(data: StoreData): StoreData {
  return {
    ...data,
    items: (data.items || []).map((item) => ({
      ...item,
      // Only clear if raw uncompressed Base64 > 250KB to protect localStorage quota. Permanent CDN URLs remain untouched.
      customizedFramePreviewUrl:
        item.customizedFramePreviewUrl &&
        item.customizedFramePreviewUrl.startsWith('data:image') &&
        item.customizedFramePreviewUrl.length > 250000
          ? ''
          : item.customizedFramePreviewUrl,
    })),
  };
}

function saveStoredLocalData(data: StoreData) {
  memoryData = data;

  // Continuously update un-resettable master archives
  if (Array.isArray(data.orders) && data.orders.length > 0) {
    saveStoredMasterOrders(data.orders);
  }
  if (Array.isArray(data.products) && data.products.length > 0) {
    applyProductDelta(data.products);
  }

  try {
    const optimized = optimizeDataForLocalStorage(data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(optimized));
  } catch (e) {
    try {
      // Fallback if quota still exceeded: strip extra preview strings so cart items remain safe
      const fallback = {
        ...data,
        items: (data.items || []).map((item) => ({
          ...item,
          customizedFramePreviewUrl: '',
        })),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
    } catch (err) {
      console.warn('Failed to save to localStorage:', err);
    }
  }
}

const listeners = new Set<() => void>();
function notifyListeners() {
  listeners.forEach((l) => l());
}

// Real-Time Cloud Firestore Sync Engine (5-Second Active Polling & 0ms Instant Reactivity)
let isCloudSyncInitialized = false;
let isSyncingFromCloud = false;
let isStoreLoading = (memoryData.products || []).length === 0 && (memoryData.orders || []).length === 0;

async function syncFromCloud() {
  if (isSyncingFromCloud) return;
  isSyncingFromCloud = true;

  try {
    // Step A: FAST PATH - Fetch products via REST or gRPC
    let cloudProds: any[] | null = null;
    try {
      cloudProds = await firebaseCloudDb.getCollection('products');
    } catch (readErr) {
      console.warn('Cloud fetch failed, keeping local memory intact:', readErr);
      return; // Phase 2 Rule 1: Never treat a failed/errored fetch as an empty result!
    }

    // Phase 2 Rule 2: Sanity-check empty results against local state!
    if (cloudProds !== null && cloudProds.length === 0 && memoryData.products.length > 0) {
      console.warn('Sanity Check: Cloud returned 0 products while local cache holds items. Re-verifying...');
      const reVerify = await firebaseCloudDb.getCollection('products');
      if (reVerify !== null && reVerify.length > 0) {
        cloudProds = reVerify;
      } else {
        // Still empty after re-verification! Do NOT wipe local data!
        // Preserve local items and re-enqueue in outbox to restore on cloud
        memoryData.products.forEach((p) => {
          if (p && p.id) {
            enqueueOutboxJob('products', p.id, 'create', p);
          }
        });
        flushOutboxQueue();
      }
    }

    // 1. STRICT NON-DESTRUCTIVE UNION MERGING FOR PRODUCTS CATALOG WITH VERSION & TOMBSTONE RECONCILIATION
    if (cloudProds !== null && cloudProds.length > 0) {
      const permDeletedIds = getPermanentlyDeletedProductIds();
      const overridesMap = getStoredProductOverrides();
      const productMap = new Map<string, Product>();
      const changedDeltas: Product[] = [];

      // Load initial/local memory products & admin overrides first (excluding tombstones)
      memoryData.products.forEach((p) => {
        if (p && p.id && !permDeletedIds.has(p.id)) {
          const override = overridesMap[p.id];
          const item = override || p;
          productMap.set(p.id, item);
        }
      });

      // Merge Cloud Firestore products safely (version & timestamp priority guard!)
      cloudProds.forEach((cp) => {
        if (cp && cp.id && !permDeletedIds.has(cp.id)) {
          const existing = productMap.get(cp.id) || overridesMap[cp.id];
          const cpVer = cp.version || 0;
          const exVer = existing?.version || 0;

          const cpTime = cp.updatedAt ? new Date(cp.updatedAt).getTime() : 0;
          const existingTime = existing?.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
          const isDeletedState = Boolean(cp.isDeleted || (existing && existing.isDeleted));

          if (!existing || cpVer > exVer || (cpVer === exVer && cpTime > existingTime)) {
            const rawMerged: Product = {
              ...cp,
              isDeleted: isDeletedState,
              stockQuantity: cp.stockQuantity !== undefined ? cp.stockQuantity : (existing?.stockQuantity ?? 50),
              stockLogs: cp.stockLogs || existing?.stockLogs || [],
              syncStatus: 'synced',
              lastSyncedAt: new Date().toISOString(),
            };
            const merged = normalizeProductCategory(rawMerged, memoryData.categories);
            productMap.set(cp.id, merged);
            changedDeltas.push(merged);
          }
        }
      });

      const mergedProducts = Array.from(productMap.values()).map((p) => normalizeProductCategory(p, memoryData.categories));
      if (mergedProducts.length > 0 && JSON.stringify(mergedProducts) !== JSON.stringify(memoryData.products)) {
        memoryData.products = mergedProducts;
        applyProductDelta(changedDeltas);
        saveStoredLocalData(memoryData);
        notifyListeners();
      }
    }

    // Step B: Parallel background fetch for secondary collections without blocking product rendering
    const [cloudOrders, cloudCats] = await Promise.all([
      firebaseCloudDb.getCollection('orders'),
      firebaseCloudDb.getCollection('categories'),
    ]);

    // 3. STRICT NON-DESTRUCTIVE UNION MERGING FOR ORDERS (PRESERVES ALL CUSTOMER ORDERS)
    if (cloudOrders !== null) {
      const savedRemarks = getStoredAdminRemarks();
      const orderMap = new Map<string, Order>();

      // Step A: Load all local memory orders first (never drop un-synced orders!)
      memoryData.orders.forEach((o) => {
        if (o && o.id) orderMap.set(o.id, o);
      });

      // Step B: Merge Cloud Firestore orders
      const cloudOrderIds = new Set<string>();
      if (cloudOrders.length > 0) {
        cloudOrders.forEach((co) => {
          if (co && co.id) {
            cloudOrderIds.add(co.id);
            const existing = orderMap.get(co.id);
            const localRemark = savedRemarks[co.id]?.remark || existing?.adminRemark || '';
            const localRemarkTime = savedRemarks[co.id]?.timestamp || existing?.adminRemarkTimestamp || '';

            orderMap.set(co.id, {
              ...co,
              adminRemark: co.adminRemark || localRemark,
              adminRemarkTimestamp: co.adminRemarkTimestamp || localRemarkTime,
              orderStatus: co.orderStatus || existing?.orderStatus || 'Received',
              paymentStatus: co.paymentStatus || existing?.paymentStatus || 'Paid',
            });
          }
        });
      }

      // Step C: Background retry push for local orders missing on Cloud Firestore server
      orderMap.forEach((localOrder, id) => {
        if (!cloudOrderIds.has(id)) {
          firebaseCloudDb.setDocument('orders', id, localOrder);
        }
      });

      const mergedOrders = Array.from(orderMap.values()).sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );

      if (JSON.stringify(mergedOrders) !== JSON.stringify(memoryData.orders)) {
        memoryData.orders = mergedOrders;
        saveStoredLocalData(memoryData);
        notifyListeners();
      }
    }

    // 4. STRICT NON-DESTRUCTIVE UNION MERGING FOR CATEGORIES
    if (cloudCats !== null) {
      const staleCatIds = new Set(['cat-1', 'cat-2', 'cat-3', 'cat-4', 'cat-5', 'cat-6']);
      const categoryMap = new Map<string, Category>();

      // Step A: Load DEFAULT + memory categories
      DEFAULT_CATEGORIES.forEach((cat) => {
        if (cat && cat.id) categoryMap.set(cat.id, cat);
      });

      (memoryData.categories || []).forEach((cat) => {
        if (cat && cat.id && !staleCatIds.has(cat.id)) {
          const existing = categoryMap.get(cat.id);
          categoryMap.set(cat.id, { ...existing, ...cat });
        }
      });

      // Step B: Merge Cloud Firestore categories
      const cloudCatIds = new Set<string>();
      if (cloudCats.length > 0) {
        cloudCats.forEach((cc) => {
          if (cc && cc.id) {
            if (staleCatIds.has(cc.id)) {
              firebaseCloudDb.deleteDocument('categories', cc.id);
              return;
            }
            cloudCatIds.add(cc.id);
            const existing = categoryMap.get(cc.id);
            categoryMap.set(cc.id, { ...existing, ...cc });
          }
        });
      }

      // Step C: Push local categories missing on Cloud Firestore server
      categoryMap.forEach((localCat, id) => {
        if (!cloudCatIds.has(id)) {
          firebaseCloudDb.setDocument('categories', id, localCat);
        }
      });

      const mergedCats = Array.from(categoryMap.values());
      if (JSON.stringify(mergedCats) !== JSON.stringify(memoryData.categories)) {
        memoryData.categories = mergedCats;
        saveStoredCategories(mergedCats);
        saveStoredLocalData(memoryData);
        notifyListeners();
      }
    }
  } catch (e) {
    console.warn('Cloud sync background polling error:', e);
  } finally {
    isSyncingFromCloud = false;
    isStoreLoading = false;
  }
}

async function initCloudSync() {
  if (isCloudSyncInitialized) return;
  isCloudSyncInitialized = true;

  // Run automatic cache migration & purge stale non-pending local overrides on deployment
  checkAndMigrateStaleCache();

  // Auto-enqueue all local products into Outbox queue on startup to guarantee Cloud Firestore sync
  if (memoryData.products && memoryData.products.length > 0) {
    memoryData.products.forEach((p) => {
      if (p && p.id) {
        enqueueOutboxJob('products', p.id, 'update', p);
      }
    });
  }

  // Phase 3 Rule 3: CRITICAL ORDERING RULE — Always flush outbox queue BEFORE pulling cloud data!
  await flushOutboxQueue();

  // Step A: Initial guarded sync
  await syncFromCloud();

  // Attach official Real-Time Firebase WebSockets Snapshot Listeners (0 REST HTTP quota usage!)
  try {
    onSnapshot(collection(firebaseDb, 'products'), (snapshot) => {
      if (snapshot.empty && memoryData.products.length > 0) {
        return; // Guard: Do NOT wipe local memory if cloud snapshot returns 0 items due to quota/network error!
      }

      const permDeletedIds = getPermanentlyDeletedProductIds();
      const overridesMap = getStoredProductOverrides();
      const productMap = new Map<string, Product>();

      // 1. Process all documents from Cloud Firestore server snapshot first (SERVER TRUTH WINS!)
      snapshot.forEach((docSnap) => {
        const rawData = docSnap.data();
        let parsed: any = {};
        if (rawData && rawData.jsonPayload) {
          try {
            parsed = JSON.parse(rawData.jsonPayload);
          } catch (e) {
            parsed = { id: docSnap.id, ...rawData };
          }
        } else if (rawData) {
          parsed = { id: docSnap.id, ...rawData };
        }
        if (!parsed.id) parsed.id = docSnap.id;

        // Skip permanently deleted tombstone products!
        if (permDeletedIds.has(parsed.id)) return;
        if (rawData.title && !parsed.title) parsed.title = rawData.title;
        if (rawData.category && !parsed.category) parsed.category = rawData.category;
        if (rawData.categoryLabel && !parsed.categoryLabel) parsed.categoryLabel = rawData.categoryLabel;
        if (rawData.thumbnail && !parsed.thumbnail) parsed.thumbnail = rawData.thumbnail;
        if (rawData.baseImageUrl && !parsed.baseImageUrl) parsed.baseImageUrl = rawData.baseImageUrl;
        if (rawData.isDeleted !== undefined) parsed.isDeleted = Boolean(rawData.isDeleted);
        if (rawData.version !== undefined) parsed.version = Number(rawData.version);

        // Check if there is an UNSYNCED local-only override (syncStatus === 'pending')
        const override = overridesMap[parsed.id];
        const isPendingLocalChange = override && override.syncStatus === 'pending';

        if (isPendingLocalChange) {
          // Keep local pending edit until acknowledged by Firestore
          productMap.set(parsed.id, {
            ...parsed,
            ...override,
            isDeleted: Boolean(override.isDeleted),
          });
        } else {
          // Fresh Server Snapshot Document WINS completely over any stale local override!
          productMap.set(parsed.id, {
            ...parsed,
            isDeleted: Boolean(parsed.isDeleted),
            syncStatus: 'synced',
            lastSyncedAt: new Date().toISOString(),
          });
          // Clean up stale synced override from localStorage
          if (overridesMap[parsed.id]) {
            delete overridesMap[parsed.id];
          }
        }
      });

      // 2. Preserve any local-only creations/edits not yet present in Firestore snapshot (never silently drop saved products!)
      memoryData.products.forEach((p) => {
        if (p && p.id && !permDeletedIds.has(p.id)) {
          if (!productMap.has(p.id)) {
            const override = overridesMap[p.id];
            if (override && !override.isDeleted) {
              productMap.set(p.id, override);
            } else if (p.syncStatus === 'pending' && !p.isDeleted) {
              productMap.set(p.id, p);
            }
          }
        }
      });

      saveStoredProductOverrides(overridesMap);

      const docs = Array.from(productMap.values()).map((p) => normalizeProductCategory(p, memoryData.categories));
      memoryData.products = docs;
      saveStoredLocalData(memoryData);
      notifyListeners();
    });

    onSnapshot(collection(firebaseDb, 'orders'), (snapshot) => {
      const docs: Order[] = [];
      snapshot.forEach((docSnap) => {
        const rawData = docSnap.data();
        let parsed: any = {};
        if (rawData && rawData.jsonPayload) {
          try {
            parsed = JSON.parse(rawData.jsonPayload);
          } catch (e) {
            parsed = { id: docSnap.id, ...rawData };
          }
        } else if (rawData) {
          parsed = { id: docSnap.id, ...rawData };
        }
        if (rawData.isDeleted !== undefined) parsed.isDeleted = Boolean(rawData.isDeleted);
        if (rawData.version !== undefined) parsed.version = Number(rawData.version);
        docs.push(parsed as Order);
      });
      
      memoryData.orders = docs;
      saveStoredLocalData(memoryData);
      notifyListeners();
    });

    // Real-Time WebSockets Listener for Registered Customers!
    onSnapshot(collection(firebaseDb, 'customer_users'), (snapshot) => {
      const customers: any[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data && data.jsonPayload) {
          try {
            customers.push(JSON.parse(data.jsonPayload));
          } catch (e) {
            customers.push({ id: docSnap.id, ...data });
          }
        } else if (data) {
          customers.push({ id: docSnap.id, ...data });
        }
      });
      if (typeof window !== 'undefined') {
        localStorage.setItem('a1print_registered_customers_v2', JSON.stringify(customers));
        notifyListeners();
      }
    });

    // Real-Time WebSockets Listener for Categories!
    onSnapshot(collection(firebaseDb, 'categories'), (snapshot) => {
      if (snapshot.empty) return;
      const staleCatIds = new Set(['cat-1', 'cat-2', 'cat-3', 'cat-4', 'cat-5', 'cat-6']);
      const categoryMap = new Map<string, Category>();

      // Base: DEFAULT_CATEGORIES
      DEFAULT_CATEGORIES.forEach((cat) => {
        if (cat && cat.id) categoryMap.set(cat.id, cat);
      });

      snapshot.forEach((docSnap) => {
        if (staleCatIds.has(docSnap.id)) return;
        const rawData = docSnap.data();
        let parsed: any = {};
        if (rawData && rawData.jsonPayload) {
          try {
            parsed = JSON.parse(rawData.jsonPayload);
          } catch (e) {
            parsed = { id: docSnap.id, ...rawData };
          }
        } else if (rawData) {
          parsed = { id: docSnap.id, ...rawData };
        }
        if (!parsed.id) parsed.id = docSnap.id;
        if (staleCatIds.has(parsed.id)) return;
        if (parsed.isDeleted) {
          categoryMap.delete(parsed.id);
        } else {
          const existing = categoryMap.get(parsed.id);
          categoryMap.set(parsed.id, { ...existing, ...parsed });
        }
      });

      const updated = Array.from(categoryMap.values());
      memoryData.categories = updated;
      saveStoredCategories(updated);
      saveStoredLocalData(memoryData);
      notifyListeners();
    });
  } catch (e) {
    console.warn('Real-time WebSockets listener fallback:', e);
  }
}

export function useCartStore() {
  const [store, setStore] = useState<StoreData>(memoryData);

  useEffect(() => {
    initCloudSync();
    const listener = () => setStore({ ...memoryData });
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const addCategory = (categoryData: Omit<Category, 'id' | 'createdAt'>) => {
    const newCategory: Category = {
      ...categoryData,
      id: `cat-${Date.now()}`,
      createdAt: new Date().toISOString(),
      version: 1,
      syncStatus: 'pending',
    };
    firebaseCloudDb.setDocument('categories', newCategory.id, newCategory);
    enqueueOutboxJob('categories', newCategory.id, 'create', newCategory);
    writeAuditLog('CREATE', 'category', newCategory.id, 'Admin User', null, newCategory);

    const updatedCategories = [...memoryData.categories, newCategory];
    memoryData.categories = updatedCategories;
    saveStoredCategories(updatedCategories);
    saveStoredLocalData({ ...memoryData, categories: updatedCategories });
    notifyListeners();
    flushOutboxQueue();
  };

  const updateCategory = async (id: string, updates: Partial<Category>) => {
    const updatedCategories = memoryData.categories.map((c) => {
      if (c.id === id) {
        const updatedCat = {
          ...c,
          ...updates,
          updatedAt: new Date().toISOString(),
          version: (c.version || 1) + 1,
        };
        firebaseCloudDb.setDocument('categories', id, updatedCat);
        enqueueOutboxJob('categories', id, 'update', updatedCat);
        return updatedCat;
      }
      return c;
    });

    memoryData.categories = updatedCategories;
    saveStoredCategories(updatedCategories);
    saveStoredLocalData({ ...memoryData, categories: updatedCategories });
    notifyListeners();
    flushOutboxQueue();
  };

  const deleteCategory = (id: string) => {
    firebaseCloudDb.deleteDocument('categories', id);
    const updatedCategories = memoryData.categories.filter((c) => c.id !== id);
    memoryData.categories = updatedCategories;
    saveStoredCategories(updatedCategories);
    saveStoredLocalData({ ...memoryData, categories: updatedCategories });
    notifyListeners();
  };

  const addProduct = async (newProduct: Product): Promise<{ success: boolean; error?: string }> => {
    const recordId = newProduct.id || `prod-${Date.now()}`;
    const now = new Date().toISOString();

    // Ensure product ID is completely cleared from deleted IDs set
    const deletedSet = getDeletedProductIds();
    if (deletedSet.has(recordId)) {
      deletedSet.delete(recordId);
      saveDeletedProductIds(deletedSet);
    }

    const rawProdWithStock: Product = {
      ...newProduct,
      id: recordId,
      createdAt: newProduct.createdAt || now,
      updatedAt: now,
      version: Math.max((newProduct.version || 0) + 1, Date.now()),
      isDeleted: false,
      deletedAt: null,
      syncStatus: 'pending',
      stockQuantity: newProduct.stockQuantity !== undefined ? newProduct.stockQuantity : 50,
      stockLogs: newProduct.stockLogs || [
        {
          id: `log-${Date.now()}`,
          type: 'credit',
          quantity: newProduct.stockQuantity || 50,
          previousStock: 0,
          newStock: newProduct.stockQuantity || 50,
          reason: 'Initial Product Listing Creation',
          timestamp: now,
          performedBy: 'Super Admin',
        },
      ],
    };
    const prodWithStock: Product = normalizeProductCategory(rawProdWithStock, memoryData.categories);

    // 1. Enqueue job in Write-Ahead Outbox Queue
    enqueueOutboxJob('products', recordId, 'create', prodWithStock);

    // 2. Write Audit Log
    writeAuditLog('CREATE', 'product', recordId, 'Admin User', null, prodWithStock);

    // 3. Save permanently to local overrides, master archive & store memory
    const overrides = getStoredProductOverrides();
    overrides[recordId] = prodWithStock;
    saveStoredProductOverrides(overrides);
    applyProductDelta([prodWithStock]);

    const updated = [prodWithStock, ...memoryData.products.filter(p => p.id !== recordId)];
    memoryData.products = updated;
    saveStoredLocalData(memoryData);
    notifyListeners();

    // 4. Write to Cloud Firestore — DO NOT wipe/rollback locally if cloud write times out!
    try {
      const writeOk = await firebaseCloudDb.setDocument('products', recordId, prodWithStock);
      if (writeOk) {
        const syncedProd: Product = { ...prodWithStock, syncStatus: 'synced', lastSyncedAt: new Date().toISOString() };
        overrides[recordId] = syncedProd;
        saveStoredProductOverrides(overrides);
        applyProductDelta([syncedProd]);
        memoryData.products = memoryData.products.map(p => p.id === recordId ? syncedProd : p);
        saveStoredLocalData(memoryData);
        notifyListeners();
        flushOutboxQueue();
        return { success: true };
      }
      console.warn('Firestore write pending — product kept safely in local storage & outbox queue for retry.');
      return { success: true, error: 'Saved locally — cloud sync queued for retry.' };
    } catch (e: any) {
      console.warn('Firestore write delayed — product kept safely in local storage & outbox queue:', e);
      return { success: true, error: 'Saved locally — cloud sync queued for retry.' };
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>): Promise<{ success: boolean; error?: string }> => {
    const overrides = getStoredProductOverrides();
    let targetUpdated: Product | null = null;
    let oldProduct: Product | null = null;

    // Ensure product ID is cleared from deleted IDs set unless explicitly deleting
    const deletedSet = getDeletedProductIds();
    if (deletedSet.has(id)) {
      deletedSet.delete(id);
      saveDeletedProductIds(deletedSet);
    }

    // Save previous state for rollback
    const previousProducts = [...memoryData.products];
    const previousOverrides = { ...overrides };

    const now = new Date().toISOString();
    const updatedProducts = memoryData.products.map((p) => {
      if (p.id === id) {
        oldProduct = p;
        const updated: Product = {
          ...p,
          ...updates,
          isDeleted: false,
          deletedAt: null,
          updatedAt: now,
          version: (p.version || 0) + 1,
          syncStatus: 'pending',
        };
        targetUpdated = updated;
        return updated;
      }
      return p;
    });

    if (!targetUpdated && updates.title) {
      targetUpdated = {
        id,
        ...updates,
        isDeleted: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
        version: 1,
        syncStatus: 'pending',
      } as Product;
      updatedProducts.unshift(targetUpdated);
    }

    if (targetUpdated) {
      const finalTarget: Product = normalizeProductCategory(targetUpdated, memoryData.categories);
      enqueueOutboxJob('products', id, 'update', finalTarget);
      writeAuditLog('UPDATE', 'product', id, 'Admin User', oldProduct, finalTarget);

      overrides[id] = finalTarget;
      saveStoredProductOverrides(overrides);
      applyProductDelta([finalTarget]);

      // Optimistic update
      memoryData.products = updatedProducts.map((p) => p.id === id ? finalTarget : p);
      saveStoredLocalData(memoryData);
      notifyListeners();

      // Direct Cloud Firestore Server Write — keep saved safely in local storage & outbox if cloud write delays!
      try {
        const writeOk = await firebaseCloudDb.setDocument('products', id, {
          ...finalTarget,
          version: Math.max((finalTarget.version || 0), Date.now()),
        });
        if (writeOk) {
          const syncedTarget: Product = { ...finalTarget, syncStatus: 'synced', lastSyncedAt: new Date().toISOString() };
          overrides[id] = syncedTarget;
          saveStoredProductOverrides(overrides);
          applyProductDelta([syncedTarget]);
          memoryData.products = memoryData.products.map((p) => p.id === id ? syncedTarget : p);
          saveStoredLocalData(memoryData);
          notifyListeners();
          flushOutboxQueue();
          return { success: true };
        }
        console.warn('Product update pending — kept safely in local storage & outbox queue.');
        return { success: true, error: 'Saved locally — cloud sync queued for retry.' };
      } catch (e: any) {
        console.warn('Product update delayed — kept safely in local storage & outbox queue:', e);
        return { success: true, error: 'Saved locally — cloud sync queued for retry.' };
      }
    }

    return { success: true };
  };

  // Soft Delete Product (Moved to Recycle Bin - Stays in memoryData & Cloud Firestore)
  const softDeleteProduct = async (id: string) => {
    const existing = memoryData.products.find(p => p.id === id);
    const now = new Date().toISOString();

    const deletedSet = getDeletedProductIds();
    deletedSet.add(id);
    saveDeletedProductIds(deletedSet);

    let targetUpdated: Product | null = null;
    const updatedProducts = memoryData.products.map((p) => {
      if (p.id === id) {
        const updated: Product = {
          ...p,
          isDeleted: true,
          deletedAt: now,
          updatedAt: now,
          version: (p.version || 0) + 1,
          syncStatus: 'pending',
        };
        targetUpdated = updated;
        enqueueOutboxJob('products', id, 'soft_delete', updated);
        writeAuditLog('SOFT_DELETE', 'product', id, 'Admin User', existing, updated);
        applyProductDelta([updated]);
        return updated;
      }
      return p;
    });

    if (targetUpdated) {
      const overrides = getStoredProductOverrides();
      overrides[id] = targetUpdated;
      saveStoredProductOverrides(overrides);
      try {
        await firebaseCloudDb.setDocument('products', id, targetUpdated);
      } catch (e) {
        console.warn('Soft-delete product cloud sync warning:', e);
      }
    }

    memoryData.products = updatedProducts;
    saveStoredLocalData(memoryData);
    notifyListeners();
    flushOutboxQueue();
  };

  // Restore Soft-Deleted Product from Recycle Bin
  const restoreProduct = async (id: string) => {
    const existing = memoryData.products.find(p => p.id === id);
    const now = new Date().toISOString();

    const deletedSet = getDeletedProductIds();
    if (deletedSet.has(id)) {
      deletedSet.delete(id);
      saveDeletedProductIds(deletedSet);
    }

    let targetUpdated: Product | null = null;
    const updatedProducts = memoryData.products.map((p) => {
      if (p.id === id) {
        const updated: Product = {
          ...p,
          isDeleted: false,
          deletedAt: null,
          updatedAt: now,
          version: (p.version || 0) + 1,
          syncStatus: 'pending',
        };
        targetUpdated = updated;
        enqueueOutboxJob('products', id, 'update', updated);
        writeAuditLog('RESTORE', 'product', id, 'Admin User', existing, updated);
        applyProductDelta([updated]);
        return updated;
      }
      return p;
    });

    if (targetUpdated) {
      const overrides = getStoredProductOverrides();
      overrides[id] = targetUpdated;
      saveStoredProductOverrides(overrides);
      try {
        await firebaseCloudDb.setDocument('products', id, targetUpdated);
      } catch (e) {
        console.warn('Restore product cloud sync warning:', e);
      }
    }

    memoryData.products = updatedProducts;
    saveStoredLocalData(memoryData);
    notifyListeners();
    flushOutboxQueue();
  };

  // Bulk Restore ALL Soft-Deleted Products from Recycle Bin Back to Active
  const restoreAllProducts = async () => {
    const deletedSet = getDeletedProductIds();
    deletedSet.clear();
    saveDeletedProductIds(deletedSet);

    const overrides = getStoredProductOverrides();
    const now = new Date().toISOString();

    const updatedProducts = memoryData.products.map((p) => {
      if (p && Boolean(p.isDeleted)) {
        const updated: Product = {
          ...p,
          isDeleted: false,
          deletedAt: null,
          updatedAt: now,
          version: (p.version || 0) + 1,
          syncStatus: 'pending',
        };
        overrides[p.id] = updated;
        firebaseCloudDb.setDocument('products', p.id, updated);
        return updated;
      }
      return p;
    });

    saveStoredProductOverrides(overrides);
    memoryData.products = updatedProducts;
    saveStoredLocalData(memoryData);
    notifyListeners();
    flushOutboxQueue();
  };

  // Permanent Delete Product from Cloud Firestore & Local Memory
  const permanentDeleteProduct = async (id: string) => {
    // 1. Mark in permanent tombstone set & purge from overrides/master/soft-deleted stores
    removePermanentProductFromStorage(id);

    // 2. Remove from active local memory state
    const updatedProducts = memoryData.products.filter((p) => p.id !== id);
    memoryData.products = updatedProducts;
    saveStoredLocalData(memoryData);
    notifyListeners();

    // 3. Delete document from Cloud Firestore
    try {
      await firebaseCloudDb.deleteDocument('products', id);
    } catch (e) {
      console.warn('Permanent delete product cloud sync warning:', e);
    }
  };

  // Soft Delete Order (Move to Orders Recycle Bin)
  const softDeleteOrder = async (orderId: string) => {
    const now = new Date().toISOString();

    let targetUpdated: Order | null = null;
    const updatedOrders = memoryData.orders.map((ord) => {
      if (ord.id === orderId) {
        const updated: Order = {
          ...ord,
          isDeleted: true,
          deletedAt: now,
          updatedAt: now,
          version: (ord.version || 0) + 1,
        };
        targetUpdated = updated;
        return updated;
      }
      return ord;
    });

    if (targetUpdated) {
      try {
        await firebaseCloudDb.setDocument('orders', orderId, targetUpdated);
      } catch (e) {
        console.warn('Soft-delete order cloud sync warning:', e);
      }
    }

    memoryData.orders = updatedOrders;
    saveStoredMasterOrders(updatedOrders);
    saveStoredLocalData(memoryData);
    notifyListeners();
  };

  // Restore Soft-Deleted Order from Recycle Bin
  const restoreOrder = async (orderId: string) => {
    const now = new Date().toISOString();

    let targetUpdated: Order | null = null;
    const updatedOrders = memoryData.orders.map((ord) => {
      if (ord.id === orderId) {
        const updated: Order = {
          ...ord,
          isDeleted: false,
          deletedAt: null,
          updatedAt: now,
          version: (ord.version || 0) + 1,
        };
        targetUpdated = updated;
        return updated;
      }
      return ord;
    });

    if (targetUpdated) {
      try {
        await firebaseCloudDb.setDocument('orders', orderId, targetUpdated);
      } catch (e) {
        console.warn('Restore order cloud sync warning:', e);
      }
    }

    memoryData.orders = updatedOrders;
    saveStoredMasterOrders(updatedOrders);
    saveStoredLocalData(memoryData);
    notifyListeners();
  };

  // Permanent Delete Order from Cloud Firestore & Local Memory
  const permanentDeleteOrder = async (orderId: string) => {
    const updatedOrders = memoryData.orders.filter((ord) => ord.id !== orderId);
    memoryData.orders = updatedOrders;
    saveStoredMasterOrders(updatedOrders);
    saveStoredLocalData(memoryData);
    notifyListeners();

    try {
      await firebaseCloudDb.deleteDocument('orders', orderId);
    } catch (e) {
      console.warn('Permanent delete order cloud sync warning:', e);
    }
  };

  // Restock / Credit Stock Quantity
  const updateStockQuantity = (productId: string, addedQuantity: number, reason: string) => {
    const updatedProducts = memoryData.products.map((p) => {
      if (p.id === productId) {
        const prev = p.stockQuantity !== undefined ? p.stockQuantity : 50;
        const newStock = prev + addedQuantity;
        const newLog: StockLogItem = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          type: 'credit',
          quantity: addedQuantity,
          previousStock: prev,
          newStock,
          reason: reason || 'Admin Manual Restock',
          timestamp: new Date().toISOString(),
          performedBy: 'Super Admin',
        };

        const updated: Product = {
          ...p,
          stockQuantity: newStock,
          stockLogs: [newLog, ...(p.stockLogs || [])],
        };

        firebaseCloudDb.setDocument('products', updated.id, updated);
        return updated;
      }
      return p;
    });

    saveStoredLocalData({ ...memoryData, products: updatedProducts });
    notifyListeners();
  };

  const addToCart = (
    productOrItem: Product | any,
    selectedSize?: Product['sizes'][0],
    selectedFrame?: Product['frames'][0],
    uploadedPhotoUrl?: string,
    customTextValues?: Record<string, string>,
    quantity = 1,
    customizedFramePreviewUrl?: string,
    customPhotoValues?: Record<string, string>
  ) => {
    let newItem: CartItem;

    if (productOrItem && productOrItem.product && productOrItem.selectedSize) {
      const itemObj = productOrItem;
      const customUrl = itemObj.customizedFramePreviewUrl || itemObj.uploadedPhotoUrl;

      newItem = {
        id: itemObj.id || `cart-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        product: itemObj.product,
        selectedSize: itemObj.selectedSize,
        selectedFrame: itemObj.selectedFrame || itemObj.product.frames?.[0],
        uploadedPhotoUrl: itemObj.uploadedPhotoUrl || itemObj.product.thumbnail,
        customizedFramePreviewUrl: customUrl,
        customTextValues: itemObj.customTextValues || {},
        customPhotoValues: itemObj.customPhotoValues || {},
        quantity: itemObj.quantity || 1,
        itemTotalPrice: itemObj.itemTotalPrice || (itemObj.selectedSize?.price || 699) * (itemObj.quantity || 1),
      };
    } else {
      const product = productOrItem as Product;
      const size = selectedSize || product?.sizes?.[0];
      const frame = selectedFrame || product?.frames?.[0];
      const price = size?.price || 699;
      const itemTotalPrice = price * quantity;
      const customUrl = customizedFramePreviewUrl || uploadedPhotoUrl;

      newItem = {
        id: `cart-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        product,
        selectedSize: size,
        selectedFrame: frame,
        uploadedPhotoUrl: uploadedPhotoUrl || product?.thumbnail || '',
        customizedFramePreviewUrl: customUrl,
        customTextValues: customTextValues || {},
        customPhotoValues: customPhotoValues || {},
        quantity,
        itemTotalPrice,
      };
    }

    const updatedItems = [...memoryData.items, newItem];
    saveStoredLocalData({ ...memoryData, items: updatedItems });
    notifyListeners();
  };

  const removeFromCart = (itemId: string) => {
    const updatedItems = memoryData.items.filter((i) => i.id !== itemId);
    saveStoredLocalData({ ...memoryData, items: updatedItems });
    notifyListeners();
  };

  const updateQuantity = (itemId: string, delta: number) => {
    const updatedItems = memoryData.items
      .map((item) => {
        if (item.id === itemId) {
          const newQty = item.quantity + delta;
          if (newQty <= 0) return null;
          return {
            ...item,
            quantity: newQty,
            itemTotalPrice: item.selectedSize.price * newQty,
          };
        }
        return item;
      })
      .filter(Boolean) as CartItem[];

    saveStoredLocalData({ ...memoryData, items: updatedItems });
    notifyListeners();
  };

  const placeOrder = async (
    customerOrOrderData: Order['customer'] | any,
    paymentMethodParam?: Order['paymentMethod']
  ): Promise<Order> => {
    let customer: Order['customer'];
    let paymentMethod: Order['paymentMethod'];
    let orderItems: CartItem[];
    let orderSubtotal: number;
    let paymentStatus: Order['paymentStatus'];
    let orderStatus: Order['orderStatus'];

    if (customerOrOrderData && customerOrOrderData.customer && customerOrOrderData.customer.fullName) {
      customer = customerOrOrderData.customer;
      paymentMethod = customerOrOrderData.paymentMethod || 'PhonePe';
      orderItems = customerOrOrderData.items && customerOrOrderData.items.length > 0 ? customerOrOrderData.items : [...memoryData.items];
      orderSubtotal = customerOrOrderData.subtotal || orderItems.reduce((sum, item) => sum + item.itemTotalPrice, 0);
      paymentStatus = customerOrOrderData.paymentStatus || (paymentMethod === 'COD' ? 'Pending' : 'Paid');
      orderStatus = customerOrOrderData.orderStatus || 'Received';
    } else {
      customer = customerOrOrderData;
      paymentMethod = paymentMethodParam || 'PhonePe';
      orderItems = [...memoryData.items];
      orderSubtotal = orderItems.reduce((sum, item) => sum + item.itemTotalPrice, 0);
      paymentStatus = paymentMethod === 'COD' ? 'Pending' : 'Paid';
      orderStatus = 'Received';
    }

    const orderId = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;

    // Upload custom artwork & customer photos to Cloudinary to preserve permanently
    let processedOrderItems: CartItem[] = orderItems;
    try {
      processedOrderItems = await Promise.all(
        orderItems.map(async (item, itemIdx) => {
          let previewUrl = item.customizedFramePreviewUrl || '';
          let photoUrl = item.uploadedPhotoUrl || '';
          const customTexts: Record<string, string> = { ...(item.customTextValues || {}) };
          const customPhotos: Record<string, string> = { ...(item.customPhotoValues || {}) };

          // 1. Upload composite customized frame preview if it's Base64
          if (previewUrl && previewUrl.startsWith('data:image')) {
            try {
              previewUrl = await uploadOrderArtwork(orderId, previewUrl, `frame-preview-${itemIdx}.png`);
            } catch (err) {
              console.warn(`Failed to upload preview for item ${itemIdx}:`, err);
            }
          }

          // 2. Upload main customer photo if Base64
          if (photoUrl && photoUrl.startsWith('data:image')) {
            try {
              photoUrl = await uploadOrderArtwork(orderId, photoUrl, `photo-main-${itemIdx}.png`);
            } catch (err) {
              console.warn(`Failed to upload main photo for item ${itemIdx}:`, err);
            }
          }

          // 3. Upload slot photos in customPhotoValues
          for (const [key, val] of Object.entries(customPhotos)) {
            if (typeof val === 'string' && val.startsWith('data:image')) {
              try {
                customPhotos[key] = await uploadOrderArtwork(orderId, val, `slot-${key}-${itemIdx}.png`);
              } catch (err) {
                console.warn(`Failed to upload slot photo ${key} for item ${itemIdx}:`, err);
              }
            }
          }

          // 4. Upload slot photos in customTextValues (legacy e.g. photo-1, photo-2, babyPhoto)
          for (const [key, val] of Object.entries(customTexts)) {
            if (typeof val === 'string' && val.startsWith('data:image')) {
              try {
                customTexts[key] = await uploadOrderArtwork(orderId, val, `${key}-${itemIdx}.png`);
              } catch (err) {
                console.warn(`Failed to upload ${key} for item ${itemIdx}:`, err);
              }
            }
          }

          return {
            ...item,
            customizedFramePreviewUrl: previewUrl,
            uploadedPhotoUrl: photoUrl,
            customTextValues: customTexts,
            customPhotoValues: customPhotos,
          };
        })
      );
    } catch (e) {
      console.warn('Artwork upload fallback:', e);
      processedOrderItems = orderItems;
    }

    const newOrder: Order = {
      id: orderId,
      customer,
      items: processedOrderItems,
      subtotal: orderSubtotal,
      discount: 0,
      shipping: 0,
      total: orderSubtotal,
      paymentMethod,
      paymentStatus,
      orderStatus,
      createdAt: new Date().toISOString(),
    };

    // Automated Stock Debit on Order Placement!
    const updatedProducts = memoryData.products.map((prod) => {
      const orderedItem = orderItems.find((item) => item.product?.id === prod.id);
      if (orderedItem) {
        const prevStock = prod.stockQuantity !== undefined ? prod.stockQuantity : 50;
        const debitQty = orderedItem.quantity || 1;
        const newStock = Math.max(0, prevStock - debitQty);

        const debitLog: StockLogItem = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          type: 'debit',
          quantity: debitQty,
          previousStock: prevStock,
          newStock,
          reason: `Customer Order #${newOrder.id}`,
          timestamp: new Date().toISOString(),
          performedBy: customer.fullName || 'Customer Order',
        };

        const updatedProd: Product = {
          ...prod,
          stockQuantity: newStock,
          stockLogs: [debitLog, ...(prod.stockLogs || [])],
        };

        firebaseCloudDb.setDocument('products', updatedProd.id, updatedProd);
        return updatedProd;
      }
      return prod;
    });

    const updatedOrders = [newOrder, ...memoryData.orders];
    saveStoredMasterOrders(updatedOrders);
    saveStoredLocalData({ ...memoryData, products: updatedProducts, orders: updatedOrders, items: [] });
    notifyListeners();

    // Enqueue order write job in Write-Ahead Outbox Queue & await Cloud Firestore confirmation
    enqueueOutboxJob('orders', newOrder.id, 'create', newOrder);
    writeAuditLog('CREATE', 'order', newOrder.id, customer.fullName || 'Customer Order', null, newOrder);
    
    try {
      await firebaseCloudDb.setDocument('orders', newOrder.id, newOrder);
    } catch (e) {
      console.warn('Direct order write error, queued in outbox for retry:', e);
    }

    // Trigger automated Order Confirmation Email asynchronously
    sendOrderConfirmationEmail(newOrder).catch((err) => {
      console.warn('Order confirmation email trigger warning:', err);
    });

    return newOrder;
  };

  const updateOrderStatus = (
    orderId: string,
    status: Order['orderStatus'],
    employeeName?: string,
    employeeRole?: string
  ) => {
    const updatedOrders = memoryData.orders.map((ord) => {
      if (ord.id === orderId) {
        const empName = employeeName || 'Nirod Kumar (Super Admin)';
        const empRole = employeeRole || 'Super Admin';
        const now = new Date().toISOString();

        const historyItem = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          employeeName: empName,
          employeeRole: empRole,
          action: `Status updated to ${status}`,
          timestamp: now,
        };

        const existingHistory = ord.processingHistory || [];
        const updatedHistory = [historyItem, ...existingHistory];

        const updated: Order = {
          ...ord,
          orderStatus: status,
          processedBy: {
            employeeName: empName,
            employeeRole: empRole,
            timestamp: now,
          },
          processingHistory: updatedHistory,
        };

        firebaseCloudDb.setDocument('orders', updated.id, updated);

        // Trigger automated transactional status emails
        if (status === 'Shipped') {
          sendOrderShippedEmail(updated, updated.trackingNumber, updated.courierPartner).catch((err) => {
            console.warn('Order shipped email trigger warning:', err);
          });
        } else if (status === 'Delivered') {
          sendOrderDeliveredEmail(updated).catch((err) => {
            console.warn('Order delivered email trigger warning:', err);
          });
        }

        return updated;
      }
      return ord;
    });

    saveStoredLocalData({ ...memoryData, orders: updatedOrders });
    notifyListeners();
  };

  const recordOrderAction = (
    orderId: string,
    action: string,
    employeeName?: string,
    employeeRole?: string
  ) => {
    const updatedOrders = memoryData.orders.map((ord) => {
      if (ord.id === orderId) {
        const empName = employeeName || 'Nirod Kumar (Super Admin)';
        const empRole = employeeRole || 'Super Admin';
        const now = new Date().toISOString();

        const historyItem = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          employeeName: empName,
          employeeRole: empRole,
          action,
          timestamp: now,
        };

        const existingHistory = ord.processingHistory || [];
        const updatedHistory = [historyItem, ...existingHistory];

        const updated: Order = {
          ...ord,
          processedBy: {
            employeeName: empName,
            employeeRole: empRole,
            timestamp: now,
          },
          processingHistory: updatedHistory,
        };

        firebaseCloudDb.setDocument('orders', updated.id, updated);
        return updated;
      }
      return ord;
    });

    saveStoredLocalData({ ...memoryData, orders: updatedOrders });
    notifyListeners();
  };

  const updatePaymentStatus = (
    orderId: string,
    paymentStatus: Order['paymentStatus'],
    employeeName?: string
  ) => {
    const updatedOrders = memoryData.orders.map((ord) => {
      if (ord.id === orderId) {
        const empName = employeeName || 'Nirod Kumar (Super Admin)';
        const now = new Date().toISOString();

        const historyItem = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          employeeName: empName,
          employeeRole: 'Super Admin',
          action: `Payment status updated to ${paymentStatus}`,
          timestamp: now,
        };

        const updated: Order = {
          ...ord,
          paymentStatus,
          processingHistory: [historyItem, ...(ord.processingHistory || [])],
        };

        firebaseCloudDb.setDocument('orders', updated.id, updated);
        return updated;
      }
      return ord;
    });

    saveStoredLocalData({ ...memoryData, orders: updatedOrders });
    notifyListeners();
  };

  const updateOrderAdminRemark = (
    orderId: string,
    remark: string,
    employeeName?: string
  ) => {
    const now = new Date().toISOString();

    // 1. Save to dedicated Remarks localStorage Map
    try {
      const existingMapRaw = localStorage.getItem('a1print_admin_remarks_v1');
      const remarksMap = existingMapRaw ? JSON.parse(existingMapRaw) : {};
      remarksMap[orderId] = { remark, timestamp: now, employeeName };
      localStorage.setItem('a1print_admin_remarks_v1', JSON.stringify(remarksMap));
    } catch (e) {}

    // 2. Update memoryData.orders
    const updatedOrders = memoryData.orders.map((ord) => {
      if (ord.id === orderId) {
        const empName = employeeName || 'Nirod Kumar (Super Admin)';

        const historyItem = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          employeeName: empName,
          employeeRole: 'Super Admin',
          action: `Admin Remark: "${remark}"`,
          timestamp: now,
        };

        const updated: Order = {
          ...ord,
          adminRemark: remark,
          adminRemarkTimestamp: now,
          processingHistory: [historyItem, ...(ord.processingHistory || [])],
        };

        firebaseCloudDb.setDocument('orders', updated.id, updated);
        return updated;
      }
      return ord;
    });

    saveStoredLocalData({ ...memoryData, orders: updatedOrders });
    notifyListeners();
  };

  // Support Tickets State & Management Engine
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => {
    try {
      const raw = localStorage.getItem('a1print_support_tickets_v1');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return [];
  });

  const createSupportTicket = (data: Omit<SupportTicket, 'id' | 'ticketNumber' | 'createdAt' | 'status'>) => {
    const newTkt: SupportTicket = {
      ...data,
      id: `tkt-${Date.now()}`,
      ticketNumber: `TKT-${Math.floor(100000 + Math.random() * 900000)}`,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    const updated = [newTkt, ...supportTickets];
    setSupportTickets(updated);
    try {
      localStorage.setItem('a1print_support_tickets_v1', JSON.stringify(updated));
    } catch (e) {}
    firebaseCloudDb.setDocument('support_tickets', newTkt.id, newTkt);
    return newTkt;
  };

  const updateSupportTicketStatus = (ticketId: string, status: SupportTicket['status'], adminReply?: string) => {
    const now = new Date().toISOString();
    const updated = supportTickets.map((t) => {
      if (t.id === ticketId) {
        const item: SupportTicket = {
          ...t,
          status,
          adminReply: adminReply !== undefined ? adminReply : t.adminReply,
          adminReplyTimestamp: adminReply !== undefined ? now : t.adminReplyTimestamp,
        };
        firebaseCloudDb.setDocument('support_tickets', item.id, item);
        return item;
      }
      return t;
    });
    setSupportTickets(updated);
    try {
      localStorage.setItem('a1print_support_tickets_v1', JSON.stringify(updated));
    } catch (e) {}
  };

  const clearStaleLocalSyncData = () => {
    try {
      localStorage.removeItem('a1print_outbox_v1');
      localStorage.removeItem('a1print_deleted_product_ids_v20');
      localStorage.removeItem('a1print_master_products_archive_v1');
    } catch (e) {}
    syncFromCloud();
    notifyListeners();
  };

  const subtotal = store.items.reduce((sum, item) => sum + item.itemTotalPrice, 0);
  const totalItems = store.items.reduce((sum, item) => sum + item.quantity, 0);

  const activeDisplayProducts = (store.products || []).filter((p) => {
    if (!p || p.isDeleted || p.isSampleData) return false;
    return true;
  });

  return {
    isStoreLoading,
    products: activeDisplayProducts,
    allProducts: store.products || [],
    items: store.items,
    orders: store.orders,
    categories: store.categories || DEFAULT_CATEGORIES,
    supportTickets,
    createSupportTicket,
    updateSupportTicketStatus,
    addCategory,
    updateCategory,
    deleteCategory,
    addProduct,
    updateProduct,
    deleteProduct: softDeleteProduct, // Soft delete fallback
    softDeleteProduct,
    restoreProduct,
    restoreAllProducts,
    permanentDeleteProduct,
    updateStockQuantity,
    clearStaleLocalSyncData,
    addToCart,
    removeFromCart,
    updateQuantity,
    placeOrder,
    softDeleteOrder,
    restoreOrder,
    permanentDeleteOrder,
    updateOrderStatus,
    updatePaymentStatus,
    updateOrderAdminRemark,
    recordOrderAction,
    subtotal,
    totalItems,
  };
}
