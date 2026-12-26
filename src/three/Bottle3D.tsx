import React, { useEffect, useRef, useState } from 'react';
import type { BottleStage } from './bottleStage';
import type { PerfumeModel } from './bottles';
import { prefersReducedMotion } from '../lib/scroll';

interface Bottle3DProps {
  kind: PerfumeModel;
  alt: string;
  className?: string;
  /** Nombre gigante detrás del vidrio. */
  word?: boolean;
  spin?: number;
  onStage?: (s: BottleStage | null) => void;
}

/** Visor del frasco. Sin WebGL queda la foto. */
export const Bottle3D: React.FC<Bottle3DProps> = ({ kind, alt, className = '', word = false, spin = 0, onStage }) => {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<BottleStage | null>(null);
  const cb = useRef(onStage);
  cb.current = onStage;
  const [ready, setReady] = useState(false);
  const last = useRef<number | null>(null);
  const [near, setNear] = useState(false);

  // Hay varios frascos en la página: solo ocupan placa de video los que están cerca.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '60% 0px' });
    io.observe(host.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let alive = true;
    let stop: (() => void) | undefined;
    import('./bottleStage')
      .then(({ mountBottle }) => mountBottle(host.current!, kind, word))
      .then((m) => {
        if (!alive) return m.dispose();
        stop = m.dispose;
        stage.current = m.stage;
        m.stage.spin = prefersReducedMotion() ? 0 : spin;
        cb.current?.(m.stage);
        setReady(true);
      })
      .catch((e) => console.warn('Sin 3D en este dispositivo:', e));
    return () => {
      alive = false;
      cb.current?.(null);
      stage.current = null;
      setReady(false);
      stop?.();
    };
  }, [near, kind, word, spin]);

  const end = () => (last.current = null);
  return (
    <div
      role="img"
      aria-label={alt}
      className={`cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing ${className}`}
      onPointerDown={(e) => {
        last.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
        if (stage.current) stage.current.spin = 0;
      }}
      onPointerMove={(e) => {
        if (last.current === null || !stage.current) return;
        stage.current.drag += (e.clientX - last.current) * 0.009;
        last.current = e.clientX;
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {!ready && <img src={`/assets/products/perfumes/${kind}.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain" />}
      <div ref={host} className={`absolute inset-0 transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
};
