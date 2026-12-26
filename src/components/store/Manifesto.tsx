import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

const STEPS = [
  ['Elegís', 'Mirá las fotos, la prenda en 3D y las medidas en centímetros. Comparalas con una prenda tuya.'],
  ['Coordinamos', 'El pedido nos llega por WhatsApp. Pagás el total o la señás con el 50%.'],
  ['Te llega', 'Retirás gratis en Olavarría o te la mandamos por Correo Argentino o Andreani.'],
];

export const Manifesto: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const dragonX = useTransform(scrollYProgress, [0, 0.55], ['-55%', '0%']);
  const textX = useTransform(scrollYProgress, [0, 0.55], ['22%', '0%']);
  const bagY = useTransform(scrollYProgress, [0.3, 1], [90, -90]);
  return (
    <section ref={ref} id="como-comprar" className="relative overflow-hidden bg-court py-24 md:py-40">
      <div className="mx-auto grid max-w-[1500px] items-center gap-8 px-5 md:grid-cols-[5fr_6fr] md:px-10">
        <motion.img style={{ x: dragonX }} src="/assets/cutouts/isotipo.webp" alt="El dragón de Cotizando Pilchas" loading="lazy" className="w-[86%] max-w-[620px]" />
        <motion.h2 style={{ x: textX }} className="shout text-[clamp(4rem,10.5vw,10.5rem)] text-mango">No es solo ropa, es tu identidad</motion.h2>
      </div>
      <div className="mx-auto mt-20 grid max-w-[1500px] gap-12 px-5 md:mt-32 md:grid-cols-[7fr_4fr] md:gap-20 md:px-10">
        <div>
          <h3 className="text-3xl font-extrabold md:text-4xl">Cómo comprar</h3>
          <ol className="mt-8">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[3.5rem_1fr] gap-x-4 border-t-2 border-court-line py-7 md:grid-cols-[5rem_15rem_1fr] md:items-baseline">
                <span className="shout text-5xl text-cream">{i + 1}</span>
                <span className="shout text-5xl text-mango">{t}</span>
                <span className="col-start-2 mt-3 max-w-[46ch] text-lg leading-snug md:col-start-3 md:mt-0">{d}</span>
              </li>
            ))}
          </ol>
        </div>
        <motion.figure style={{ y: bagY }} className="max-w-sm md:ml-auto">
          <img src="/assets/merch/BOLSA.jpeg" alt="Bolsa de tela blanca con el dragón de Cotizando Pilchas" loading="lazy" className="w-full rotate-2" />
          <figcaption className="mt-5 text-base text-cream">Tu prenda viaja en esta bolsa.</figcaption>
        </motion.figure>
      </div>
    </section>
  );
};
