import * as THREE from 'three';
import type { Ink } from './ink';
import { INK, ease, loft } from './ink';

/** Frascos en centímetros reales, apoyados en y = 0. */
export type PerfumeModel = 'invictus' | 'sauvage';
export const CM = 1 / 36;

const curve = (pts: [number, number][], seg = 72) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90), seg);
/** Perfil con aristas: cada punto es un vértice, con un chaflán chico. */
const turned = (pts: [number, number][], seg = 72, bevel = 0.09) => {
  const out: THREE.Vector2[] = [new THREE.Vector2(...pts[0])];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]].map((p) => new THREE.Vector2(...p));
    const u = a.clone().sub(b);
    const v = c.clone().sub(b);
    const k = Math.min(bevel, u.length() / 2, v.length() / 2);
    const [p, q] = [b.clone().addScaledVector(u.normalize(), k), b.clone().addScaledVector(v.normalize(), k)];
    for (let s = 0; s <= 4; s++) out.push(new THREE.QuadraticBezierCurve(p, b, q).getPoint(s / 4));
  }
  out.push(new THREE.Vector2(...pts[pts.length - 1]));
  return new THREE.LatheGeometry(out, seg);
};

function label(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const spaced = (c: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number) => {
  c.letterSpacing = `${gap}px`;
  c.fillText(text, x + gap / 2, y);
};
const wrap = (r1: number, r2: number, h: number, angle: number) => new THREE.CylinderGeometry(r2, r1, h, 40, 1, true, -angle / 2, angle);

export interface Bottle { group: THREE.Group; height: number; nozzle: THREE.Vector3; cap: THREE.Object3D; dispose: () => void }

/** Versión de estudio, con vidrio y metal que reflejan el entorno. */
export function studioBottle(kind: PerfumeModel): Bottle {
  const group = new THREE.Group();
  const cap = new THREE.Group();
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = group, y = 0) => {
    const mesh = new THREE.Mesh(keep(g), keep(m));
    mesh.position.y = y;
    to.add(mesh);
    return mesh;
  };
  group.add(cap);

  if (kind === 'invictus') {
    const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, transmission: 1, thickness: 1.6, ior: 1.5, attenuationColor: new THREE.Color('#b9d2e4'), attenuationDistance: 7, specularIntensity: 1, envMapIntensity: 1.3 });
    const chrome = () => new THREE.MeshPhysicalMaterial({ color: '#d7dde6', metalness: 1, roughness: 0.13, clearcoat: 0.6, clearcoatRoughness: 0.05 });
    // Copa: base maciza, cintura y hombros que se abren como un trofeo.
    add(curve([[0.01, 0], [2.7, 0], [3.0, 0.12], [3.06, 0.5], [2.98, 1.2], [3.08, 2.6], [3.4, 5], [3.78, 7.4], [3.98, 9], [3.86, 9.9], [3.2, 10.6], [2.0, 10.95], [1.55, 11.1], [1.5, 11.5], [0.01, 11.5]]), glass);
    const juice = add(curve([[0.01, 1.7], [2.3, 1.72], [2.58, 2.1], [2.72, 3.2], [2.98, 5.2], [3.3, 7.4], [3.44, 8.7], [3.38, 9.1], [0.01, 9.1]]),
      new THREE.MeshPhysicalMaterial({ color: '#a9c9df', roughness: 0.12, transparent: true, opacity: 0.86, clearcoat: 1, envMapIntensity: 0.8 }));
    juice.scale.set(0.985, 1, 0.985);
    // Dos asas de metal que nacen del hombro y vuelven a la tapa.
    for (const s of [1, -1]) {
      const path = new THREE.CatmullRomCurve3([[1.25, 12.3], [2.7, 13.0], [4.35, 12.6], [5.0, 11.1], [4.75, 9.2], [4.1, 7.9], [3.6, 7.3]].map(([x, y]) => new THREE.Vector3(x * s, y, 0)));
      const g = new THREE.TubeGeometry(path, 80, 0.52, 18);
      // Sección de cinta: más ancha de frente que de costado, afinada en la punta.
      const p = g.attributes.position;
      for (let i = 0; i <= 80; i++) {
        const c = path.getPointAt(i / 80);
        const k = 1 - 0.72 * ease(Math.max(0, i / 80 - 0.55) / 0.45);
        for (let j = 0; j <= 18; j++) {
          const n = i * 19 + j;
          p.setXYZ(n, c.x + (p.getX(n) - c.x) * k * 0.72, c.y + (p.getY(n) - c.y) * k * 0.72, p.getZ(n) * k * 1.55);
        }
      }
      g.computeVertexNormals();
      add(g, chrome());
    }
    add(turned([[0.01, 11.2], [1.75, 11.2], [1.75, 11.9], [1.55, 12.05], [1.55, 12.3], [0.01, 12.3]]), chrome());
    add(turned([[0.01, 12.25], [1.62, 12.25], [1.9, 14.6], [1.9, 15.0], [1.5, 15.2], [0.01, 15.2]], 72, 0.14), chrome(), cap);
    const t = keep(label(2048, 700, (c) => {
      c.textAlign = 'center';
      c.fillStyle = '#26324a';
      c.font = '900 285px "Sofia Sans Extra Condensed"';
      spaced(c, 'INVICTUS', 1024, 330, 52);
      c.font = '600 92px "Sofia Sans"';
      spaced(c, 'paco rabanne', 1024, 480, 8);
      c.font = '600 60px "Sofia Sans"';
      spaced(c, '200 ml', 1024, 610, 5);
    }));
    add(wrap(3.3, 3.79, 3.1, 1.95), new THREE.MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.3, metalness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.FrontSide }), group, 5.55);
    return { group, cap, height: 15.2, nozzle: new THREE.Vector3(0, 14.4, 1.9), dispose: () => trash.forEach((x) => x.dispose()) };
  }

  // Cilindro azul noche que se oscurece hacia arriba y abajo, con tapa negra imantada.
  const body = turned([[0.01, 0], [3.1, 0], [3.32, 0.25], [3.32, 8.5], [2.9, 9.15], [1.7, 9.35], [1.7, 9.5], [0.01, 9.5]], 96, 0.35);
  const p = body.attributes.position;
  const col = new Float32Array(p.count * 3);
  const [dark, blue] = [new THREE.Color('#02040b'), new THREE.Color('#1c4f93')];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 9.5;
    const c = dark.clone().lerp(blue, Math.exp(-(((y - 0.2) / 0.24) ** 2)) * 0.85);
    col.set([c.r, c.g, c.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  add(body, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.25 }));
  const black = () => new THREE.MeshPhysicalMaterial({ color: '#07080c', roughness: 0.26, metalness: 0.65, clearcoat: 1, clearcoatRoughness: 0.08 });
  add(turned([[0.01, 9.3], [1.62, 9.3], [1.62, 9.95], [0.01, 9.95]]), new THREE.MeshPhysicalMaterial({ color: '#c9ced8', metalness: 1, roughness: 0.16 }));
  add(turned([[0.01, 9.7], [2.02, 9.7], [2.02, 12.9], [0.01, 12.9]], 96, 0.16), black(), cap);
  add(turned([[2.0, 9.85], [2.07, 9.85], [2.07, 10.12], [2.0, 10.12]], 96, 0.02), new THREE.MeshPhysicalMaterial({ color: '#dfe4ec', metalness: 1, roughness: 0.12 }), cap);
  const t = keep(label(2048, 900, (c) => {
    c.textAlign = 'center';
    c.fillStyle = '#eef3fb';
    c.font = '700 205px "Sofia Sans"';
    spaced(c, 'SAUVAGE', 1024, 300, 34);
    c.font = '500 150px Georgia, "Times New Roman", serif';
    spaced(c, 'Dior', 1024, 740, 6);
  }));
  add(wrap(3.34, 3.34, 3.05, 2.05), new THREE.MeshBasicMaterial({ map: t, transparent: true }), group, 5.6);
  return { group, cap, height: 12.9, nozzle: new THREE.Vector3(0, 12.2, 2), dispose: () => trash.forEach((x) => x.dispose()) };
}

