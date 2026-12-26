import { Product, ProductStatus } from '../types/product';
import { CheckoutCustomerData, OrderRecord } from '../types/cart';
import { BannerSlide } from '../types/promo';
import { INITIAL_PRODUCTS } from './initialCatalog';
import { INITIAL_BANNERS } from './initialBanners';
import { client, supabase } from './supabase';

/* ---------- Filas de la base <-> tipos de la app ---------- */

export interface ProductRow { id: string; status: ProductStatus; data: Omit<Product, 'id' | 'status'>; updated_at: string }
interface BannerRow { id: string; active: boolean; position: number; data: Omit<BannerSlide, 'id' | 'active' | 'order'> }
interface OrderRow { id: string; order_number: string; status: OrderRecord['status']; items: Product[]; total_ars: number; customer: CheckoutCustomerData; created_at: string }

export const toProduct = (r: ProductRow): Product => ({ ...r.data, id: r.id, status: r.status, updatedAt: r.updated_at });
const productData = ({ id: _id, status: _status, updatedAt: _updated, ...data }: Product) => data;
const productRow = (p: Product) => ({ id: p.id, status: p.status, data: productData(p), created_at: p.createdAt, updated_at: new Date().toISOString() });

const toBanner = (r: BannerRow): BannerSlide => ({ ...r.data, id: r.id, active: r.active, order: r.position });
const bannerRow = ({ id, active, order, ...data }: BannerSlide) => ({ id, active, position: order, data });

const toOrder = (r: OrderRow): OrderRecord => ({
  id: r.id, orderNumber: r.order_number, status: r.status, items: r.items, totalArs: Number(r.total_ars), customer: r.customer, createdAt: r.created_at,
});
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const orderRow = (o: OrderRecord) => ({
  id: UUID.test(o.id) ? o.id : crypto.randomUUID(), order_number: o.orderNumber, status: o.status, items: o.items, total_ars: o.totalArs, customer: o.customer, created_at: o.createdAt,
});

/** Los permisos de la base no dan error al modificar algo ajeno: devuelven cero filas. */
function changed<T>({ data, error }: { data: T[] | null; error: unknown }): T[] {
  if (error) throw error;
  if (!data?.length) throw new Error('No se modificó nada: la sesión no tiene permiso o el registro ya no existe');
  return data;
}

/* ---------- Lectura ---------- */

export async function getProducts(): Promise<Product[]> {
  if (!supabase) return INITIAL_PRODUCTS;
  const { data, error } = await supabase.from('products').select('id,status,data,updated_at').order('created_at', { ascending: false }).order('id');
  if (error) throw error;
  return (data as ProductRow[]).map(toProduct);
}

export async function getBanners(): Promise<BannerSlide[]> {
  if (!supabase) return INITIAL_BANNERS;
  const { data, error } = await supabase.from('banners').select('*').order('position');
  if (error) throw error;
  return (data as BannerRow[]).map(toBanner);
}

export async function getOrders(): Promise<OrderRecord[]> {
  const { data, error } = await client().from('orders').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data as OrderRow[]).map(toOrder);
}

/** Avisa cuando cambia una prenda o un pedido en otro dispositivo. */
export function watch(name: string, table: 'products' | 'orders', onChange: () => void): () => void {
  if (!supabase) return () => {};
  const db = supabase;
  // Nombre único: cerrar un canal tarda, y reabrir el mismo nombre enseguida falla.
  const channel = db.channel(`${name}-${Math.random().toString(36).slice(2)}`).on('postgres_changes', { event: '*', schema: 'public', table }, onChange).subscribe();
  return () => void db.removeChannel(channel);
}

/* ---------- Pedido del comprador ---------- */

export type OrderProblem = 'prenda_no_disponible' | 'precio_cambiado' | 'datos_invalidos';

/** Reserva todas las prendas y guarda el pedido en un solo paso; si alguna ya no está, no reserva ninguna. */
export async function placeOrder(ids: string[], total: number, customer: CheckoutCustomerData): Promise<OrderRecord> {
  const { data, error } = await client().rpc('crear_pedido', { p_ids: ids, p_total: total, p_cliente: customer }).single();
  if (error) throw error;
  return toOrder(data as OrderRow);
}

/* ---------- Equipo ---------- */

