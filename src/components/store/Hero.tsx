import React, { useCallback, useEffect, useRef } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react';
import { Garment3D } from '../../three/Garment3D';
import type { GarmentPose, GarmentStage } from '../../three/garment';
import { Product } from '../../types/product';
import { formatPriceArs } from '../../utils/formatters';
import { scrollToId } from '../../lib/scroll';

const HERO_MODEL = '/assets/3d/jordan-unc';
const ease = (t: number) => t * t * (3 - 2 * t);

type Key = { at: number } & GarmentPose;

/** Recorrido de la prenda mientras se scrollea: entera, bordado, espalda y ficha. */
function keys(wide: boolean): Key[] {
  const s = wide ? 1 : 0.74;
  return [
    { at: 0, rotY: -0.32, rotX: 0.04, x: 0, y: wide ? -0.03 : -0.05, scale: wide ? 0.98 : 0.56 },
    { at: 0.26, rotY: -0.16, rotX: 0, x: wide ? 1.12 : -0.42, y: wide ? -0.92 : -0.62, scale: wide ? 2.1 : 1.9 },
    { at: 0.38, rotY: 0.16, rotX: 0, x: wide ? 1.16 : -0.4, y: wide ? -0.98 : -0.64, scale: wide ? 2.2 : 2 },
    { at: 0.56, rotY: Math.PI - 0.35, rotX: 0.02, x: wide ? -0.72 : 0, y: wide ? 0 : 0.34, scale: s },
    { at: 0.68, rotY: Math.PI + 0.3, rotX: 0.02, x: wide ? -0.72 : 0, y: wide ? 0 : 0.34, scale: s },
    { at: 0.86, rotY: Math.PI * 2 - 0.4, rotX: 0.03, x: wide ? 0.78 : 0, y: wide ? 0 : 0.42, scale: wide ? 1 : 0.6 },
    { at: 1, rotY: Math.PI * 2 - 0.2, rotX: 0.03, x: wide ? 0.78 : 0, y: wide ? 0 : 0.42, scale: wide ? 1 : 0.6 },
  ];
}

function poseAt(p: number, wide: boolean): GarmentPose {
  const k = keys(wide);
  let i = 0;
  while (i < k.length - 2 && p > k[i + 1].at) i++;
  const [a, b] = [k[i], k[i + 1]];
  const t = ease(Math.min(1, Math.max(0, (p - a.at) / (b.at - a.at))));
  const mix = (n: keyof GarmentPose) => a[n] + (b[n] - a[n]) * t;
  return { rotY: mix('rotY'), rotX: mix('rotX'), x: mix('x'), y: mix('y'), scale: mix('scale') };
}

const Panel: React.FC<{ p: MotionValue<number>; range: number[]; className: string; children: React.ReactNode }> = ({ p, range, className, children }) => {
  const last = range.length === 2;
  const opacity = useTransform(p, range, last ? [0, 1] : [0, 1, 1, 0]);
  const y = useTransform(p, range, last ? [70, 0] : [70, 0, 0, -70]);
  const visibility = useTransform(opacity, (o) => (o < 0.02 ? 'hidden' : 'visible'));
  return (
    <motion.div style={{ opacity, y, visibility }} className={`pointer-events-none absolute z-20 px-5 md:px-0 ${className}`}>
      {children}
    </motion.div>
  );
};

interface HeroProps {
  product?: Product;
  inCart: boolean;
  onOpenProduct: (p: Product) => void;
  onAdd: (p: Product) => void;
}

