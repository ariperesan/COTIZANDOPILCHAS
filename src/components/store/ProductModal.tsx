import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Link2, MessageCircle } from 'lucide-react';
import { Product } from '../../types/product';
import { formatPriceArs, priceLabel } from '../../utils/formatters';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { generateSingleProductWhatsAppUrl } from '../../utils/whatsapp';
import { CloseButton, Overlay } from '../ui/Overlay';
import { Garment3D } from '../../three/Garment3D';
import { ContentStudio } from '../../three/ContentStudio';
import { Bottle3D } from '../../three/Bottle3D';
import { PerfumeClip } from '../../three/PerfumeClip';
import { bottleFor, modelFor } from '../../three/models';
import type { GarmentStage } from '../../three/garment';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAdd: (p: Product) => void;
  onPerfumes: () => void;
  onShowToast: (msg: string) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({ product, onClose, ...rest }) => (
  <Overlay open={!!product} onClose={onClose} label={product?.title ?? 'Prenda'} from="bottom" className="h-[100svh] w-full md:h-[95svh]">
    {product && <Detail key={product.id} product={product} onClose={onClose} {...rest} />}
  </Overlay>
);

const Detail: React.FC<ProductModalProps & { product: Product }> = ({ product, onClose, onAdd, onPerfumes, onShowToast }) => {
  const { cart } = useCart();
  const { isAdminLoggedIn } = useAuth();
  const model = modelFor(product.sku);
  const bottle = bottleFor(product.sku);
  const perfume = product.category === 'PERFUMES';
  const [view, setView] = useState<number>(model || bottle ? -1 : 0); // -1 es el 3D
  const [stage, setStage] = useState<GarmentStage | null>(null);
  const first = model || bottle ? -1 : 0;
  const total = product.images.length;
  const inCart = cart.some((i) => i.product.id === product.id);
  const m = product.measurements;

  useEffect(() => {
    if (!stage) return;
    stage.pose.scale = 0.95;
    stage.snap();
  }, [stage]);

  const step = (d: number) => setView((v) => (v + d > total - 1 ? first : v + d < first ? total - 1 : v + d));
  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/?prenda=${encodeURIComponent(product.sku)}`);
      onShowToast('Enlace copiado');
    } catch {
      onShowToast('No se pudo copiar el enlace. Copialo desde la barra del navegador.');
    }
  };

  const specs = [
    [perfume ? 'Tamaño' : 'Talle', product.size],
    ['Estado', product.condition ?? ''],
    ['Sisa a sisa', m.chestWidthCm ? `${m.chestWidthCm} cm` : ''],
    ['Largo', m.totalLengthCm ? `${m.totalLengthCm} cm` : ''],
    ['Manga', m.sleeveLengthCm ? `${m.sleeveLengthCm} cm` : ''],
    ['Cintura', m.waistCm ? `${m.waistCm} cm` : ''],
    ['Calzado', [m.footwearAr, m.footwearUs].filter(Boolean).join(' / ')],
    ['Plantilla', m.footwearCm ? `${m.footwearCm} cm` : ''],
    ['Época', product.era ?? ''],
  ].filter(([, v]) => v);

  return (
    <div className="grid min-h-full grid-cols-[minmax(0,1fr)] md:grid-cols-[1.15fr_1fr]">
      <CloseButton onClick={onClose} className="fixed right-3 top-3 z-20 md:absolute md:right-4 md:top-4" />

      <div className="flex flex-col bg-court md:sticky md:top-0 md:h-[95svh]">
        <div className="relative h-[62svh] overflow-hidden md:h-auto md:flex-1">
          {view === -1 && bottle ? (
            <Bottle3D kind={bottle} alt={`${product.title} en 3D. Arrastrá para girarlo.`} spin={0.4} className="h-full" />
          ) : view === -1 && model ? (
            <>
              <Garment3D base={model} alt={`${product.title} en 3D. Arrastrá para girarla.`} spin={0.45} className="h-full" onStage={setStage} />
              <p className="pointer-events-none absolute bottom-4 left-5 font-semibold text-cream">Arrastrá para girarla</p>
            </>
          ) : (
            <img src={product.images[view] || '/assets/cutouts/isotipo.webp'} alt={`${product.title}, foto ${view + 1} de ${total}`} className="h-full w-full object-contain" />
          )}
          {total - first > 1 && (
            <div className="absolute bottom-3 right-3 flex gap-1">
              <button type="button" aria-label="Anterior" onClick={() => step(-1)} className="grid h-11 w-11 place-items-center bg-night text-white hover:bg-mango hover:text-night"><ChevronLeft /></button>
              <button type="button" aria-label="Siguiente" onClick={() => step(1)} className="grid h-11 w-11 place-items-center bg-night text-white hover:bg-mango hover:text-night"><ChevronRight /></button>
            </div>
          )}
        </div>
        <div className="no-bar flex shrink-0 gap-2 overflow-x-auto p-3">
          {(model || bottle) && (
            <button type="button" aria-pressed={view === -1} onClick={() => setView(-1)} className={`shout h-16 w-16 shrink-0 text-3xl ${view === -1 ? 'bg-mango text-night' : 'bg-night text-white'}`}>3D</button>
          )}
          {product.images.map((src, i) => (
            <button key={src + i} type="button" aria-label={`Foto ${i + 1}`} aria-pressed={view === i} onClick={() => setView(i)} className={`h-16 w-16 shrink-0 border-4 ${view === i ? 'border-mango' : 'border-transparent opacity-75 hover:opacity-100'}`}>
              <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-7 px-5 pb-12 pt-8 md:px-12 md:pt-20">
        <div>
          <p className="text-lg font-bold text-court">{product.brand}</p>
          <h2 className="shout mt-2 text-[clamp(2.8rem,4.6vw,4.8rem)]">{product.title}</h2>
          <p className="mt-5 flex items-baseline gap-4">
            <span className="shout text-6xl text-court">{priceLabel(product)}</span>
            {product.originalPriceArs && product.originalPriceArs > product.priceArs && <s className="text-lg text-night/70">{formatPriceArs(product.originalPriceArs)}</s>}
          </p>
        </div>

        {product.status === 'disponible' && product.priceArs <= 0 ? (
          <a className="btn !min-h-[3.4rem] self-start !px-9" href={generateSingleProductWhatsAppUrl(product)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-5 w-5" /> Preguntar por WhatsApp</a>
        ) : product.status === 'disponible' ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <button type="button" className="btn !min-h-[3.4rem] !px-9" disabled={inCart} onClick={() => onAdd(product)}>{inCart ? 'Ya está en tu carrito' : 'Agregar al carrito'}</button>
            <a className="flex items-center gap-2 py-2 font-bold underline decoration-mango decoration-[3px] underline-offset-4 hover:text-flame" href={generateSingleProductWhatsAppUrl(product, 'reserva')} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-5 w-5" /> Señarla con el 50%
            </a>
          </div>
        ) : (
          <div className="bg-cream p-5">
            <p className="text-xl font-extrabold">{perfume ? (product.status === 'vendido' ? 'Este perfume ya se vendió' : 'Este perfume está reservado') : product.status === 'vendido' ? 'Esta prenda ya se vendió' : 'Esta prenda está reservada'}</p>
            <a className="mt-2 inline-flex items-center gap-2 py-2 font-bold underline underline-offset-4" href={generateSingleProductWhatsAppUrl(product, 'compra')} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-5 w-5" /> Preguntar por {perfume ? 'otro' : 'una parecida'}</a>
          </div>
        )}

        <p className="max-w-[62ch] text-lg leading-relaxed">{product.description}</p>

        <dl className="border-t-[3px] border-night">
          {specs.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8rem_1fr] border-b border-night/25 py-2.5 text-lg">
              <dt>{k}</dt>
              <dd className="font-bold">{v}</dd>
            </div>
          ))}
        </dl>

        {product.highlights.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-lg marker:text-flame">
            {product.highlights.map((h) => <li key={h}>{h}</li>)}
          </ul>
        )}

        {bottle && <p className="text-base">El frasco en 3D es un modelo de referencia. Pedí fotos reales por WhatsApp.</p>}

        {!perfume && (
          <button type="button" onClick={onPerfumes} className="group flex items-center justify-between gap-4 bg-court p-5 text-left text-white">
            <span>
              <span className="shout block text-4xl text-mango">Falta el perfume</span>
              <span className="mt-2 block text-lg font-medium">Mirá con qué salir después de la cancha o de la tabla.</span>
            </span>
            <span className="shrink-0 font-bold underline decoration-mango decoration-[3px] underline-offset-4 group-hover:text-mango">Ver perfumes</span>
          </button>
        )}

        <button type="button" onClick={share} className="flex items-center gap-2 self-start py-2 font-bold text-court underline underline-offset-4"><Link2 className="h-5 w-5" /> Copiar enlace</button>

        {isAdminLoggedIn && bottle && <PerfumeClip kind={bottle} product={product} onShowToast={onShowToast} />}
        {isAdminLoggedIn && stage && view === -1 && <ContentStudio stage={stage} product={product} onShowToast={onShowToast} />}
      </div>
    </div>
  );
};
