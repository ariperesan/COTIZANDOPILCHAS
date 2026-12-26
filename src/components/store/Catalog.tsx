import React from 'react';
import { MessageCircle, Search, X } from 'lucide-react';
import { Product, ProductCategory } from '../../types/product';
import { BannerSlide } from '../../types/promo';
import { CATEGORIES, pieces } from '../../lib/catalog';
import { OFFICIAL_WHATSAPP_PHONE } from '../../utils/whatsapp';
import { ProductCard } from './ProductCard';

export type SortBy = 'featured' | 'price_asc' | 'price_desc' | 'newest';

interface CatalogProps {
  title: string;
  perfumes: boolean;
  /** Categorías con algo cargado en esta sección. */
  categories: typeof CATEGORIES;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  items: Product[];
  sizes: string[];
  banners: BannerSlide[];
  category: ProductCategory | 'TODAS';
  setCategory: (c: ProductCategory | 'TODAS') => void;
  size: string;
  setSize: (s: string) => void;
  sortBy: SortBy;
  setSortBy: (s: SortBy) => void;
  onlyAvailable: boolean;
  setOnlyAvailable: (v: boolean) => void;
  query: string;
  setQuery: (q: string) => void;
  onReset: () => void;
  isInCart: (id: string) => boolean;
  onOpen: (p: Product) => void;
  onAdd: (p: Product) => void;
}

export const Catalog: React.FC<CatalogProps> = (c) => {
  const filtered = c.category !== 'TODAS' || c.size !== 'TODOS' || c.query.trim() !== '';
  const wanted = c.query.trim() || (c.category === 'TODAS' ? (c.perfumes ? 'perfumes' : 'pilchas de esta sección') : CATEGORIES.find((x) => x.id === c.category)!.label.toLowerCase());
  const ask = `https://wa.me/${OFFICIAL_WHATSAPP_PHONE}?text=${encodeURIComponent(`¡Hola Cotizando Pilchas! Estoy buscando ${wanted}${c.size !== 'TODOS' ? `, ${c.perfumes ? 'tamaño' : 'talle'} ${c.size}` : ''}. ¿Me avisan si entra algo?`)}`;
  const select = 'min-h-[2.75rem] cursor-pointer border-2 border-night/25 bg-transparent px-3 text-base font-semibold hover:border-night';

  return (
    <section id="catalogo" className="on-light relative z-10 bg-cream-light pb-24 pt-24 text-night md:pb-36 md:pt-32">
      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <h2 className="shout text-[clamp(4.2rem,13vw,12.5rem)] text-court">{c.title}</h2>

        {c.banners.length > 0 && (
          <ul className="no-bar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:px-0">
            {c.banners.map((b) => (
              <li key={b.id} className="w-[84%] shrink-0 snap-center md:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    c.onReset();
                    c.setCategory((b.targetCategory || 'TODAS') as ProductCategory | 'TODAS');
                  }}
                  className="group flex h-full w-full items-stretch bg-court text-left text-white"
                >
                  {b.imageUrl && <img src={b.imageUrl} alt="" loading="lazy" className="w-28 shrink-0 object-cover" />}
                  <span className="flex flex-col gap-2 p-5">
                    <span className="shout text-3xl text-mango">{b.title}</span>
                    <span className="text-base leading-snug">{b.subtitle}</span>
                    <span className="mt-auto pt-1 font-bold underline decoration-mango decoration-2 underline-offset-4 group-hover:text-mango">{b.buttonText}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div id="catalogo-lista" className="mt-8" />
      {c.categories.length > 2 && (
      <div className="sticky top-0 z-20 bg-cream-light pt-[4.5rem]">
        <div className="mx-auto max-w-[1500px] border-b-[3px] border-night px-5 md:px-10">
          <div className="no-bar flex gap-6 overflow-x-auto md:gap-9" role="group" aria-label="Categorías">
            {c.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={c.category === cat.id}
                onClick={() => c.setCategory(cat.id)}
                className={`shout whitespace-nowrap border-b-[6px] pb-2 pt-3 text-3xl outline-offset-[-3px] md:text-4xl ${c.category === cat.id ? 'border-mango text-court' : 'border-transparent text-night/65 hover:text-night'}`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      )}

      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <div className="flex flex-wrap items-center gap-3 py-6">
          <label className="relative w-full sm:w-64">
            <span className="sr-only">Buscar</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input type="search" value={c.query} onChange={(e) => c.setQuery(e.target.value)} placeholder={c.perfumes ? 'Marca o perfume' : 'Marca, equipo o prenda'} className="field !pl-9 [&::-webkit-search-cancel-button]:hidden" />
          </label>
          <select aria-label={c.perfumes ? 'Tamaño' : 'Talle'} value={c.size} onChange={(e) => c.setSize(e.target.value)} className={select}>
            <option value="TODOS">{c.perfumes ? 'Todos los tamaños' : 'Todos los talles'}</option>
            {c.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Ordenar" value={c.sortBy} onChange={(e) => c.setSortBy(e.target.value as SortBy)} className={select}>
            <option value="featured">Destacadas primero</option>
            <option value="newest">Últimas en entrar</option>
            <option value="price_asc">Menor precio</option>
            <option value="price_desc">Mayor precio</option>
          </select>
          <label className="flex min-h-[2.75rem] cursor-pointer items-center gap-2 font-semibold">
            <input type="checkbox" checked={!c.onlyAvailable} onChange={(e) => c.setOnlyAvailable(!e.target.checked)} className="h-5 w-5 accent-court" />
            Mostrar {c.perfumes ? 'vendidos' : 'vendidas'}
          </label>
          <p className="ml-auto flex items-center gap-4 font-semibold" aria-live="polite">
            {filtered && (
              <button type="button" onClick={c.onReset} className="flex items-center gap-1 text-court underline underline-offset-4">
                <X className="h-4 w-4" /> Quitar filtros
              </button>
            )}
            {!c.loading && pieces(c.items.length, c.perfumes ? 'perfume' : 'prenda')}
          </p>
        </div>

        {c.loading ? (
          <p className="py-24 text-xl font-semibold">Cargando las pilchas…</p>
        ) : c.failed ? (
          <div className="flex min-h-[46svh] flex-col items-start justify-center gap-5 py-14">
            <p className="shout text-[clamp(3rem,7vw,6.5rem)] text-court">No pudimos cargar las pilchas</p>
            <p className="max-w-[46ch] text-xl">Revisá tu conexión y probá de nuevo.</p>
            <button type="button" onClick={c.onRetry} className="btn btn-blue">Probar de nuevo</button>
          </div>
        ) : c.items.length === 0 ? (
          <div className="flex min-h-[46svh] flex-col items-start justify-center gap-5 py-14">
            <p className="shout text-[clamp(3rem,7vw,6.5rem)] text-court">Hoy no hay {wanted}</p>
            <p className="max-w-[46ch] text-xl">Escribinos qué buscás{c.perfumes ? '' : ' y tu talle'}. Cuando entre algo así, te avisamos por WhatsApp.</p>
            <div className="flex flex-wrap gap-5">
              <a href={ask} target="_blank" rel="noopener noreferrer" className="btn btn-blue"><MessageCircle className="h-5 w-5" /> Pedir por WhatsApp</a>
              <button type="button" onClick={c.onReset} className="btn btn-line">Ver todo</button>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {c.items.map((p, i) => (
              <ProductCard key={p.id} product={p} large={i === 0 && c.items.length > 2} inCart={c.isInCart(p.id)} onOpen={c.onOpen} onAdd={c.onAdd} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
