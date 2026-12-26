import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease } from './ease';

/** Frascos en centímetros reales, apoyados en y = 0. */
export type PerfumeModel = 'invictus' | 'sauvage' | 'fahad' | 'fearless' | 'fuego' | 'elite' | 'ruby' | 'melancholia';

interface Look {
  bg: string;
  /** Nombre gigante de fondo y su color. */
  word: string;
  ink: string;
  shadow: string;
  dark: boolean;
  /** Color del estudio que se refleja en el frasco y de la luz de contra. */
  room: string;
  rim: string;
}
export const BOTTLE_LOOK: Record<PerfumeModel, Look> = {
  invictus: { bg: '#c9dbe8', word: 'INVICTUS', ink: '#02207a', shadow: '#5f7f9c', dark: false, room: '#8fa6ba', rim: '#ffffff' },
  sauvage: { bg: '#000c33', word: 'SAUVAGE', ink: '#1f47b8', shadow: '#00041a', dark: true, room: '#04070f', rim: '#5b93ff' },
  fahad: { bg: '#f6dbaf', word: 'FAHAD', ink: '#f39a0b', shadow: '#8a5a1c', dark: false, room: '#b39a72', rim: '#fff2d8' },
  fearless: { bg: '#1c1710', word: 'FEARLESS', ink: '#8a6322', shadow: '#050302', dark: true, room: '#17120a', rim: '#ffc877' },
  fuego: { bg: '#2c0503', word: 'FUEGO', ink: '#d4480a', shadow: '#0c0100', dark: true, room: '#160403', rim: '#ff7a4a' },
  elite: { bg: '#d3e7c4', word: 'ELITE', ink: '#0b6b57', shadow: '#4d7a58', dark: false, room: '#8fab92', rim: '#ffffff' },
  ruby: { bg: '#f4d2cb', word: 'RUBY', ink: '#c0122d', shadow: '#7d2a2c', dark: false, room: '#8a5a58', rim: '#ffffff' },
  melancholia: { bg: '#170d2b', word: 'PURPLE', ink: '#6a3fb0', shadow: '#05020c', dark: true, room: '#0c0716', rim: '#b98aff' },
};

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

