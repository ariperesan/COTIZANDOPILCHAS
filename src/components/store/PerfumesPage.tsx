import React, { useCallback, useEffect, useRef } from 'react';
import { useMotionValueEvent, useScroll } from 'motion/react';
import { MessageCircle } from 'lucide-react';
import { Bottle3D } from '../../three/Bottle3D';
import type { BottleStage } from '../../three/bottleStage';
import type { PerfumeModel } from '../../three/bottles';
import { BOTTLE_LOOK } from '../../three/bottles';
import { bottleFor } from '../../three/models';
import { Product, World } from '../../types/product';
import { priceLabel } from '../../utils/formatters';
import { generateSingleProductWhatsAppUrl, OFFICIAL_WHATSAPP_PHONE } from '../../utils/whatsapp';
import { prefersReducedMotion } from '../../lib/scroll';

interface PerfumesPageProps {
  products: Product[];
  /** De dónde viene la persona: decide qué frasco ve primero. */
  from: World;
  isInCart: (id: string) => boolean;
  onOpen: (p: Product) => void;
  onAdd: (p: Product) => void;
  onWorld: (w: World) => void;
}

const LINK: Record<PerfumeModel, { world: World; line: string; button: string }> = {
  invictus: { world: 'basquet', line: 'Para el que viene de la cancha.', button: 'Ver la ropa de básquet' },
  sauvage: { world: 'skate', line: 'Para el que viene de la calle.', button: 'Ver la ropa de skate' },
  fahad: { world: 'basquet', line: 'Va con una musculosa clara.', button: 'Ver la ropa de básquet' },
  fearless: { world: 'skate', line: 'Va con un buzo y la noche.', button: 'Ver la ropa de skate' },
  fuego: { world: 'basquet', line: 'Para cuando se pone picante.', button: 'Ver la ropa de básquet' },
  elite: { world: 'skate', line: 'Para andar de día.', button: 'Ver la ropa de skate' },
  ruby: { world: 'basquet', line: 'Va con una camiseta roja.', button: 'Ver la ropa de básquet' },
  melancholia: { world: 'skate', line: 'Va con todo negro.', button: 'Ver la ropa de skate' },
};

const smooth = (t: number) => t * t * (3 - 2 * t);
const part = (v: number, a: number, b: number) => smooth(Math.min(1, Math.max(0, (v - a) / (b - a))));

const Scene: React.FC<Omit<PerfumesPageProps, 'products' | 'from'> & { product: Product; kind: PerfumeModel; first: boolean }> = ({ product, kind, first, isInCart, onOpen, onAdd, onWorld }) => {
  const ref = useRef<HTMLElement>(null);
  const stage = useRef<BottleStage | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const place = useCallback((v: number) => {
    const s = stage.current;
    if (!s) return;
    const wide = window.innerWidth >= 768;
    const lift = part(v, 0.35, 0.6) * (1 - part(v, 0.85, 1));
    Object.assign(s.view, { rotY: -0.42 + part(v, 0, 1) * Math.PI * 2, lift, x: 0, y: (wide ? 0.04 : 0.13) - lift * 0.05, size: (wide ? 0.6 : 0.46) - lift * 0.06 });
  }, []);
  useMotionValueEvent(p, 'change', place);
  useEffect(() => {
    const fit = () => place(p.get());
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [p, place]);
  const onStage = useCallback((s: BottleStage | null) => {
    stage.current = s;
    if (!s) return;
    place(prefersReducedMotion() ? 0 : p.get());
    s.snap();
  }, [p, place]);

  const { dark, bg } = BOTTLE_LOOK[kind];
  const Title = first ? 'h1' : 'h2';
  const link = LINK[kind];
  const buyable = product.status === 'disponible' && product.priceArs > 0;
  return (
    <section ref={ref} aria-label={product.title} className={`relative h-[170vh] ${dark ? 'text-white' : 'on-light text-night'}`} style={{ backgroundColor: bg }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <Bottle3D kind={kind} word alt={`Frasco de ${product.title} en 3D. Arrastrá para girarlo.`} className="absolute inset-0" onStage={onStage} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-4 px-5 pb-20 md:flex-row md:items-end md:justify-between md:px-10 md:pb-24">
          <div className="max-w-md">
            <Title className="text-3xl font-extrabold leading-tight md:text-4xl">{product.title}</Title>
            <p className="mt-2 hidden text-lg font-medium leading-snug sm:block">{product.description}</p>
            <button type="button" onClick={() => onWorld(link.world)} className="pointer-events-auto mt-2 py-1 text-left font-bold">
              {link.line} <span className="underline decoration-mango decoration-[3px] underline-offset-4">{link.button}</span>
            </button>
          </div>
          <div className="pointer-events-auto flex flex-wrap items-center gap-x-6 gap-y-3 md:justify-end">
            {product.priceArs > 0 && <span className="shout text-5xl">{priceLabel(product)}</span>}
            {product.status !== 'disponible' ? (
              <span className="text-lg font-extrabold">{product.status === 'vendido' ? 'Vendido' : 'Reservado'}</span>
            ) : buyable ? (
              <button type="button" className="btn" disabled={isInCart(product.id)} onClick={() => onAdd(product)}>{isInCart(product.id) ? 'Ya está en tu carrito' : 'Agregar al carrito'}</button>
            ) : (
              <a className="btn" href={generateSingleProductWhatsAppUrl(product)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-5 w-5" /> Consultar el precio</a>
            )}
            <button type="button" onClick={() => onOpen(product)} className="py-2 font-bold underline decoration-mango decoration-[3px] underline-offset-4">Ver detalles</button>
          </div>
        </div>
      </div>
    </section>
  );
};

/** Se alternan marcas y fondos claros y oscuros. */
const REST: PerfumeModel[] = ['fuego', 'fahad', 'melancholia', 'elite', 'fearless', 'ruby'];

export const PerfumesPage: React.FC<PerfumesPageProps> = ({ products, from, ...rest }) => {
  const order: PerfumeModel[] = from === 'skate' ? ['sauvage', ...REST, 'invictus'] : ['invictus', ...REST, 'sauvage'];
  const scenes = order.flatMap((kind) => products.filter((p) => bottleFor(p.sku) === kind).map((product) => ({ kind, product })));
  const ask = `https://wa.me/${OFFICIAL_WHATSAPP_PHONE}?text=${encodeURIComponent('¡Hola Cotizando Pilchas! Busco un perfume que no vi en la página. ¿Lo consiguen?')}`;
  return (
    <>
      <div id="inicio">
        {scenes.length === 0 && <h1 className="shout bg-night px-5 pb-16 pt-32 text-[clamp(4rem,12vw,11rem)] text-mango md:px-10">Perfumes</h1>}
        {scenes.map(({ kind, product }, i) => <Scene key={product.id} kind={kind} product={product} first={i === 0} {...rest} />)}
      </div>
      <section aria-label="Pedir otro perfume" className="on-mango relative z-10 bg-mango px-5 py-20 text-night md:px-10 md:py-28">
        <h2 className="shout text-[clamp(4rem,12vw,11rem)]">¿Buscás otro?</h2>
        <div className="mt-6 flex flex-col items-start gap-6 md:flex-row md:items-end md:justify-between">
          <p className="max-w-[46ch] text-xl font-medium leading-snug">Árabe o de diseñador: decinos cuál querés y te contestamos si lo conseguimos y a cuánto.</p>
          <a className="btn btn-blue" href={ask} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-5 w-5" /> Preguntar por WhatsApp</a>
        </div>
      </section>
    </>
  );
};