/** Versión a tinta, para la mano del personaje. Sin tapa: se ve el atomizador. */
export function inkBottle(ink: Ink, kind: PerfumeModel): Bottle {
  const group = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material, y = 0) => {
    const o = ink.mesh(g, m, 0.28);
    o.position.y = y;
    group.add(o);
  };
  const metal = ink.toon('#dfe6ef', { dots: 0 });
  const tag = (color: string, r1: number, r2: number, y: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const m = new THREE.Mesh(ink.keep(wrap(r1, r2, 3, 2)), ink.flat(color, { map: ink.canvas(1024, 420, draw), transparent: true, alphaTest: 0.3 }));
    m.position.y = y;
    group.add(m);
  };
  if (kind === 'invictus') {
    add(loft([{ y: 11, rx: 1.6, rf: 1.6 }, { y: 10.4, rx: 3.3, rf: 3.3 }, { y: 9, rx: 3.95, rf: 3.95 }, { y: 5, rx: 3.4, rf: 3.4 }, { y: 1.2, rx: 3, rf: 3 }, { y: 0, rx: 3, rf: 3 }], { p: 2 }), ink.toon('#bfdcef', { dots: 0.2 }));
    for (const s of [1, -1]) {
      const path = new THREE.CatmullRomCurve3([[1.2, 12.1], [2.7, 13], [4.4, 12.5], [5, 11], [4.7, 9.1], [3.8, 7.6]].map(([x, y]) => new THREE.Vector3(x * s, y, 0)));
      add(new THREE.TubeGeometry(path, 30, 0.42, 8), metal);
    }
    tag('#ffffff', 3.32, 3.85, 5.8, (c) => {
      c.textAlign = 'center';
      c.fillStyle = INK;
      c.font = '900 210px "Sofia Sans Extra Condensed"';
      spaced(c, 'INVICTUS', 512, 270, 24);
    });
    add(new THREE.CylinderGeometry(1.5, 1.5, 1.3, 20), metal, 11.7);
    add(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 16), metal, 13);
    return { group, cap: group, height: 13.8, nozzle: new THREE.Vector3(0, 13.2, 1), dispose: () => undefined };
  }
  add(loft([{ y: 9.4, rx: 1.7, rf: 1.7 }, { y: 9.1, rx: 2.9, rf: 2.9 }, { y: 8.4, rx: 3.3, rf: 3.3 }, { y: 4, rx: 3.3, rf: 3.3 }, { y: 0.3, rx: 3.3, rf: 3.3 }, { y: 0, rx: 3, rf: 3 }], { p: 2 }), ink.toon('#17386f', { dots: 0.3 }));
  tag('#ffffff', 3.36, 3.36, 5.4, (c) => {
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.font = '800 150px "Sofia Sans"';
    spaced(c, 'SAUVAGE', 512, 260, 18);
  });
  add(new THREE.CylinderGeometry(1.5, 1.5, 0.8, 20), metal, 9.8);
  add(new THREE.CylinderGeometry(1, 1, 1.4, 16), ink.toon('#11131b'), 10.9);
  return { group, cap: group, height: 11.6, nozzle: new THREE.Vector3(0, 11.1, 1), dispose: () => undefined };
}