type Add = (g: THREE.BufferGeometry, m: THREE.Material, to?: THREE.Object3D, y?: number) => THREE.Mesh;
interface Kit { group: THREE.Group; cap: THREE.Group; add: Add; keep: <T extends { dispose(): void }>(x: T) => T }
const metal = (color: string, roughness: number) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, clearcoat: 0.5, clearcoatRoughness: 0.08 });
const clear = (extra: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, transmission: 1, thickness: 1.1, ior: 1.5, envMapIntensity: 1.3, ...extra });
/** Texto impreso sobre una cara plana. */
const print = (k: Kit, w: number, h: number, y: number, z: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const px = 220;
  const t = k.keep(label(Math.round(w * px), Math.round(h * px), (c) => {
    c.scale(px, px);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.translate(w / 2, h / 2);
    draw(c);
  }));
  const m = k.add(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }), k.group, y);
  m.position.z = z;
  return m;
};
/** Pinta la geometría según la altura. */
const gradient = (g: THREE.BufferGeometry, stops: [number, string][]) => {
  const p = g.attributes.position;
  const out = new Float32Array(p.count * 3);
  const list = stops.map(([y, c]) => [y, new THREE.Color(c)] as const);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    let n = 0;
    while (n < list.length - 2 && y > list[n + 1][0]) n++;
    const [a, b] = [list[n], list[n + 1]];
    a[1].clone().lerp(b[1], Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])))).toArray(out, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
};
const noise = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Bloque de vidrio macizo; la cabeza de felino va tallada adentro de la tapa. */
function fahad(k: Kit) {
  const [W, D] = [5.3, 3.7];
  k.add(new RoundedBoxGeometry(W, 6.5, D, 4, 0.16), clear({ thickness: 1.4 }), k.group, 3.25);
  k.add(gradient(new RoundedBoxGeometry(W - 0.85, 4.75, D - 0.85, 3, 0.25, ), [[-2.4, '#a97a2c'], [0, '#d9ac55'], [2.4, '#ecc97f']]), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, clearcoat: 1, envMapIntensity: 0.7 }), k.group, 3.65);
  k.add(turned([[0.01, 6.2], [1.15, 6.2], [1.15, 6.75], [0.01, 6.75]]), metal('#d8b36a', 0.2));
  k.add(new RoundedBoxGeometry(W, 5.3, D, 4, 0.16), clear({ thickness: 0.7 }), k.cap, 9.25);
  // Cabeza de pantera: una esfera a la que se le empujan hocico, cejas y pómulos, y se le hunden los ojos.
  const smoke = new THREE.MeshPhysicalMaterial({ color: '#1d1817', roughness: 0.34, metalness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const push: [number, number, number, number, number][] = [
    [0, -0.42, 1, 0.62, 0.05], [0, -0.16, 1, 0.2, 0.008], [0.24, -0.5, 1, 0.2, 0.012], [0, -0.95, 0.9, 0.16, 0.02], [0, -0.66, 1, -0.16, 0.003],
    [0.4, 0.3, 1, 0.2, 0.012], [0.44, 0.06, 1, -0.24, 0.009], [0.95, -0.12, 0.75, 0.22, 0.03], [0, 0.42, 1, -0.07, 0.006], [0.75, -0.75, 0.6, -0.16, 0.04],
  ];
  const lumps = push.flatMap(([x, y, z, a, w]) => (x ? [x, -x] : [0]).map((q) => ({ to: new THREE.Vector3(q, y, z).normalize(), a, w })));
  const head = new THREE.SphereGeometry(1, 128, 96);
  const p = head.attributes.position;
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i);
    const r = lumps.reduce((sum, l) => sum + l.a * Math.exp((d.dot(l.to) - 1) / l.w), 1.4);
    p.setXYZ(i, d.x * r * 1.12, d.y * r * 1.2, d.z * r * 0.8);
  }
  head.computeVertexNormals();
  const mask = k.add(head, smoke, k.cap, 9.15);
  mask.position.z = -0.15;
  const amber = new THREE.MeshPhysicalMaterial({ color: '#e0a030', emissive: '#7a4a08', roughness: 0.1, clearcoat: 1 });
  for (const s of [1, -1]) {
    const ear = k.add(new THREE.SphereGeometry(0.46, 28, 18).scale(1, 1.25, 0.5), smoke, k.cap);
    ear.position.set(s * 1.12, 10.62, -0.3);
    ear.rotation.z = -s * 0.42;
    const eye = k.add(new THREE.SphereGeometry(0.17, 20, 14).scale(1.35, 0.62, 0.6), amber, k.cap);
    eye.position.set(s * 0.6, 9.27, 0.74);
    eye.rotation.set(0, s * 0.4, s * 0.38);
  }
  print(k, 4.2, 4.4, 3.55, D / 2 + 0.01, (c) => {
    c.fillStyle = '#fffaf0';
    c.font = '700 1.15px "Segoe UI", Tahoma, sans-serif';
    c.fillText('فهد', 0, -0.85);
    c.font = '600 0.42px "Sofia Sans"';
    c.letterSpacing = '0.08px';
    c.fillText('FAHAD', 0.04, 0.05);
    c.font = '500 0.46px "Sofia Sans"';
    c.letterSpacing = '0.04px';
    c.fillText('Lattafa', 0, 1.7);
  });
}

