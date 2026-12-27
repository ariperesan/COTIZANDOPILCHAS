import React from 'react';
import { World } from '../../types/product';

const COPY = {
  basquet: { title: 'Terminó el partido', text: 'Ducha, camisa y dos toques de perfume. Lo que sigue a la cancha también se elige.', button: 'Ver los perfumes', img: '/assets/personajes/jugador-perfume.webp', at: '61% 50%', alt: 'El jugador, ya de traje, perfumándose en el vestuario', bg: 'bg-court' },
  beisbol: { title: 'Se terminó la novena', text: 'Colgás la casaca, te cambiás y salís. Falta un solo detalle.', button: 'Ver los perfumes', img: '/assets/products/perfumes/elite.webp', at: '50% 50%', alt: 'Frasco de Armaf Club de Nuit Elite', bg: 'bg-court' },
  hockey: { title: 'Afuera del hielo', text: 'Guardás los patines y te ponés un buzo seco. El perfume va al final.', button: 'Ver los perfumes', img: '/assets/products/perfumes/invictus.webp', at: '50% 50%', alt: 'Frasco de Invictus', bg: 'bg-court' },
  skate: { title: 'Dejá la tabla', text: 'Bajás del skate, te cambiás la remera y salís. El perfume es lo que queda cuando ya te fuiste.', button: 'Ver los perfumes', img: '/assets/personajes/skater-perfume.webp', at: '58% 50%', alt: 'El skater, con campera de cuero, perfumándose en la calle de noche', bg: 'bg-[#8f2f0b]' },
};

/** Puerta de cada mundo de ropa hacia los perfumes. */
export const PerfumeBridge: React.FC<{ from: Exclude<World, 'perfumes'>; onGo: () => void }> = ({ from, onGo }) => {
  const c = COPY[from];
  return (
    <section aria-label="Perfumes" className={`relative z-10 grid overflow-hidden ${c.bg} md:grid-cols-2`}>
      <img src={c.img} alt={c.alt} loading="lazy" style={{ objectPosition: c.at }} className="h-[62svh] w-full object-cover md:h-full md:min-h-[80svh]" />
      <div className="flex flex-col items-start justify-center px-5 py-14 md:px-14">
        <h2 className="shout text-[clamp(4rem,9vw,9.5rem)] text-mango">{c.title}</h2>
        <p className="mt-6 max-w-[38ch] text-xl font-medium leading-snug">{c.text}</p>
        <button type="button" className="btn mt-8" onClick={onGo}>{c.button}</button>
      </div>
    </section>
  );
};
