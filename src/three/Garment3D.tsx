import React, { useEffect, useRef, useState } from 'react';
import type { GarmentStage } from './garment';
import { prefersReducedMotion } from '../lib/scroll';

interface Garment3DProps {
  base: string;
  alt: string;
  className?: string;
  spin?: number;
  paused?: boolean;
  onStage?: (stage: GarmentStage | null) => void;
}

/** Visor de la prenda. Three.js se descarga aparte y, si no hay WebGL, queda la foto recortada. */
export const Garment3D: React.FC<Garment3DProps> = ({ base, alt, className = '', spin = 0, paused = false, onStage }) => {
  const host = useRef<HTMLDivElement>(null);
  const stageRef = useRef<GarmentStage | null>(null);
  const cb = useRef(onStage);
  cb.current = onStage;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    let stage: GarmentStage | null = null;
    import('./garment')
      .then(({ GarmentStage }) => {
        if (!alive || !host.current) return;
        stage = new GarmentStage(host.current, base, {
          reducedMotion: prefersReducedMotion(),
          onReady: () => setReady(true),
          onError: (e) => console.warn('Visor 3D:', e),
        });
        stage.autoSpin = prefersReducedMotion() ? 0 : spin;
        stageRef.current = stage;
        cb.current?.(stage);
      })
      .catch((e) => console.warn('Sin 3D en este dispositivo:', e));
    return () => {
      alive = false;
      cb.current?.(null);
      stage?.dispose();
      stageRef.current = null;
    };
  }, [base, spin]);

  useEffect(() => {
    if (ready) stageRef.current?.pause(paused);
  }, [ready, paused]);

  const last = useRef<{ x: number; t: number } | null>(null);
  const move = (e: React.PointerEvent) => {
    const s = stageRef.current;
    if (!last.current || !s) return;
    const dx = e.clientX - last.current.x;
    const dt = Math.max(8, e.timeStamp - last.current.t);
    s.drag += dx * 0.0085;
    s.addVelocity((dx / dt) * 0.05);
    last.current = { x: e.clientX, t: e.timeStamp };
  };
  const end = () => {
    last.current = null;
    if (stageRef.current) stageRef.current.autoSpin = 0;
  };

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}
      onPointerDown={(e) => {
        last.current = { x: e.clientX, t: e.timeStamp };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {!ready && (
        <img src={`${base}/frente.webp`} alt="" draggable={false} className="absolute inset-0 m-auto h-[78%] w-auto max-w-[88%] object-contain" />
      )}
      <div ref={host} className={`absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
};