/** Columna ovalada con piel de piedra y un anillo dorado de ladrillos. */
function fearless(k: Kit) {
  const [a, b] = [2.85, 2.1];
  const oval = (g: THREE.BufferGeometry) => {
    // La textura sigue la altura real, no el orden de los puntos del perfil.
    const [p, uv] = [g.attributes.position, g.attributes.uv];
    if (g.type === 'LatheGeometry') for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) / 9);
    return g.scale(1, 1, b / a);
  };
  const n = 512;
  const h = new Float32Array(n * n);
  for (let o = 0, f = 6, w = 0.5; o < 5; o++, f *= 2, w *= 0.55) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const [px, py] = [(x / n) * f, (y / n) * f];
    const [ix, iy] = [Math.floor(px), Math.floor(py)];
    const [fx, fy] = [ease(px - ix), ease(py - iy)];
    const at = (i: number, j: number) => noise(((ix + i) % f) + ((iy + j) % f) * 57 + o * 911);
    const v = (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
    h[y * n + x] += Math.abs(v * 2 - 1) * w; // crestas finas, como roca
  }
  const stone = (color: boolean) => {
    const t = k.keep(label(n, n, (c) => {
      const d = c.createImageData(n, n);
      for (let i = 0; i < n * n; i++) {
        const v = Math.min(1, h[i] * 1.5);
        const rgb = color ? [42 + v * 118, 38 + v * 104, 26 + v * 70] : [v * 255, v * 255, v * 255];
        d.data.set([...rgb, 255], i * 4);
      }
      c.putImageData(d, 0, 0);
    }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 1.5);
    if (!color) t.colorSpace = THREE.NoColorSpace;
    return t;
  };
  const [map, bump] = [stone(true), stone(false)];
  const rock = () => new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: 0.5, metalness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35 });
  k.add(oval(turned([[0.01, 0], [a, 0], [a, 7.4], [0.01, 7.4]], 96, 0.12)), rock());
  const brick = (color: boolean) => {
    const t = k.keep(label(2048, 256, (c) => {
      c.fillStyle = color ? '#2c1d08' : '#000';
      c.fillRect(0, 0, 2048, 256);
      for (let y = 0; y < 6; y++) for (let x = -1; x < 32; x++) {
        const l = 40 + noise(x * 7 + y * 31) * 22;
        c.fillStyle = color ? `hsl(40 58% ${l}%)` : `hsl(0 0% ${70 + noise(x + y * 9) * 30}%)`;
        c.fillRect(x * 64 + (y % 2) * 32 + 4, y * 43 + 4, 56, 35);
      }
    }));
    if (!color) t.colorSpace = THREE.NoColorSpace;
    return t;
  };
  const band = new THREE.LatheGeometry(new THREE.SplineCurve([[a, 7.42], [a - 0.42, 8.0], [a - 0.52, 8.5], [a - 0.42, 9.0], [a, 9.58]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(24), 96);
  const bandUv = band.attributes.uv.clone();
  oval(band).setAttribute('uv', bandUv);
  k.add(band, new THREE.MeshPhysicalMaterial({ map: brick(true), bumpMap: brick(false), bumpScale: 4, metalness: 0.95, roughness: 0.3 }));
  for (const y of [7.4, 9.42]) k.add(oval(turned([[0.01, y], [a + 0.04, y], [a + 0.04, y + 0.18], [0.01, y + 0.18]], 96, 0.05)), metal('#b98a3a', 0.25));
  k.add(oval(turned([[0.01, 9.62], [a, 9.62], [a, 13], [0.01, 13]], 96, 0.16)), rock(), k.cap);
  const t = k.keep(label(1100, 700, (c) => {
    c.textAlign = 'center';
    c.fillStyle = '#f2d797';
    c.font = '700 230px "Segoe UI", Tahoma, sans-serif';
    c.fillText('فيرلس', 550, 290);
    c.font = '600 112px "Sofia Sans"';
    c.letterSpacing = '16px';
    c.fillText('FEARLESS', 558, 520);
  }));
  const tag = wrap(a + 0.03, a + 0.03, 2.1, 1.45);
  k.add(oval(tag), new THREE.MeshPhysicalMaterial({ map: t, transparent: true, metalness: 0.6, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }), k.group, 4.1);
}

/** Prisma de vidrio degradé con medallón colgado de una cadena. */
function clubDeNuit(k: Kit, kind: 'fuego' | 'elite') {
  const red = kind === 'fuego';
  const [W, H, D] = [7, 8.7, 3.6];
  const tone: [number, string][] = red ? [[-4.3, '#7a0207'], [-1, '#e01214'], [1.8, '#ff5a48'], [4.2, '#ffd9d0']] : [[-4.3, '#1aa3b0'], [-1.4, '#35b565'], [1.6, '#a9c23a'], [4.2, '#c3b632']];
  k.add(gradient(new RoundedBoxGeometry(W, H, D, 5, 0.42), tone.map(([y, c]) => [y, `#${new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.45).getHexString()}`])), clear({ vertexColors: true, thickness: 1.2 }), k.group, H / 2);
  const inner = gradient(new RoundedBoxGeometry(W - 1.35, H - 1.6, D - 1.1, 4, 0.5), red ? [[-3.5, '#5c0104'], [-1, '#c50b0e'], [1.6, '#f0402f'], [3.4, '#f7b0a2']] : [[-3.5, '#067c8c'], [-1.2, '#129a4c'], [1.5, '#8aad1f'], [3.4, '#b9aa1c']]);
  k.add(inner, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 1, envMapIntensity: 0.8 }), k.group, H / 2 + 0.25);
  const trim = () => (red ? new THREE.MeshPhysicalMaterial({ color: '#0d0d0f', metalness: 0.4, roughness: 0.5, clearcoat: 0.25 }) : metal('#d3d7dd', 0.26));
  k.add(turned([[0.01, H - 0.05], [1.75, H - 0.05], [1.75, H + 0.4], [1.45, H + 0.45], [1.45, H + 0.75], [0.01, H + 0.75]]), trim());
  k.add(new RoundedBoxGeometry(3.7, 2.7, 3, 4, 0.1), trim(), k.cap, H + 2.05);
  const gem = (x: number, y: number, z: number, r: number, to: THREE.Object3D, turn = 0) => {
    const g = k.add(new THREE.CylinderGeometry(r * 0.55, r, r * 0.45, 8).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#f4f7ff', metalness: 0.9, roughness: 0.04, flatShading: true, envMapIntensity: 1.8 }), to, y);
    g.position.set(x, y, z);
    g.rotation.y = turn;
    const base = k.add(new THREE.TorusGeometry(r, r * 0.16, 8, 24), metal('#cfd4db', 0.2), to, y);
    base.position.copy(g.position);
    base.rotation.y = turn;
  };
  gem(-1.4, H + 2.95, 1.52, 0.2, k.cap);
  gem(1.4, H + 1.15, 1.52, 0.2, k.cap);
  gem(1.87, H + 2.85, 0.9, 0.18, k.cap, Math.PI / 2);
  gem(-1.87, H + 1.2, 0.9, 0.18, k.cap, -Math.PI / 2);
  // Cadena que baja por el hombro y cae sobre el frente.
  const way = new THREE.CatmullRomCurve3([[0, H + 0.3, 1.5], [0, H + 0.12, 1.85], [0, H - 0.5, D / 2 + 0.1], [0, 6.35, D / 2 + 0.12]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  const link = k.keep(new THREE.TorusGeometry(0.12, 0.034, 8, 18).scale(0.78, 1.35, 1));
  const chain = k.keep(trim());
  for (let i = 0; i <= 11; i++) {
    const m = new THREE.Mesh(link, chain);
    m.position.copy(way.getPointAt(i / 11));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), way.getTangentAt(i / 11));
    m.rotateY(i % 2 ? 1.25 : 0.1);
    k.group.add(m);
  }
  const disc = k.add(turned([[0.01, -0.11], [1.36, -0.11], [1.36, 0.11], [0.01, 0.11]], 80, 0.07).rotateX(Math.PI / 2), trim(), k.group, 4.95);
  disc.position.z = D / 2 + 0.16;
  gem(0.78, 4.42, D / 2 + 0.29, 0.19, k.group);
  print(k, 2.2, 0.7, 5.05, D / 2 + 0.285, (c) => {
    c.fillStyle = red ? '#3a3b40' : '#7e848d';
    c.font = '800 0.5px "Sofia Sans"';
    c.letterSpacing = '0.07px';
    c.fillText('ARMAF', 0.03, 0);
  });
  print(k, 5.4, 2.4, 2.0, D / 2 + 0.01, (c) => {
    c.fillStyle = '#ffffff';
    c.font = '300 0.86px "Sofia Sans"';
    c.letterSpacing = '0.03px';
    c.fillText('club de nuit', 0, -0.62);
    c.font = '700 0.52px "Sofia Sans"';
    c.letterSpacing = '0.05px';
    c.fillText(red ? 'INTENSO' : 'ELITE', 0, 0.16);
    if (red) {
      c.fillStyle = '#ffb45e';
      c.fillText('FUEGO', 0, 0.74);
    }
  });
}

