import type { GarmentPose } from '../three/garment';

const ease = (t: number) => t * t * (3 - 2 * t);
type Key = { at: number } & GarmentPose;

/** Recorrido de la prenda mientras se scrollea: entera, bordado, espalda y ficha. */
function keys(wide: boolean): Key[] {
  const s = wide ? 1 : 0.74;
  return [
    { at: 0, rotY: -0.32, rotX: 0.04, x: 0, y: wide ? -0.03 : 0.08, scale: wide ? 0.98 : 0.56 },
    { at: 0.26, rotY: -0.16, rotX: 0, x: wide ? 1.12 : -0.42, y: wide ? -0.92 : -0.62, scale: wide ? 2.1 : 1.9 },
    { at: 0.38, rotY: 0.16, rotX: 0, x: wide ? 1.16 : -0.4, y: wide ? -0.98 : -0.64, scale: wide ? 2.2 : 2 },
    { at: 0.56, rotY: Math.PI - 0.35, rotX: 0.02, x: wide ? -0.72 : 0, y: wide ? 0 : 0.34, scale: s },
    { at: 0.68, rotY: Math.PI + 0.3, rotX: 0.02, x: wide ? -0.72 : 0, y: wide ? 0 : 0.34, scale: s },
    { at: 0.86, rotY: Math.PI * 2 - 0.4, rotX: 0.03, x: wide ? 0.78 : 0, y: wide ? 0 : 0.42, scale: wide ? 1 : 0.6 },
    { at: 1, rotY: Math.PI * 2 - 0.2, rotX: 0.03, x: wide ? 0.78 : 0, y: wide ? 0 : 0.42, scale: wide ? 1 : 0.6 },
  ];
}

export function poseAt(p: number, wide: boolean): GarmentPose {
  const k = keys(wide);
  let i = 0;
  while (i < k.length - 2 && p > k[i + 1].at) i++;
  const [a, b] = [k[i], k[i + 1]];
  const t = ease(Math.min(1, Math.max(0, (p - a.at) / (b.at - a.at))));
  const mix = (n: keyof GarmentPose) => a[n] + (b[n] - a[n]) * t;
  return { rotY: mix('rotY'), rotX: mix('rotX'), x: mix('x'), y: mix('y'), scale: mix('scale') };
}

export const isWide = () => window.innerWidth >= 768;
