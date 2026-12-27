import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { prefersReducedMotion, scrollToId } from '../../lib/scroll';

const COPY = {
  // La cámara va pegada a la rueda, la tabla hace un flip y queda mostrando la gráfica.
  skate: { film: 'calle', label: 'Skate', title: 'New York en la vereda', text: 'Buzos, gorras y zapas para andar en tabla o caminando.', img: '/assets/escenas/skate.webp' },
  // La pelota viene girando y el bate la saca del estadio.
  beisbol: { film: 'diamante', label: 'Béisbol', title: 'La sacó del estadio', text: 'Casacas, gorras y camperas de béisbol para usar todos los días.', img: '/assets/escenas/beisbol.webp' },
  // El disco corre por el hielo y termina en la red.
  hockey: { film: 'hielo', label: 'Hockey', title: 'Directo a la red', text: 'Camisetas anchas y buzos de hockey sobre hielo, para la calle.', img: '/assets/escenas/hockey.webp' },
} as const;
export type FilmWorld = keyof typeof COPY;
export const filmOf = (w: FilmWorld) => COPY[w].film;

/** Portada con película 3D: al terminar queda la última toma detrás del título. */
export const FilmHero: React.FC<{ world: FilmWorld; short: boolean; onSeen: () => void }> = ({ world, short, onSeen }) => {
  const c = COPY[world];
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [landed, setLanded] = useState(false);
  const first = useRef({ short, onSeen });

  useEffect(() => {
    let alive = true;
    let stop: (() => void) | undefined;
    const settle = () => alive && setLanded(true);
    import('../../three/play')
      .then(({ playFilm }) => {
        if (!alive || !host.current) return;
        const still = prefersReducedMotion();
        stop = playFilm(host.current, {
          name: COPY[world].film,
          short: first.current.short,
          still,
          hold: true,
          onReady: () => {
            setReady(true);
            first.current.onSeen();
            if (still) settle();
          },
          onEnd: settle,
          onError: (e) => {
            console.warn('Sin 3D en este dispositivo:', e);
            settle();
          },
        });
      })
      .catch(settle);
    return () => {
      alive = false;
      stop?.();
    };
  }, [world]);

  return (
    <section id="inicio" aria-label={c.label} className="relative h-[100svh] overflow-hidden bg-night">
      {!ready && landed && <img src={c.img} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div ref={host} className={`absolute inset-0 transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`} />
      <motion.div
        initial={false}
        animate={landed ? { opacity: 1, x: 0 } : { opacity: 0, x: -60 }}
        transition={{ duration: 0.5, ease: [0.2, 0.9, 0.3, 1] }}
        className="absolute bottom-20 left-0 z-10 max-w-[min(100%,40rem)] bg-night px-5 pb-6 pt-7 md:bottom-28 md:px-10 md:pb-9 md:pt-10"
      >
        <h1 className="shout text-[clamp(3.6rem,8vw,8.4rem)] text-mango">{c.title}</h1>
        <p className="mt-4 max-w-[36ch] text-lg font-medium leading-snug md:text-xl">{c.text}</p>
        <button type="button" className="btn mt-5" onClick={() => scrollToId('catalogo')}>Ver las pilchas</button>
      </motion.div>
    </section>
  );
};
