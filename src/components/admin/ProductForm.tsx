import React, { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useInventory } from '../../context/InventoryContext';
import { CATEGORIES } from '../../lib/catalog';
import { WORLDS, sectionOf } from '../../lib/worlds';
import { Product, ProductCategory, ProductCondition, ProductStatus, World } from '../../types/product';
import { CloseButton, Overlay } from '../ui/Overlay';
import { STATUS_OPTIONS } from './StockTab';
import { Strip, type Attempt } from './parts';

const CONDITIONS: ProductCondition[] = ['10/10 Nueva con etiquetas', '9.9/10 Inmaculada', '9.5/10 Excelente estado vintage', '9.0/10 Muy buen estado vintage'];

export const readFile = (file: File) =>
  new Promise<string>((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(r.result as string);
    r.onerror = () => bad(r.error);
    r.readAsDataURL(file);
  });

const Field: React.FC<{ label: string; hint?: string; wide?: boolean; children: React.ReactNode }> = ({ label, hint, wide, children }) => (
  <label className={`block font-bold ${wide ? 'sm:col-span-2' : ''}`}>
    {label}
    <span className="mt-1 block font-normal">{children}</span>
    {hint && <span className="mt-1 block text-sm font-normal">{hint}</span>}
  </label>
);

const text = (n?: number) => (n ? String(n) : '');
const num = (s: string) => (Number(s.replace(',', '.')) > 0 ? Number(s.replace(',', '.')) : undefined);