/** Frasco cubierto de tachas en pirámide, con placa al frente. */
function bornInRoma(k: Kit, kind: 'ruby' | 'melancholia') {
  const red = kind === 'ruby';
  const [rows, cols, H] = [10, 30, 9.3];
  const [A, B] = [3.45, 2.35];
  // Sección casi rectangular con lados redondos; los hombros se cierran hacia el cuello.
  const size = (v: number) => (v < 0.68 ? 1 : 0.46 + 0.54 * Math.sqrt(Math.max(0, 1 - ((v - 0.68) / 0.33) ** 2)));
  const at = (u: number, v: number, out = 0) => {
    const [c, s] = [Math.sin(u * Math.PI * 2), Math.cos(u * Math.PI * 2)];
    const m = size(v) * (v < 0.02 ? 0.95 : 1);
    const q = (x: number) => Math.sign(x) * Math.abs(x) ** 0.78;
    return new THREE.Vector3(q(c) * (A * m + out), v * H, q(s) * ((B + (1 - m) * -0.3) * m + out));
  };
  const [pos, col]: number[][] = [[], []];
  const [ink, violet, black] = ['#c1001f', '#8d4fd0', '#0b0a0e'].map((x) => new THREE.Color(x));
  const plate = (i: number, j: number) => {
    const d = Math.min(j + 0.5, cols - j - 0.5);
    return (i === 4 || i === 5) && d < 4.2;
  };
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    if (plate(i, j)) continue;
    const [u0, u1, v0, v1] = [(j) / cols, (j + 1) / cols, i / rows, (i + 1) / rows];
    const [p, q, r, s] = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
    const mid = p.clone().add(q).add(r).add(s).multiplyScalar(0.25);
    const n = q.clone().sub(p).cross(s.clone().sub(p)).normalize();
    const tip = mid.addScaledVector(n, 0.36 * Math.min(1, p.distanceTo(q) / 0.6));
    const tone = red ? ink : i < 4 ? violet : i < 6 ? violet.clone().lerp(black, 0.75) : black;
    for (const [x, y] of [[p, q], [q, r], [r, s], [s, p]]) for (const w of [x, y, tip]) {
      pos.push(w.x, w.y, w.z);
      const dip = w === tip ? 1.5 : 0.16; // el fondo entre tachas queda más oscuro, como en vidrio grueso
      col.push(tone.r * dip, tone.g * dip, tone.b * dip);
    }
  }
  const studs = new THREE.BufferGeometry();
  studs.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  studs.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  studs.computeVertexNormals();
  k.add(studs, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.04, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.01, envMapIntensity: 1.9, specularIntensity: 1, side: THREE.DoubleSide }));
  const inside = new THREE.CylinderGeometry(1, 1, H * 0.98, 48).scale(A * 0.93, 1, B * 0.9);
  const p = inside.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const m = size(p.getY(i) / H + 0.5);
    p.setXYZ(i, p.getX(i) * m, p.getY(i), p.getZ(i) * m);
  }
  k.add(inside, new THREE.MeshStandardMaterial({ color: red ? '#3a0009' : '#0a0710', roughness: 0.6 }), k.group, H / 2);

  // Placa con cuero grabado, curvada como el frente.
  const [n, tw] = [40, 4.2 / cols];
  const [pp, uv, idx]: number[][] = [[], [], []];
  for (let i = 0; i <= n; i++) for (const v of [0, 1]) {
    const w = at((i / n - 0.5) * 2 * tw, 0.4 + v * 0.2, 0.1);
    pp.push(w.x, w.y, w.z);
    uv.push(i / n, v);
    if (i < n && !v) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const front = new THREE.BufferGeometry();
  front.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
  front.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  front.setIndex(idx);
  front.computeVertexNormals();
  const skin = k.keep(label(2048, 660, (c) => {
    c.fillStyle = red ? '#a30a22' : '#0c0b10';
    c.fillRect(0, 0, 2048, 660);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = noise(i) > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.16)';
      c.fillRect(noise(i + 0.3) * 2048, noise(i + 0.6) * 660, 5 + noise(i + 0.8) * 8, 4);
    }
    c.strokeStyle = red ? '#c93046' : '#2b2733';
    c.lineWidth = 10;
    c.strokeRect(14, 14, 2020, 632);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = red ? '#17070a' : '#c69bff';
    c.font = '500 300px "Bodoni MT", Didot, "Times New Roman", serif';
    c.letterSpacing = '6px';
    c.fillText('VALENTINO', 1027, 345, 1640);
  }));
  k.add(front, new THREE.MeshPhysicalMaterial({ map: skin, bumpMap: skin, bumpScale: 1.2, roughness: 0.55, clearcoat: 0.25, side: THREE.DoubleSide }));

  const black2 = () => new THREE.MeshPhysicalMaterial({ color: '#0c0c0e', roughness: 0.42, metalness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.3, flatShading: false });
  k.add(turned([[0.01, H - 0.25], [1.62, H - 0.25], [1.62, H + 0.15], [1.45, H + 0.2], [1.45, H + 1.2], [0.01, H + 1.2]]), black2());
  // Collar de tachas en la base de la tapa.
  const collar: number[] = [];
  for (let j = 0; j < 12; j++) {
    const c = (a: number, y: number, r = 1.5) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    const [a0, a1] = [(j / 12) * Math.PI * 2, ((j + 1) / 12) * Math.PI * 2];
    const q = [c(a0, H + 0.2), c(a1, H + 0.2), c(a1, H + 1.12), c(a0, H + 1.12)];
    const tip = c((a0 + a1) / 2, H + 0.66, 1.86);
    q.forEach((x, i) => [x, q[(i + 1) % 4], tip].forEach((w) => collar.push(w.x, w.y, w.z)));
  }
  const ring = new THREE.BufferGeometry();
  ring.setAttribute('position', new THREE.Float32BufferAttribute(collar, 3));
  ring.computeVertexNormals();
  k.add(ring, new THREE.MeshPhysicalMaterial({ color: '#101013', roughness: 0.3, metalness: 0.2, clearcoat: 0.8 }));
  k.add(turned([[0.01, H + 1.2], [1.05, H + 1.2], [1.05, H + 1.6], [0.01, H + 1.6]]), black2());
  k.add(turned([[0.01, H + 1.5], [1.42, H + 1.5], [1.42, H + 3.5], [0.01, H + 3.5]], 80, 0.12), black2(), k.cap);
}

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

  const kit = { group, cap, add, keep };
  const done = (height: number, nozzle: [number, number, number]): Bottle => ({ group, cap, height, nozzle: new THREE.Vector3(...nozzle), dispose: () => trash.forEach((x) => x.dispose()) });
  if (kind === 'fahad') return fahad(kit), done(11.9, [0, 6.9, 1]);
  if (kind === 'fearless') return fearless(kit), done(13, [0, 10.6, 1.2]);
  if (kind === 'fuego' || kind === 'elite') return clubDeNuit(kit, kind), done(12.1, [0, 10.6, 1.2]);
  if (kind === 'ruby' || kind === 'melancholia') return bornInRoma(kit, kind), done(12.8, [0, 11.2, 1]);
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

/** Luces de estudio para los reflejos: dos cajas largas, un techo y un acento de color. */
export function studioEnv(renderer: THREE.WebGLRenderer, kind: PerfumeModel) {
  const s = new THREE.Scene();
  const { dark, room, rim } = BOTTLE_LOOK[kind];
  s.background = new THREE.Color(room);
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
  panel(rim, dark ? 8 : 5, 1.1, 9, 5, 1, 0.6);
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
