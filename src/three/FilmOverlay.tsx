import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { lockScroll } from '../lib/scroll';
import { isWide, poseAt } from '../lib/heroPose';
import type { FilmName } from './anime/films';

export const HERO_MODEL = '/assets/3d/jordan-unc';

export interface Playing {
  name: FilmName;
  short: boolean;
}

interface FilmOverlayProps {
  film: Playing | null;
  onReveal: () => void;
  /** La película terminó, se salteó o no se pudo mostrar. */
  onDone: () => void;
}

const Screen: React.FC<Omit<FilmOverlayProps, 'film'> & { film: Playing }> = ({ film, onReveal, onDone }) => {
  const host = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const cbs = useRef({ onReveal, onDone });
  cbs.current = { onReveal, onDone };
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unlock = lockScroll();
    const before = document.activeElement as HTMLElement | null;
    skip.current?.focus({ preventScroll: true });
    let alive = true;
    let stop: (() => void) | undefined;
    const done = () => alive && cbs.current.onDone();
    // Con mala conexión no se deja a nadie esperando la película.
    const late = setTimeout(done, 9000);
    import('./anime/play')
      .then(({ playFilm }) => {
        if (!alive || !host.current) return;
        stop = playFilm(host.current, {
          name: film.name,
          short: film.short,
          base: HERO_MODEL,
          heroPose: () => poseAt(0, isWide()),
          onReady: () => {
            clearTimeout(late);
            setReady(true);
          },
          onReveal: () => cbs.current.onReveal(),
          onEnd: done,
          onError: (e) => {
            console.warn('Sin película en este dispositivo:', e);
            done();
          },
        });
      })
      .catch(done);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') done();
      if (e.key === 'Tab') {
        e.preventDefault();
        skip.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      alive = false;
      clearTimeout(late);
      document.removeEventListener('keydown', onKey);
      stop?.();
      unlock();
      before?.focus({ preventScroll: true });
    };
  }, [film]);

  const toPerfume = film.name.startsWith('perfume');
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={toPerfume ? 'Animación: el personaje se cambia y se perfuma' : 'Animación: una volcada con la musculosa puesta'}
      className="fixed inset-0 z-[70] overflow-hidden"
      exit={{ opacity: 0 }}
      transition={{ duration: toPerfume ? 0.9 : 0.3 }}
    >
      {!ready && (
        <div className={`absolute inset-0 grid place-items-center ${toPerfume ? 'bg-night/80' : 'bg-court'}`}>
          <img src="/assets/cutouts/logotipo.webp" alt="" className="w-56 animate-pulse" />
        </div>
      )}
      <div ref={host} className={`absolute inset-0 ${ready ? '' : 'opacity-0'}`} />
      <button ref={skip} type="button" onClick={onDone} className="absolute bottom-5 right-5 flex h-12 items-center bg-night px-5 font-bold text-white hover:bg-mango hover:text-night">
        Saltar
      </button>
    </motion.div>
  );
};

export const FilmOverlay: React.FC<FilmOverlayProps> = ({ film, ...rest }) => (
  <AnimatePresence>{film && <Screen key={film.name} film={film} {...rest} />}</AnimatePresence>
);