const Form: React.FC<{ product: Product | null; attempt: Attempt; onClose: () => void }> = ({ product, attempt, onClose }) => {
  const { addProduct, updateProduct } = useInventory();
  const m = product?.measurements ?? {};
  const [f, setF] = useState({
    title: product?.title ?? '',
    category: (product?.category ?? 'MUSCULOSAS') as ProductCategory,
    section: (product?.section ?? '') as World | '',
    subcategory: product?.subcategory ?? '',
    brand: product?.brand ?? '',
    size: product?.size ?? '',
    price: text(product?.priceArs),
    before: text(product?.originalPriceArs),
    status: (product?.status ?? 'disponible') as ProductStatus,
    condition: (product?.condition ?? '') as ProductCondition | '',
    chest: text(m.chestWidthCm),
    length: text(m.totalLengthCm),
    sleeve: text(m.sleeveLengthCm),
    waist: text(m.waistCm),
    shoeAr: m.footwearAr ?? '',
    shoeUs: m.footwearUs ?? '',
    shoeCm: text(m.footwearCm),
    description: product?.description ?? '',
    highlights: (product?.highlights ?? []).join('\n'),
    era: product?.era ?? '',
    featured: product?.featured ?? false,
  });
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((old) => ({ ...old, [k]: v }));
  const input = (k: 'title' | 'subcategory' | 'brand' | 'size' | 'price' | 'before' | 'chest' | 'length' | 'sleeve' | 'waist' | 'shoeAr' | 'shoeUs' | 'shoeCm' | 'era', props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input name={k} value={f[k]} onChange={(e) => set(k, props.inputMode === 'numeric' ? e.target.value.replace(/\D/g, '') : e.target.value)} className="field" {...props} />
  );
  const perfume = f.category === 'PERFUMES';
  const shoes = f.category === 'ZAPATILLAS';
  const auto = sectionOf({ ...(product ?? {}), title: f.title, brand: f.brand, subcategory: f.subcategory, category: f.category, section: undefined } as Product);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const read = await Promise.all(files.map(readFile));
    setImages((old) => [...old, ...read]);
  };
  const addUrl = () => {
    if (/^(https?:\/\/|\/)/.test(url.trim())) {
      setImages((old) => [...old, url.trim()]);
      setUrl('');
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const now = new Date().toISOString();
    const next: Product = {
      ...product,
      id: product?.id ?? `cp-${crypto.randomUUID()}`,
      sku: product?.sku ?? `CP-${f.category.slice(0, 4)}-${crypto.randomUUID().slice(0, 5).toUpperCase()}`,
      title: f.title.trim(),
      category: f.category,
      section: perfume ? 'perfumes' : f.section || undefined,
      subcategory: f.subcategory.trim() || undefined,
      brand: f.brand.trim(),
      size: f.size.trim(),
      priceArs: Number(f.price) || 0,
      originalPriceArs: Number(f.before) || undefined,
      status: f.status,
      condition: f.condition || undefined,
      measurements: perfume ? {} : {
        chestWidthCm: num(f.chest), totalLengthCm: num(f.length), sleeveLengthCm: num(f.sleeve), waistCm: num(f.waist),
        footwearAr: f.shoeAr.trim() || undefined, footwearUs: f.shoeUs.trim() || undefined, footwearCm: num(f.shoeCm),
      },
      description: f.description.trim(),
      highlights: f.highlights.split('\n').map((s) => s.trim()).filter(Boolean),
      era: f.era.trim() || undefined,
      images,
      featured: f.featured,
      createdAt: product?.createdAt ?? now,
      updatedAt: now,
    };
    const ok = await attempt(() => (product ? updateProduct(next, next.status !== product.status) : addProduct(next)), product ? 'Cambios guardados' : 'Producto cargado');
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <form onSubmit={submit} className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-court px-5 py-3 text-white md:px-8">
        <h2 className="shout text-5xl text-mango">{product ? 'Editar' : 'Cargar producto'}</h2>
        <CloseButton onClick={onClose} />
      </div>
      <div className="flex-1 space-y-10 px-5 py-8 md:px-8">
        <fieldset>
          <legend className="text-2xl font-extrabold">Fotos</legend>
          <p className="mt-1">La primera es la tapa. Tocá otra para ponerla primera.</p>
          <ul className="mt-4 flex flex-wrap gap-3">
            {images.map((src, i) => (
              <li key={src.slice(-60) + i} className="relative">
                <button type="button" aria-label={i ? `Poner primera la foto ${i + 1}` : 'Foto de tapa'} onClick={() => setImages((old) => [old[i], ...old.filter((_, n) => n !== i)])} className={`block h-32 w-24 border-4 ${i ? 'border-transparent hover:border-night/40' : 'border-mango'}`}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
                <button type="button" aria-label={`Quitar la foto ${i + 1}`} onClick={() => setImages((old) => old.filter((_, n) => n !== i))} className="absolute right-0 top-0 grid h-8 w-8 place-items-center bg-night text-white hover:bg-flame"><X className="h-4 w-4" /></button>
              </li>
            ))}
            <li>
              <label className="flex h-32 w-24 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-night text-center text-sm font-bold hover:bg-cream focus-within:outline focus-within:outline-[3px] focus-within:outline-court">
                <ImagePlus className="h-6 w-6" /> Subir fotos
                <input type="file" accept="image/*" multiple onChange={pick} className="sr-only" />
              </label>
            </li>
          </ul>
          <div className="mt-4 flex gap-3">
            <input aria-label="Enlace de una foto" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addUrl(); } }} placeholder="O pegá el enlace de una foto" className="field" />
            <button type="button" onClick={addUrl} className="btn btn-line shrink-0">Agregar</button>
          </div>
        </fieldset>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-4 text-2xl font-extrabold">Qué es</legend>
          <Field label="Nombre" wide>{input('title', { required: true, placeholder: perfume ? 'Invictus 200 ml' : 'Musculosa Knicks bordada' })}</Field>
          <Field label="Categoría">
            <select name="category" value={f.category} onChange={(e) => set('category', e.target.value as ProductCategory)} className="field">
              {CATEGORIES.filter((c) => c.id !== 'TODAS').map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="Sección de la tienda">
            {perfume ? <span className="field block">Perfumes</span> : (
              <select name="section" value={f.section === 'perfumes' ? '' : f.section} onChange={(e) => set('section', e.target.value as World | '')} className="field">
                <option value="">Automática: {WORLDS.find((w) => w.id === auto)!.label}</option>
                {WORLDS.filter((w) => w.id !== 'perfumes').map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
              </select>
            )}
          </Field>
          <Field label="Marca">{input('brand', { required: true })}</Field>
          <Field label={perfume ? 'Tamaño' : 'Talle'}>{input('size', { required: true, placeholder: perfume ? '100 ml' : shoes ? '42 AR' : 'L' })}</Field>
          {!perfume && (
            <Field label="Estado de la prenda">
              <select name="condition" value={f.condition} onChange={(e) => set('condition', e.target.value as ProductCondition | '')} className="field">
                <option value="">Sin indicar</option>
                {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
          )}
          <Field label={perfume ? 'Tipo' : 'Estilo'}>{input('subcategory', { placeholder: perfume ? 'Diseñador o árabe' : 'NBA, béisbol, hockey, skate' })}</Field>
          {!perfume && <Field label="Época">{input('era', { placeholder: 'Años 90' })}</Field>}
        </fieldset>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-4 text-2xl font-extrabold">Precio y estado</legend>
          <Field label="Precio en pesos" hint="Vacío: la tienda muestra “Consultá el precio”.">{input('price', { inputMode: 'numeric' })}</Field>
          <Field label="Precio de antes" hint="Sale tachado. Opcional.">{input('before', { inputMode: 'numeric' })}</Field>
          <div className="sm:col-span-2"><Strip label="Estado de venta" value={f.status} options={STATUS_OPTIONS} onChange={(s) => set('status', s)} /></div>
          <label className="flex min-h-[2.75rem] cursor-pointer items-center gap-3 font-bold sm:col-span-2">
            <input type="checkbox" checked={f.featured} onChange={(e) => set('featured', e.target.checked)} className="h-5 w-5 accent-court" /> Mostrar entre los primeros
          </label>
        </fieldset>

        {!perfume && (
          <fieldset className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            <legend className="mb-4 text-2xl font-extrabold">Medidas</legend>
            {shoes ? (
              <>
                <Field label="Talle AR">{input('shoeAr')}</Field>
                <Field label="Talle US">{input('shoeUs')}</Field>
                <Field label="Plantilla (cm)">{input('shoeCm', { inputMode: 'decimal' })}</Field>
              </>
            ) : (
              <>
                <Field label="Sisa a sisa (cm)">{input('chest', { inputMode: 'decimal' })}</Field>
                <Field label="Largo (cm)">{input('length', { inputMode: 'decimal' })}</Field>
                <Field label="Manga (cm)">{input('sleeve', { inputMode: 'decimal' })}</Field>
                <Field label="Cintura (cm)">{input('waist', { inputMode: 'decimal' })}</Field>
              </>
            )}
          </fieldset>
        )}

        <fieldset className="grid gap-5">
          <legend className="mb-4 text-2xl font-extrabold">Descripción</legend>
          <Field label="Texto de la ficha"><textarea name="description" rows={5} value={f.description} onChange={(e) => set('description', e.target.value)} className="field" /></Field>
          <Field label="Puntos fuertes" hint="Uno por renglón."><textarea name="highlights" rows={4} value={f.highlights} onChange={(e) => set('highlights', e.target.value)} className="field" /></Field>
        </fieldset>
      </div>
      <div className="sticky bottom-0 flex gap-5 bg-cream px-7 py-4 md:px-10">
        <button type="submit" disabled={saving} className="btn btn-blue">{saving ? 'Guardando…' : product ? 'Guardar cambios' : 'Cargar'}</button>
        <button type="button" onClick={onClose} className="btn btn-line">Cancelar</button>
      </div>
    </form>
  );
};

export const ProductForm: React.FC<{ open: boolean; product: Product | null; attempt: Attempt; onClose: () => void }> = ({ open, product, attempt, onClose }) => (
  <Overlay open={open} onClose={onClose} label={product ? `Editar ${product.title}` : 'Cargar producto'} from="right" className="w-full max-w-3xl">
    <Form key={product?.id ?? 'nueva'} product={product} attempt={attempt} onClose={onClose} />
  </Overlay>
);
