import Dexie, { type EntityTable } from 'dexie';
import { Product, ProductStatus } from '../types/product';
import { OrderRecord } from '../types/cart';
import { BannerSlide } from '../types/promo';
import { INITIAL_PRODUCTS } from './initialCatalog';

export const INITIAL_BANNERS: BannerSlide[] = [
  {
    id: 'banner-1',
    tag: 'DROP EXCLUSIVO 2026',
    title: 'COTIZANDO PILCHAS',
    subtitle: 'Venta de ropa seleccionada original y vintage. Piezas únicas 1 de 1 bordadas, cero estampas.',
    buttonText: 'Explorar Catálogo',
    targetCategory: 'TODAS',
    imageUrl: '/assets/logos/IMAGOTIPO.jpeg',
    bgGradient: 'from-cp-royal-deep via-cp-royal to-cp-dark',
    active: true,
    order: 1,
  },
  {
    id: 'banner-2',
    tag: 'BLACK FRIDAY & PROMOS',
    title: 'OFERTAS RELÁMPAGO EN PIEZAS ÚNICAS',
    subtitle: 'Descuentos especiales por tiempo limitado en buzos y camperas vintage de colección.',
    buttonText: 'Ver Buzos en Promo',
    targetCategory: 'BUZOS',
    imageUrl: '/assets/flyrs/FLYERGENAI.jpeg',
    bgGradient: 'from-amber-950 via-cp-royal-dark to-cp-dark',
    active: true,
    order: 2,
  },
  {
    id: 'banner-3',
    tag: 'HARDWOOD CLASSICS & SKATE',
    title: 'CAMISETAS & SNEAKERS DE PRIMERAS MARCAS',
    subtitle: 'Equipos legendarios de la NBA, Jordan, Nike SB y gorras snapback con bordados 3D.',
    buttonText: 'Ver Camisetas',
    targetCategory: 'CAMISETAS',
    imageUrl: '/assets/merch/BOLSA.jpeg',
    bgGradient: 'from-blue-950 via-cp-royal to-cp-dark',
    active: true,
    order: 3,
  },
];

export class CotizandoPilchasDatabase extends Dexie {
  products!: EntityTable<Product, 'id'>;
  orders!: EntityTable<OrderRecord, 'id'>;
  banners!: EntityTable<BannerSlide, 'id'>;

  constructor() {
    super('CotizandoPilchasDB');
    this.version(2).stores({
      products: 'id, sku, category, brand, size, status, priceArs, featured, createdAt',
      orders: 'id, orderNumber, createdAt, status',
      banners: 'id, tag, active, order',
    });
  }
}

export const db = new CotizandoPilchasDatabase();

// Inicializador con persistencia y fallback
export async function initializeDatabase(): Promise<{ products: Product[]; banners: BannerSlide[] }> {
  try {
    const prodCount = await db.products.count();
    if (prodCount === 0) {
      await db.products.bulkPut(INITIAL_PRODUCTS);
    }

    const bannerCount = await db.banners.count();
    if (bannerCount === 0) {
      await db.banners.bulkPut(INITIAL_BANNERS);
    }

    const products = await db.products.toArray();
    const banners = await db.banners.orderBy('order').toArray();

    return { products, banners };
  } catch (error) {
    console.warn('Dexie initialization fallback to localStorage:', error);
    return { products: INITIAL_PRODUCTS, banners: INITIAL_BANNERS };
  }
}

export async function dbAddProduct(product: Product): Promise<void> {
  await db.products.put(product);
  await syncLocalStorageCache();
}

export async function dbUpdateProduct(product: Product): Promise<void> {
  await db.products.put(product);
  await syncLocalStorageCache();
}

export async function dbUpdateProductStatus(id: string, status: ProductStatus): Promise<void> {
  const existing = await db.products.get(id);
  if (existing) {
    existing.status = status;
    existing.updatedAt = new Date().toISOString();
    await db.products.put(existing);
    await syncLocalStorageCache();
  }
}

export async function dbDeleteProduct(id: string): Promise<void> {
  await db.products.delete(id);
  await syncLocalStorageCache();
}

export async function dbSaveOrder(order: OrderRecord): Promise<void> {
  await db.orders.put(order);
}

export async function dbGetAllOrders(): Promise<OrderRecord[]> {
  try {
    return await db.orders.reverse().sortBy('createdAt');
  } catch {
    return [];
  }
}

export async function dbDeleteOrder(id: string): Promise<void> {
  await db.orders.delete(id);
}

// Banners CRUD
export async function dbGetAllBanners(): Promise<BannerSlide[]> {
  try {
    return await db.banners.orderBy('order').toArray();
  } catch {
    return INITIAL_BANNERS;
  }
}

export async function dbSaveBanner(banner: BannerSlide): Promise<void> {
  await db.banners.put(banner);
}

export async function dbDeleteBanner(id: string): Promise<void> {
  await db.banners.delete(id);
}

export async function syncLocalStorageCache(): Promise<void> {
  try {
    const list = await db.products.toArray();
    localStorage.setItem('cp_products_cache', JSON.stringify(list));
  } catch (e) {
    console.error('Error syncing local storage cache:', e);
  }
}

export async function exportCatalogAsJson(): Promise<string> {
  const products = await db.products.toArray();
  const banners = await db.banners.toArray();
  const orders = await db.orders.toArray();
  return JSON.stringify({ products, banners, orders }, null, 2);
}

export async function importCatalogFromJson(jsonString: string): Promise<number> {
  const parsed = JSON.parse(jsonString);
  if (Array.isArray(parsed)) {
    await db.products.clear();
    await db.products.bulkAdd(parsed);
    await syncLocalStorageCache();
    return parsed.length;
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.products)) {
    await db.products.clear();
    await db.products.bulkAdd(parsed.products);
    if (Array.isArray(parsed.banners)) {
      await db.banners.clear();
      await db.banners.bulkAdd(parsed.banners);
    }
    if (Array.isArray(parsed.orders)) {
      await db.orders.clear();
      await db.orders.bulkAdd(parsed.orders);
    }
    await syncLocalStorageCache();
    return parsed.products.length;
  }
  throw new Error('El archivo no contiene un catálogo válido');
}

export async function resetCatalogToDefault(): Promise<void> {
  await db.products.clear();
  await db.products.bulkAdd(INITIAL_PRODUCTS);
  await db.banners.clear();
  await db.banners.bulkAdd(INITIAL_BANNERS);
  await syncLocalStorageCache();
}
