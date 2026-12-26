import React from 'react';

const COPY = {
  basquet: { title: 'Terminó el partido', text: 'Ducha, camisa y dos toques de perfume. Lo que sigue a la cancha también se elige.', button: 'Cambiarse y perfumarse', img: '/assets/anime/traje.webp', bg: 'bg-court' },
  skate: { title: 'Dejá la tabla', text: 'Bajás del skate, te cambiás la remera y salís. El perfume es lo que queda cuando ya te fuiste.', button: 'Cambiarse y perfumarse', img: '/assets/anime/street.webp', bg: 'bg-[#8f2f0b]' },
};

/** Puerta de cada mundo de ropa hacia los perfumes. */
export const PerfumeBridge: React.FC<{ from: 'basquet' | 'skate'; onGo: () => void }> = ({ from, onGo }) => {
  const c = COPY[from];
  return (
    <section aria-label="Perfumes" className={`relative z-10 grid overflow-hidden ${c.bg} md:grid-cols-2`}>
      <img src={c.img} alt="El personaje cambiado para salir, con el perfume en la mano" loading="lazy" className="h-[62svh] w-full object-cover md:h-full md:min-h-[80svh]" />
      <div className="flex flex-col items-start justify-center px-5 py-14 md:px-14">
        <h2 className="shout text-[clamp(4rem,9vw,9.5rem)] text-mango">{c.title}</h2>
        <p className="mt-6 max-w-[38ch] text-xl font-medium leading-snug">{c.text}</p>
        <button type="button" className="btn mt-8" onClick={onGo}>{c.button}</button>
      </div>
    </section>
  );
};