/** Las fotos subidas desde la compu se achican y van al depósito; en la prenda queda solo el enlace. */
async function uploadPhoto(dataUrl: string): Promise<string> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * k);
  canvas.height = Math.round(img.naturalHeight * k);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.86));
  if (!blob) throw new Error('No se pudo preparar la foto');
  // Safari puede devolver PNG si no sabe escribir WebP.
  const path = `${crypto.randomUUID()}.${blob.type === 'image/webp' ? 'webp' : 'png'}`;
  const bucket = client().storage.from('prendas');
  const { error } = await bucket.upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}

async function withPhotos(p: Product): Promise<Product> {
  const images: string[] = [];
  for (const src of p.images) images.push(src.startsWith('data:') ? await uploadPhoto(src) : src);
  return { ...p, images };
}

export async function addProduct(p: Product): Promise<void> {
  changed(await client().from('products').insert(productRow(await withPhotos(p))).select('id'));
}

/** `status` solo se manda si se cambió a mano, para no pisar una reserva que entró mientras se editaba. */
export async function updateProduct(p: Product, statusChanged: boolean): Promise<void> {
  const { status, data, updated_at } = productRow(await withPhotos(p));
  changed(await client().from('products').update({ data, updated_at, ...(statusChanged ? { status } : {}) }).eq('id', p.id).select('id'));
}

export async function updateProductStatus(id: string, status: ProductStatus): Promise<void> {
  changed(await client().from('products').update({ status, updated_at: new Date().toISOString() }).eq('id', id).select('id'));
}

export async function updateOrderStatus(id: string, status: OrderRecord['status']): Promise<void> {
  changed(await client().from('orders').update({ status }).eq('id', id).select('id'));
}

async function remove(table: 'products' | 'banners' | 'orders', id: string): Promise<void> {
  changed(await client().from(table).delete().eq('id', id).select('id'));
}
export const deleteProduct = (id: string) => remove('products', id);
export const deleteBanner = (id: string) => remove('banners', id);
export const deleteOrder = (id: string) => remove('orders', id);

export async function saveBanner(b: BannerSlide): Promise<void> {
  const imageUrl = b.imageUrl?.startsWith('data:') ? await uploadPhoto(b.imageUrl) : b.imageUrl;
  changed(await client().from('banners').upsert(bannerRow({ ...b, imageUrl })).select('id'));
}

/* ---------- Respaldo ---------- */

export async function exportCatalogAsJson(): Promise<string> {
  const [products, banners, orders] = await Promise.all([getProducts(), getBanners(), getOrders()]);
  return JSON.stringify({ products, banners, orders }, null, 2);
}

/** Primero carga lo nuevo y recién después saca lo que sobra: si se corta la conexión no queda vacío. */
async function replaceAll(table: 'products' | 'banners' | 'orders', rows: { id: string }[]): Promise<void> {
  const db = client();
  const { data: old, error } = await db.from(table).select('id');
  if (error) throw error;
  if (rows.length) changed(await db.from(table).upsert(rows).select('id'));
  const keep = new Set(rows.map((r) => r.id));
  const extra = (old as { id: string }[]).map((r) => r.id).filter((id) => !keep.has(id));
  if (extra.length) changed(await db.from(table).delete().in('id', extra).select('id'));
}

async function replaceProducts(products: Product[]): Promise<void> {
  const ready: Product[] = [];
  for (const p of products) ready.push(await withPhotos(p));
  await replaceAll('products', ready.map(productRow));
}

export async function importCatalogFromJson(json: string): Promise<number> {
  const parsed = JSON.parse(json);
  const products: Product[] | undefined = Array.isArray(parsed) ? parsed : parsed?.products;
  if (!Array.isArray(products) || !products.length || !products.every((p) => p?.id && p.title && Array.isArray(p.images))) {
    throw new SyntaxError('El archivo no contiene un catálogo válido');
  }
  await replaceProducts(products);
  if (Array.isArray(parsed.banners)) await replaceAll('banners', (parsed.banners as BannerSlide[]).map(bannerRow));
  if (Array.isArray(parsed.orders)) await replaceAll('orders', (parsed.orders as OrderRecord[]).map(orderRow));
  return products.length;
}

export async function resetCatalogToDefault(): Promise<void> {
  await replaceProducts(INITIAL_PRODUCTS);
  await replaceAll('banners', INITIAL_BANNERS.map(bannerRow));
}