export const Hero: React.FC<HeroProps> = ({ product, inCart, onOpenProduct, onAdd }) => {
  const ref = useRef<HTMLElement>(null);
  const stage = useRef<GarmentStage | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  const place = useCallback((v: number) => {
    const s = stage.current;
    if (!s) return;
    Object.assign(s.pose, poseAt(v, window.innerWidth >= 768));
    // Al volver a scrollear, el giro manual vuelve solo a la vuelta completa más cercana.
    s.drag += (Math.round(s.drag / (Math.PI * 2)) * Math.PI * 2 - s.drag) * 0.12;
  }, []);
  useMotionValueEvent(p, 'change', place);
  useEffect(() => {
    const fit = () => place(p.get());
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [p, place]);

  const onStage = useCallback(
    (s: GarmentStage | null) => {
      stage.current = s;
      if (!s) return;
      place(p.get());
      s.snap();
    },
    [p, place]
  );

  const x1 = useTransform(p, [0, 0.24], ['0%', '-75%']);
  const x2 = useTransform(p, [0, 0.24], ['0%', '75%']);
  const wordsOpacity = useTransform(p, [0.12, 0.25], [1, 0]);
  const introOpacity = useTransform(p, [0, 0.09], [1, 0]);
  const introVis = useTransform(introOpacity, (o) => (o < 0.02 ? 'hidden' : 'visible'));
  const court = useTransform(p, [0, 1], [0, -160]);
  const available = product?.status === 'disponible';

  return (
    <section ref={ref} id="inicio" className="relative h-[520vh] bg-court" aria-label="Prenda destacada">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.svg style={{ y: court }} className="absolute inset-x-0 -bottom-40 h-[130%] w-full" viewBox="0 0 1600 1100" preserveAspectRatio="xMidYMax slice" fill="none" stroke="#1f47b8" strokeWidth="5" aria-hidden="true">
          <circle cx="800" cy="560" r="330" />
          <circle cx="800" cy="560" r="96" />
          <path d="M-50 560H1700M560 1100V900a240 240 0 0 1 480 0v200" />
        </motion.svg>

        <motion.h1 style={{ opacity: wordsOpacity }} className="shout absolute inset-0 flex flex-col justify-start pt-[13svh] text-center md:justify-center md:pb-[6svh] md:pt-0 text-[min(33vw,47svh)] text-mango">
          <motion.span style={{ x: x1 }} className="block md:-translate-x-[4vw]">Prendas</motion.span>
          <motion.span style={{ x: x2 }} className="block md:translate-x-[4vw]">únicas</motion.span>
        </motion.h1>

        <Garment3D base={HERO_MODEL} alt="Musculosa Jordan blanca y celeste en 3D. Arrastrá para girarla." className="z-10 !absolute inset-0" onStage={onStage} />

        <motion.div style={{ opacity: introOpacity, visibility: introVis }} className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-start gap-4 px-5 pb-7 md:flex-row md:items-end md:justify-between md:px-10 md:pb-10">
          <p className="max-w-[34ch] text-lg font-medium leading-snug md:text-xl">
            Ropa original y vintage, elegida de a una. Básquet, New York y calle, desde Olavarría a todo el país.
          </p>
          <div className="pointer-events-auto flex flex-col items-start gap-3 md:items-end">
            <button type="button" className="btn" onClick={() => scrollToId('catalogo')}>Ver las pilchas</button>
            <span className="text-sm text-cream">Arrastrá la prenda para girarla</span>
          </div>
        </motion.div>

        <Panel p={p} range={[0.2, 0.27, 0.38, 0.45]} className="bottom-0 left-0 w-full bg-court pb-[7svh] pt-7 md:bottom-auto md:w-auto md:bg-transparent md:py-0 md:left-[6vw] md:top-[24svh] md:max-w-[38vw]">
          <h2 className="shout text-[clamp(3.6rem,8.6vw,8.8rem)] text-mango">Bordado, no estampado</h2>
          <p className="mt-4 max-w-[36ch] text-lg font-medium leading-snug md:text-xl">
            El logo está cosido sobre malla pesada. No se cuartea ni se despega con los lavados.
          </p>
        </Panel>

        <Panel p={p} range={[0.48, 0.56, 0.67, 0.74]} className="bottom-[7svh] left-0 md:bottom-auto md:left-auto md:right-[6vw] md:top-[26svh] md:max-w-[38vw]">
          <h2 className="shout text-[clamp(3.6rem,8.6vw,8.8rem)] text-mango">Hay una sola</h2>
          <p className="mt-4 max-w-[36ch] text-lg font-medium leading-snug md:text-xl">
            No reponemos talles ni repetimos modelos. El que la compra se lleva la única que hay.
          </p>
        </Panel>

        {product && (
          <Panel p={p} range={[0.78, 0.87]} className="bottom-[4svh] left-0 w-full md:bottom-auto md:left-[6vw] md:top-[20svh] md:w-auto md:max-w-[40vw]">
            <h2 className="shout text-[clamp(2.5rem,5.6vw,5.6rem)]">{product.title}</h2>
            <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
              {[
                ['Talle', product.size],
                ['Sisa a sisa', product.measurements.chestWidthCm && `${product.measurements.chestWidthCm} cm`],
                ['Largo', product.measurements.totalLengthCm && `${product.measurements.totalLengthCm} cm`],
              ].map(([k, v]) =>
                v ? (
                  <div key={k as string}>
                    <dt className="text-sm text-cream">{k}</dt>
                    <dd className="shout text-4xl text-mango">{v}</dd>
                  </div>
                ) : null
              )}
            </dl>
            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
              <span className="shout text-5xl">{formatPriceArs(product.priceArs)}</span>
              {available ? (
                <button type="button" className="btn" disabled={inCart} onClick={() => onAdd(product)}>
                  {inCart ? 'Ya está en tu carrito' : 'Agregar al carrito'}
                </button>
              ) : (
                <span className="font-bold text-cream">{product.status === 'vendido' ? 'Vendida' : 'Reservada'}</span>
              )}
              <button type="button" className="font-bold underline decoration-mango decoration-2 underline-offset-4 hover:text-mango" onClick={() => onOpenProduct(product)}>
                Ver fotos y detalles
              </button>
            </div>
          </Panel>
        )}
      </div>
    </section>
  );
};
