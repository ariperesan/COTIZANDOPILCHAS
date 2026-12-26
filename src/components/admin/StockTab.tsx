import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Store, Trash2 } from 'lucide-react';
import { useInventory } from '../../context/InventoryContext';
import { CATEGORIES, matchesSearch } from '../../lib/catalog';
import { WORLDS, sectionOf } from '../../lib/worlds';
import { Product, ProductStatus, World } from '../../types/product';
import { formatPriceArs } from '../../utils/formatters';
import { ProductForm } from './ProductForm';
import { Head, Strip, type Ask, type Attempt } from './parts';

export const STATUS_OPTIONS: { id: ProductStatus; label: string; on: string }[] = [
  { id: 'disponible', label: 'Disponible', on: 'bg-court text-white' },
  { id: 'reservado', label: 'Reservado', on: 'bg-mango text-night' },
  { id: 'vendido', label: 'Vendido', on: 'bg-night text-white' },
];

/** Precio editable en la misma fila: se guarda con Enter o al salir. */
const Price: React.FC<{ product: Product; attempt: Attempt }> = ({ product, attempt }) => {
  const { updateProduct } = useInventory();
  const [draft, setDraft] = useState<string | null>(null);
  const save = async () => {
    if (draft === null) return;
    const price = Number(draft);
    if (draft.trim() !== '' && Number.isFinite(price) && price >= 0 && price !== product.priceArs) {
      await attempt(() => updateProduct({ ...product, priceArs: price }, false), 'Precio guardado');
    }
    setDraft(null);
  };
  return (
    <label className="block">
      <span className="sr-only">Precio de {product.title}</span>
      <input
        inputMode="numeric"
        value={draft ?? (product.priceArs > 0 ? formatPriceArs(product.priceArs) : '')}
        placeholder="Sin precio"
        onFocus={(e) => {
          setDraft(product.priceArs > 0 ? String(product.priceArs) : '');
          requestAnimationFrame(() => e.target.select());
        }}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') setDraft(null);
        }}
        className={`min-h-[2.6rem] w-32 border-2 px-2 text-lg font-extrabold hover:border-night focus:border-court focus:bg-white focus:outline-none ${product.priceArs > 0 ? 'border-transparent bg-transparent' : 'border-flame bg-white placeholder:text-flame'}`}
      />
    </label>
  );
};

export const StockTab: React.FC<{ attempt: Attempt; ask: Ask; onView: (p: Product) => void }> = ({ attempt, ask, onView }) => {
  const { products, updateStatus, deleteProduct } = useInventory();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('TODAS');
  const [section, setSection] = useState<World | 'todas'>('todas');
  const [status, setStatus] = useState<ProductStatus | 'todos'>('todos');
  const [editing, setEditing] = useState<Product | 'nueva' | null>(null);

  const count = (s: ProductStatus) => products.filter((p) => p.status === s).length;
  const value = products.filter((p) => p.status !== 'vendido').reduce((n, p) => n + p.priceArs, 0);
  const noPrice = products.filter((p) => p.status !== 'vendido' && p.priceArs <= 0).length;
  const rows = useMemo(
    () => products.filter((p) => (category === 'TODAS' || p.category === category) && (section === 'todas' || sectionOf(p) === section) && (status === 'todos' || p.status === status) && matchesSearch(p, query)),
    [products, category, section, status, query]
  );
  const icon = 'grid h-11 w-11 place-items-center border-2 border-transparent hover:border-night';

  return (
    <>
      <Head title="Stock">
        <button type="button" className="btn" onClick={() => setEditing('nueva')}><Plus className="h-5 w-5" /> Cargar producto</button>
      </Head>
      <p className="mt-5 max-w-[60ch] text-xl leading-snug">
        Hay <b>{count('disponible')} disponibles</b>, <b>{count('reservado')} con reserva</b> y <b>{count('vendido')} vendidos</b>. Lo que queda por vender suma <b>{formatPriceArs(value)}</b>
        {noPrice > 0 ? `, sin contar ${noPrice} sin precio.` : '.'}
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Buscar en el stock</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nombre, marca, código o talle" className="field !pl-9" />
        </label>
        <select aria-label="Sección" value={section} onChange={(e) => setSection(e.target.value as World | 'todas')} className="field !w-auto">
          <option value="todas">Todas las secciones</option>
          {WORLDS.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
        </select>
        <select aria-label="Categoría" value={category} onChange={(e) => setCategory(e.target.value)} className="field !w-auto">
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.id === 'TODAS' ? 'Todas las categorías' : c.label}</option>)}
        </select>
        <select aria-label="Estado" value={status} onChange={(e) => setStatus(e.target.value as ProductStatus | 'todos')} className="field !w-auto">
          <option value="todos">Todos los estados</option>
          {STATUS_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>

      {rows.length === 0 ? (
        <p className="py-16 text-xl font-semibold">{products.length ? 'Nada coincide con esos filtros.' : 'Todavía no hay nada cargado.'}</p>
      ) : (
        <ul className="mt-6 border-t-[3px] border-night">
          {rows.map((p) => (
            <li key={p.id} data-sku={p.sku} className="grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-3 border-b-2 border-night/20 py-4 xl:grid-cols-[4.5rem_minmax(0,1fr)_8.5rem_auto_auto]">
              <img src={p.images[0] || '/assets/cutouts/isotipo.webp'} alt="" loading="lazy" className="h-[5.5rem] w-[4.5rem] bg-cream object-cover" />
              <div className="min-w-0">
                <p className="text-lg font-bold leading-snug">{p.title}</p>
                <p className="mt-1 text-base">{p.brand}, {p.category === 'PERFUMES' ? p.size : `talle ${p.size}`}. {WORLDS.find((w) => w.id === sectionOf(p))!.label}. {p.sku}</p>
              </div>
              <div className="col-span-2 flex flex-wrap items-center gap-3 xl:contents">
                <Price product={p} attempt={attempt} />
                <Strip label={`Estado de ${p.title}`} value={p.status} options={STATUS_OPTIONS} onChange={(s) => attempt(() => updateStatus(p.id, s), `${p.title}: ${STATUS_OPTIONS.find((o) => o.id === s)!.label.toLowerCase()}`)} />
                <div className="ml-auto flex">
                  <button type="button" className={icon} aria-label={`Ver ${p.title} en la tienda`} title="Ver en la tienda" onClick={() => onView(p)}><Store className="h-5 w-5" /></button>
                  <button type="button" className={icon} aria-label={`Editar ${p.title}`} title="Editar" onClick={() => setEditing(p)}><Pencil className="h-5 w-5" /></button>
                  <button type="button" className={`${icon} hover:text-flame`} aria-label={`Borrar ${p.title}`} title="Borrar" onClick={() => ask({ title: '¿Lo borramos?', text: `"${p.title}" desaparece de la tienda y del stock. No se puede deshacer.`, yes: 'Borrar', onYes: () => attempt(() => deleteProduct(p.id), 'Producto borrado') })}><Trash2 className="h-5 w-5" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ProductForm open={!!editing} product={editing === 'nueva' ? null : editing} attempt={attempt} onClose={() => setEditing(null)} />
    </>
  );
};
