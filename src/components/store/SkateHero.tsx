import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { prefersReducedMotion, scrollToId } from '../../lib/scroll';

/** Portada de skate. Animé: el personaje entra con un flip. Real: la cámara va pegada a la rueda. */
export const SkateHero: React.FC<{ short: boolean; onSeen: () => void; real: boolean }> = ({ short, onSeen, real }) => {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [landed, setLanded] = useState(false);
  const first = useRef({ short, onSeen, real });

  useEffect(() => {
    let alive = true;
    let stop: (() => void) | undefined;
    const settle = () => alive && setLanded(true);
    import('../../three/anime/play')
      .then(({ playFilm }) => {
        if (!alive || !host.current) return;
        const still = prefersReducedMotion();
        stop = playFilm(host.current, {
          name: first.current.real ? 'real-skate' : 'flip',
          short: first.current.short,
          still,
          hold: true,
          base: '',
          heroPose: () => ({ rotX: 0, rotY: 0, x: 0, y: 0, scale: 1 }),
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
  }, []);

  return (
    <section id="inicio" aria-label="Skate" className="relative h-[100svh] overflow-hidden bg-[#c9430f]">
      {!ready && landed && <img src="/assets/anime/skate.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div ref={host} className={`absolute inset-0 transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`} />
      <motion.div
        initial={false}
        animate={landed ? { opacity: 1, x: 0 } : { opacity: 0, x: -60 }}
        transition={{ duration: 0.5, ease: [0.2, 0.9, 0.3, 1] }}
        className="absolute bottom-20 left-0 z-10 max-w-[min(100%,40rem)] bg-night px-5 pb-6 pt-7 md:bottom-28 md:px-10 md:pb-9 md:pt-10"
      >
        <h1 className="shout text-[clamp(3.6rem,8vw,8.4rem)] text-mango">New York en la vereda</h1>
        <p className="mt-4 max-w-[36ch] text-lg font-medium leading-snug md:text-xl">Buzos, gorras y zapas para andar en tabla o caminando.</p>
        <button type="button" className="btn mt-5" onClick={() => scrollToId('catalogo')}>Ver las pilchas</button>
      </motion.div>
    </section>
  );
};
