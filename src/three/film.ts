import * as THREE from 'three';
import type { PerfumeModel } from './bottles';

export type FilmName = 'cancha' | 'calle' | 'perfume-basquet' | 'perfume-skate' | `spray-${PerfumeModel}`;

/** Lo que se dibuja por encima del 3D en ese instante. */
export interface Cue {
  /** Nube que tapa la pantalla, de 0 a 1. */
  mist?: number;
  /** Opacidad de la película, para fundir con la página. */
  opacity?: number;
}

export interface Film {
  duration: number;
  /** Desde acá se puede arrancar si la persona ya vio la película entera. */
  short: number;
  /** Momento en que empieza a verse la página de atrás. */
  reveal: number;
  camera: THREE.PerspectiveCamera;
  scene: THREE.Scene;
  /** Todo depende solo del segundo pedido, así también sirve para grabar. */
  update: (t: number, width: number, height: number) => Cue;
  dispose: () => void;
}

export async function createFilm(name: FilmName, renderer: THREE.WebGLRenderer): Promise<Film> {
  // Las texturas llevan texto: hay que tener la letra antes de dibujarlas.
  await Promise.all(['italic 900 100px "Sofia Sans Extra Condensed"', '900 100px "Sofia Sans Extra Condensed"', '300 100px "Sofia Sans"', '700 100px "Sofia Sans"'].map((f) => document.fonts.load(f))).catch(() => undefined);
  if (name === 'cancha' || name === 'calle' || name === 'perfume-basquet' || name === 'perfume-skate') {
    const { PhotoShot, WithPerson } = await import('./real/photo');
    if (name === 'cancha') {
      // La pelota pica, el jugador la vuelca y cae por la red.
      const [court, shot] = [new (await import('./real/court')).RealCourt(renderer), await PhotoShot.create('jugador')];
      return new WithPerson(court, shot, { duration: court.duration, short: 1.75, reveal: court.reveal, photo: [1.75, 3.5] });
    }
    if (name === 'calle') {
      const [street, shot] = await Promise.all([import('./real/skate').then((m) => m.RealSkate.create(renderer)), PhotoShot.create('skater')]);
      return new WithPerson(street, shot, { duration: street.duration, short: street.short, reveal: street.reveal, photo: [4.15, 5.3] });
    }
    const [spray, shot] = [new (await import('./real/spray')).RealSpray(renderer, name === 'perfume-skate' ? 'sauvage' : 'invictus'), await PhotoShot.create(name === 'perfume-skate' ? 'skater-perfume' : 'jugador-perfume')];
    return new WithPerson(spray, shot, { duration: 4, short: 0.5, reveal: 3.55, photo: [0, 1.9], base: (t) => Math.max(0, t - 0.9), puff: true });
  }
  return new (await import('./real/spray')).RealSpray(renderer, name.slice(6) as PerfumeModel);
}

export function filmRenderer(alpha: boolean) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  return r;
}

/** Libera todo lo que cuelga de una escena. */
export function disposeScene(scene: THREE.Scene) {
  scene.traverse((o) => {
    const x = o as THREE.Mesh;
    x.geometry?.dispose();
    for (const m of [x.material ?? []].flat()) {
      for (const k of Object.values(m)) if (k instanceof THREE.Texture) k.dispose();
      m.dispose();
    }
    if (o instanceof THREE.InstancedMesh) o.dispose();
  });
}