/** Luces de estudio para los reflejos: dos cajas largas, un techo y un acento de color. */
export function studioEnv(renderer: THREE.WebGLRenderer, kind: PerfumeModel) {
  const s = new THREE.Scene();
  const dark = kind === 'sauvage';
  s.background = new THREE.Color(dark ? '#04070f' : '#8fa6ba');
  const g = new THREE.PlaneGeometry(1, 1);
  const mats: THREE.Material[] = [];
  const panel = (color: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide });
    mats.push(m);
    const p = new THREE.Mesh(g, m);
    p.scale.set(w, h, 1);
    p.position.set(x, y, z);
    p.lookAt(0, 0, 0);
    s.add(p);
  };
  panel('#ffffff', dark ? 9 : 7, 1.5, 9, -5, 1, 2.4);
  panel(dark ? '#5b93ff' : '#ffffff', dark ? 8 : 5, 1.1, 9, 5, 1, 0.6);
  panel('#ffffff', dark ? 3 : 4, 6, 3, 0, 6, 0);
  panel('#f39a0b', dark ? 2.2 : 1.4, 2, 5, 3.4, -1, -5);
  if (!dark) {
    panel('#0c1838', 1, 1.1, 9, -3.2, 0, 4.4);
    panel('#0c1838', 1, 0.8, 9, 4.4, 0, 3);
    panel('#0c1838', 1, 9, 2.4, 0, -4, 3);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(s, 0.012);
  pmrem.dispose();
  g.dispose();
  mats.forEach((m) => m.dispose());
  return rt;
}
