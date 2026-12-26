import * as THREE from 'three';
import { buildGarment, type FabricUniforms } from '../garment';
import { Ink, INK, ease, frontUv, lerp, loft, rnd, span, type Ring } from './ink';

/**
 * Jugador original, dibujado por código. Una unidad son unos 36 cm: el pecho comparte
 * el origen de la prenda 3D, así la musculosa fotografiada le queda puesta tal cual es.
 */

export type Face = 'foco' | 'grito' | 'sonrisa' | 'calma';
export type Look = 'basquet' | 'traje' | 'skate' | 'street';
export type Who = 'jugador' | 'skater';
type V3 = [number, number, number];

/** Ángulos en radianes. En brazos y piernas: [adelante(-)/atrás(+), torsión, hacia afuera]. */
export interface Pose {
  hips: V3; spine: V3; neck: V3;
  aL: V3; aR: V3; eL: number; eR: number; hL: V3; hR: V3;
  lL: V3; lR: V3; kL: number; kR: number; fL: number; fR: number;
  cL: number; cR: number;
}
export const STAND: Pose = {
  hips: [0, 0, 0], spine: [0.02, 0, 0], neck: [0, 0, 0],
  aL: [0.05, 0, 0.16], aR: [0.05, 0, 0.16], eL: 0.3, eR: 0.3, hL: [0, 0, 0], hR: [0, 0, 0],
  lL: [-0.03, 0, 0.09], lR: [-0.03, 0, 0.09], kL: 0.08, kR: 0.08, fL: 0, fR: 0,
  cL: 0.5, cR: 0.5,
};
export const pose = (p: Partial<Pose>, from: Pose = STAND): Pose => ({ ...from, ...p });
export function mix(a: Pose, b: Pose, t: number): Pose {
  const out = {} as Record<string, unknown>;
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    const [x, y] = [a[k], b[k]];
    out[k] = Array.isArray(x) ? x.map((v, i) => lerp(v, (y as V3)[i], t)) : lerp(x as number, y as number, t);
  }
  return out as unknown as Pose;
}
export function sequence(t: number, keys: [number, Pose][]): Pose {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  return mix(keys[i][1], keys[i + 1][1], ease(span(t, keys[i][0], keys[i + 1][0])));
}
export function run(phase: number, k = 1): Pose {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return pose({
    hips: [0.16 * k, s * 0.14, 0], spine: [0.14 * k, -s * 0.3, 0], neck: [-0.22 * k, s * 0.12, 0],
    lL: [-0.3 * k - 0.85 * k * s, 0, 0.05], lR: [-0.3 * k + 0.85 * k * s, 0, 0.05],
    kL: 0.25 + 1.35 * k * Math.max(0, c), kR: 0.25 + 1.35 * k * Math.max(0, -c),
    fL: 0.25 * k * c, fR: -0.25 * k * c,
    aL: [0.75 * k * s, 0, 0.18], aR: [-0.75 * k * s, 0, 0.18], eL: 0.3 + 1.15 * k, eR: 0.3 + 1.15 * k,
    cL: 1, cR: 1,
  });
}

const THIGH = 1.26;
const SHIN = 1.24;
const FOOT = 0.27;
const UPPER = 0.86;
const FORE = 0.78;
export const HIP = THIGH + SHIN + FOOT;
/** Altura del origen del pecho respecto de la cadera. */
const CHEST = 0.7;
const WAIST = 0.26;
const SHOULDER = new THREE.Vector3(0.54, 0.6, -0.02);

class Limb {
  readonly root = new THREE.Group();
  readonly a = new THREE.Bone();
  readonly b = new THREE.Bone();
  readonly end = new THREE.Bone();
  private skeleton: THREE.Skeleton;
  constructor(private ink: Ink, private l1: number, private l2: number, private bend: number) {
    this.a.rotation.order = 'XZY';
    this.root.add(this.a);
    this.a.add(this.b);
    this.b.position.y = -l1;
    this.b.add(this.end);
    this.end.position.y = -l2;
    this.root.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton([this.a, this.b, this.end]);
  }
  /** Tubo que dobla con la articulación: piel, manga o pantalón. */
  tube(rings: Ring[], m: THREE.Material, o: { line?: number; open?: boolean; p?: number } = {}): THREE.Group {
    const g = this.ink.keep(loft(rings, { seg: 20, sub: 6, ...o }));
    const p = g.attributes.position;
    const si = new Uint16Array(p.count * 4);
    const sw = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const w = ease(span(p.getY(i), -this.l1 + this.bend, -this.l1 - this.bend));
      si.set([0, 1, 0, 0], i * 4);
      sw.set([1 - w, w, 0, 0], i * 4);
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const out = new THREE.Group();
    for (const mat of [m, this.ink.line(o.line ?? 0.014)]) {
      const s = new THREE.SkinnedMesh(g, mat);
      s.frustumCulled = false;
      s.castShadow = s.receiveShadow = mat === m;
      s.bind(this.skeleton, new THREE.Matrix4());
      out.add(s);
    }
    this.root.add(out);
    return out;
  }
  dispose() {
    this.skeleton.dispose();
  }
}

interface Hand { group: THREE.Group; curl: (k: number) => void; grip: THREE.Group }

const SKIN = { jugador: '#d9925f', skater: '#efb98c' } as const;

export class Actor {
  readonly root = new THREE.Group();
  readonly hips = new THREE.Group();
  readonly spine = new THREE.Group();
  readonly chest = new THREE.Group();
  readonly neck = new THREE.Group();
  readonly head = new THREE.Group();
  readonly handL: Hand;
  readonly handR: Hand;
  /** La prenda real, colgada del pecho. */
  readonly jersey = new THREE.Group();
  readonly fabric: FabricUniforms = { uTime: { value: 0 }, uWind: { value: 0.006 }, uWorn: { value: 1 } };
  private arms: [Limb, Limb];
  private legs: [Limb, Limb];
  private looks: Record<Look, THREE.Object3D[]> = { basquet: [], traje: [], skate: [], street: [] };
  private faces = {} as Record<Face, THREE.Texture>;
  private skin: THREE.MeshToonMaterial;
  private faceMat!: THREE.MeshToonMaterial;
  private garment?: { dispose(): void };

  constructor(private ink: Ink, readonly who: Who) {
    this.skin = ink.toon(SKIN[who], { dots: 0.26 });
    this.root.add(this.hips);
    this.hips.rotation.order = 'YXZ';
    this.spine.position.y = WAIST;
    this.chest.position.y = CHEST - WAIST;
    this.neck.position.set(0, 0.86, -0.05);
    this.head.position.set(0, 0.52, 0.05);
    this.head.scale.setScalar(1.13);
    this.hips.add(this.spine);
    this.spine.add(this.chest);
    this.chest.add(this.neck, this.jersey);
    this.neck.add(this.head);

    this.arms = [1, -1].map((s) => {
      const l = new Limb(ink, UPPER, FORE, 0.13);
      l.root.position.set(SHOULDER.x * s, SHOULDER.y, SHOULDER.z);
      this.chest.add(l.root);
      return l;
    }) as [Limb, Limb];
    this.legs = [1, -1].map((s) => {
      const l = new Limb(ink, THIGH, SHIN, 0.2);
      l.root.position.set(0.2 * s, 0, 0);
      this.hips.add(l.root);
      return l;
    }) as [Limb, Limb];

    this.body();
    [this.handL, this.handR] = this.arms.map((l, i) => this.hand(l, i ? -1 : 1)) as [Hand, Hand];
    this.buildHead();
    if (who === 'jugador') {
      this.basketball();
      this.suit();
    } else {
      this.skate();
      this.streetwear();
    }
    this.face('foco');
  }

  // ---------- Cuerpo ----------
  private body() {
    const { ink, skin } = this;
    this.chest.add(ink.mesh(loft([
      { y: 0.93, rx: 0.15, rf: 0.14, z: -0.05 }, { y: 0.84, rx: 0.24, rf: 0.14, rb: 0.17, z: -0.05 },
      { y: 0.74, rx: 0.48, rf: 0.17, rb: 0.17, z: -0.04 }, { y: 0.6, rx: 0.55, rf: 0.25, rb: 0.2, z: -0.02 },
      { y: 0.4, rx: 0.49, rf: 0.3, rb: 0.21 }, { y: 0.15, rx: 0.45, rf: 0.27, rb: 0.2 },
      { y: -0.2, rx: 0.39, rf: 0.21, rb: 0.17 }, { y: -0.5, rx: 0.38, rf: 0.2, rb: 0.18 },
    ]), skin, 0.012));
    this.neck.add(ink.mesh(loft([
      { y: 0.36, rx: 0.135, rf: 0.14, z: 0.03 }, { y: 0.15, rx: 0.14, rf: 0.14, z: 0.01 }, { y: -0.12, rx: 0.21, rf: 0.16 },
    ]), skin, 0.012));
    for (const l of this.arms) {
      l.tube([
        { y: 0.19, rx: 0.02, rf: 0.02 }, { y: 0.15, rx: 0.12, rf: 0.13 }, { y: 0.03, rx: 0.19, rf: 0.2 }, { y: -0.12, rx: 0.205, rf: 0.205 },
        { y: -0.34, rx: 0.155, rf: 0.175 }, { y: -0.56, rx: 0.145, rf: 0.165 }, { y: -0.8, rx: 0.112, rf: 0.115 },
        { y: -0.96, rx: 0.135, rf: 0.125 }, { y: -1.15, rx: 0.125, rf: 0.11 }, { y: -1.45, rx: 0.08, rf: 0.07 },
        { y: -1.66, rx: 0.075, rf: 0.06 },
      ], skin);
    }
  }

  private hand(l: Limb, side: 1 | -1): Hand {
    const { ink, skin } = this;
    const g = new THREE.Group();
    l.end.add(g);
    g.rotation.order = 'YXZ';
    const palm = loft([
      { y: 0.03, rx: 0.055, rf: 0.07 }, { y: -0.06, rx: 0.055, rf: 0.095 }, { y: -0.17, rx: 0.05, rf: 0.115 }, { y: -0.23, rx: 0.035, rf: 0.105 },
    ], { seg: 14, sub: 3, p: 2.6 });
    g.add(ink.mesh(palm, skin, 0.01));
    const bone = ink.keep(new THREE.CapsuleGeometry(0.028, 0.075, 3, 8));
    const joints: [THREE.Group, number][] = [];
    const finger = (x: number, y: number, z: number, size: number, k: number, tilt: number) => {
      const base = new THREE.Group();
      base.position.set(x, y, z);
      base.rotation.x = tilt;
      let at: THREE.Object3D = base;
      for (let i = 0; i < 2; i++) {
        const j = new THREE.Group();
        if (i) j.position.y = -0.1 * size;
        const m = ink.mesh(bone, skin, 0.009);
        m.position.y = -0.05 * size;
        m.scale.setScalar(size);
        j.add(m);
        at.add(j);
        joints.push([j, k]);
        at = j;
      }
      g.add(base);
    };
    // La palma mira hacia el cuerpo; el pulgar, hacia adelante.
    [0.078, 0.027, -0.026, -0.076].forEach((z, i) => finger(0, -0.21, z, [1, 1.1, 1.04, 0.86][i], 1, 0));
    finger(-0.015 * side, -0.06, 0.1, 1.05, 0.45, -0.75);
    const grip = new THREE.Group();
    grip.position.set(-0.08 * side, -0.2, 0);
    g.add(grip);
    return { group: g, grip, curl: (k) => joints.forEach(([j, w]) => (j.rotation.z = -side * k * w * 1.35)) };
  }

  // ---------- Cabeza ----------
  private buildHead() {
    const { ink, who } = this;
    const shape: Ring[] = [
      { y: 0.4, rx: 0.02, rf: 0.02, z: -0.03 }, { y: 0.375, rx: 0.14, rf: 0.14, rb: 0.16, z: -0.03 },
      { y: 0.29, rx: 0.225, rf: 0.225, rb: 0.27, z: -0.02 }, { y: 0.16, rx: 0.26, rf: 0.27, rb: 0.31, z: -0.01 },
      { y: 0.02, rx: 0.262, rf: 0.275, rb: 0.31 }, { y: -0.1, rx: 0.245, rf: 0.26, rb: 0.27, z: 0.01 },
      { y: -0.2, rx: 0.205, rf: 0.235, rb: 0.2, z: 0.03 }, { y: -0.285, rx: 0.13, rf: 0.17, rb: 0.13, z: 0.07 },
      { y: -0.33, rx: 0.06, rf: 0.09, rb: 0.07, z: 0.12 }, { y: -0.34, rx: 0.01, rf: 0.01, z: 0.13 },
    ];
    const g = frontUv(loft(shape, { seg: 40, sub: 5, p: 2.1 }), -0.3, -0.36, 0.6, 0.78);
    for (const f of ['foco', 'grito', 'sonrisa', 'calma'] as Face[]) this.faces[f] = this.drawFace(f);
    this.faceMat = ink.toon('#ffffff', { map: this.faces.foco, dots: 0.2 });
    this.head.add(ink.mesh(g, this.faceMat, 0.012));

    // Nariz en cuña y orejas.
    const nose = new THREE.BufferGeometry();
    nose.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.07, 0.262, -0.036, -0.065, 0.262, 0.036, -0.065, 0.262, 0, -0.052, 0.335], 3));
    nose.setIndex([0, 1, 3, 0, 3, 2, 1, 2, 3]);
    const flatNose = nose.toNonIndexed();
    flatNose.computeVertexNormals();
    nose.dispose();
    this.head.add(ink.mesh(flatNose, this.skin, 0));
    for (const s of [1, -1]) {
      const ear = ink.mesh(new THREE.SphereGeometry(0.075, 12, 10), this.skin, 0.01);
      ear.scale.set(0.4, 1, 0.65);
      ear.position.set(0.262 * s, 0, -0.02);
      this.head.add(ear);
    }
    this.buildHair(who);
  }

  private spikes(list: { th: number; ph: number; len: number; w: number; lift?: number; sweep?: V3 }[]) {
    // th: giro alrededor de la cabeza (0 = frente); ph: 0 = coronilla.
    const pos: number[] = [];
    for (const s of list) {
      const n = new THREE.Vector3(Math.sin(s.th) * Math.sin(s.ph), Math.cos(s.ph), Math.cos(s.th) * Math.sin(s.ph));
      const base = new THREE.Vector3(n.x * 0.25, 0.1 + n.y * 0.27, n.z * 0.28 - 0.02);
      const dir = n.clone().addScaledVector(new THREE.Vector3(0, 1, 0), s.lift ?? 0);
      if (s.sweep) dir.add(new THREE.Vector3(...s.sweep));
      dir.normalize();
      const t1 = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
      const t2 = new THREE.Vector3().crossVectors(dir, t1);
      const tip = base.clone().addScaledVector(dir, s.len).add(new THREE.Vector3(0, -s.len * 0.12, 0));
      const midP = base.clone().addScaledVector(dir, s.len * 0.45).add(new THREE.Vector3(0, s.len * 0.07, 0));
      const N = 6;
      const ring = (c: THREE.Vector3, r: number) =>
        Array.from({ length: N }, (_, i) => {
          const a = (i / N) * Math.PI * 2;
          return c.clone().addScaledVector(t1, Math.cos(a) * r).addScaledVector(t2, Math.sin(a) * r * 0.62);
        });
      const [A, B] = [ring(base, s.w), ring(midP, s.w * 0.78)];
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        for (const v of [A[i], A[j], B[i], A[j], B[j], B[i], B[i], B[j], tip]) pos.push(v.x, v.y, v.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }

  private buildHair(who: Who) {
    const { ink } = this;
    const mat = ink.toon(who === 'jugador' ? '#1a2350' : '#e9c06a', { dots: 0.3, side: THREE.DoubleSide });
    const cap = loft([
      { y: 0.425, rx: 0.02, rf: 0.02, z: -0.04 }, { y: 0.4, rx: 0.16, rf: 0.15, rb: 0.18, z: -0.04 },
      { y: 0.3, rx: 0.25, rf: 0.24, rb: 0.3, z: -0.03 }, { y: 0.19, rx: 0.282, rf: 0.255, rb: 0.335, z: -0.03 },
      { y: 0.06, rx: 0.276, rf: 0.05, rb: 0.33, z: -0.05 }, { y: -0.08, rx: 0.24, rf: -0.06, rb: 0.27, z: -0.06 },
      { y: -0.15, rx: 0.16, rf: -0.1, rb: 0.2, z: -0.06 },
    ], { seg: 32 });
    this.head.add(ink.mesh(cap, mat, 0.012));
    const s: Parameters<Actor['spikes']>[0] = [];
    if (who === 'jugador') {
      // Jopo peinado hacia arriba y atrás.
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 7 + r; i++) {
          const th = -1.5 + (i / (6 + r)) * 3 + (rnd(r * 9 + i) - 0.5) * 0.2;
          s.push({ th: th + (r > 2 ? Math.PI : 0), ph: 1.08 - Math.min(r, 2) * 0.36 + (r > 2 ? -0.1 : 0), len: 0.33 - r * 0.02 + rnd(i + r * 5) * 0.12, w: 0.085, lift: 0.85, sweep: [0.12, 0, r > 2 ? 0 : 0.1] });
        }
      for (let i = 0; i < 7; i++) s.push({ th: Math.PI + (i - 3) * 0.42, ph: 1.65, len: 0.2, w: 0.08, lift: -0.2 });
    } else {
      for (let i = 0; i < 9; i++) s.push({ th: -1.35 + i * 0.34, ph: 1.12, len: 0.2 + rnd(i) * 0.09, w: 0.07, lift: -1.9, sweep: [i < 5 ? -0.3 : 0.2, 0, 0.1] });
      for (let i = 0; i < 9; i++) s.push({ th: Math.PI - 1.4 + i * 0.35, ph: 1.5, len: 0.33 + rnd(i + 20) * 0.1, w: 0.085, lift: -2.1 });
    }
    const locks = ink.mesh(this.spikes(s), mat, 0);
    // El pelo no proyecta sombra: la cara queda limpia, como en un dibujo.
    locks.children[0].castShadow = false;
    this.head.add(locks);
    if (who === 'jugador') {
      const band = ink.mesh(loft([
        { y: 0.225, rx: 0.283, rf: 0.278, rb: 0.335, z: -0.03 }, { y: 0.19, rx: 0.294, rf: 0.29, rb: 0.346, z: -0.03 }, { y: 0.15, rx: 0.286, rf: 0.288, rb: 0.338, z: -0.03 },
      ], { seg: 32, open: true }), ink.toon('#f39a0b', { side: THREE.DoubleSide }), 0.01);
      this.head.add(band);
      this.looks.basquet.push(band);
    } else {
      const beanie = new THREE.Group();
      const knit = ink.toon('#d4480a');
      beanie.add(
        ink.mesh(loft([
          { y: 0.53, rx: 0.02, rf: 0.02, z: -0.08 }, { y: 0.5, rx: 0.15, rf: 0.14, rb: 0.17, z: -0.08 },
          { y: 0.4, rx: 0.26, rf: 0.24, rb: 0.3, z: -0.06 }, { y: 0.24, rx: 0.3, rf: 0.285, rb: 0.36, z: -0.04 },
        ], { seg: 32 }), knit, 0.012),
        ink.mesh(loft([
          { y: 0.27, rx: 0.315, rf: 0.3, rb: 0.372, z: -0.04 }, { y: 0.19, rx: 0.322, rf: 0.315, rb: 0.38, z: -0.04 }, { y: 0.13, rx: 0.31, rf: 0.305, rb: 0.366, z: -0.04 },
        ], { seg: 32, open: true, p: 2.1 }), ink.toon('#a83505', { side: THREE.DoubleSide }), 0.012)
      );
      this.head.add(beanie);
      this.looks.skate.push(beanie);
      this.looks.street.push(beanie);
    }
  }

  /** Rasgos a pincel: cejas gruesas, párpado marcado, sombra bajo el pómulo. */
  private drawFace(f: Face) {
    const base = SKIN[this.who];
    const W = 1000;
    const H = 1300;
    return this.ink.canvas(W, H, (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, W, H);
      const X = (x: number) => W / 2 + x;
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = c.fillStyle = INK;
      const stroke = (w: number, draw: () => void) => {
        c.lineWidth = w;
        c.beginPath();
        draw();
        c.stroke();
      };
      const EY = 640;
      for (const s of [1, -1]) {
        const x = (v: number) => X(v * s);
        const angry = f === 'foco' || f === 'grito';
        c.fillStyle = INK;
        c.beginPath();
        if (angry) {
          c.moveTo(x(62), EY - 62); c.quadraticCurveTo(x(170), EY - 118, x(312), EY - 142);
          c.quadraticCurveTo(x(190), EY - 158, x(56), EY - 104);
        } else {
          c.moveTo(x(78), EY - 100); c.quadraticCurveTo(x(185), EY - 158, x(316), EY - 100);
          c.quadraticCurveTo(x(190), EY - 188, x(74), EY - 134);
        }
        c.closePath();
        c.fill();
        if (f === 'calma') {
          stroke(17, () => { c.moveTo(x(92), EY); c.quadraticCurveTo(x(180), EY + 42, x(288), EY - 6); });
          stroke(8, () => { c.moveTo(x(250), EY + 16); c.lineTo(x(272), EY + 40); });
        } else {
          const open = f === 'grito' ? 1.25 : f === 'sonrisa' ? 0.95 : 0.9;
          c.save();
          c.beginPath();
          c.moveTo(x(80), EY + 26); c.quadraticCurveTo(x(150), EY - 74 * open, x(300), EY - 34);
          c.quadraticCurveTo(x(262), EY + 58 * open, x(150), EY + 50 * open);
          c.closePath();
          c.fillStyle = '#fffdf6';
          c.fill();
          c.clip();
          c.fillStyle = this.who === 'jugador' ? '#a85a12' : '#2a6f8f';
          c.beginPath(); c.ellipse(x(188), EY + 4, 48, 60, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = INK;
          c.beginPath(); c.ellipse(x(188), EY + 4, 23, 32, 0, 0, Math.PI * 2); c.fill();
          c.fillRect(Math.min(x(120), x(260)), EY - 74, 140, 34);
          c.fillStyle = '#fff';
          c.beginPath(); c.arc(X(188 * s - 15), EY - 14, 11, 0, Math.PI * 2); c.fill();
          c.restore();
          stroke(22, () => { c.moveTo(x(76), EY + 24); c.quadraticCurveTo(x(150), EY - 76 * open, x(308), EY - 36); });
          stroke(8, () => { c.moveTo(x(150), EY + 51 * open); c.quadraticCurveTo(x(240), EY + 58 * open, x(290), EY - 6); });
          stroke(7, () => { c.moveTo(x(124), EY - 70); c.quadraticCurveTo(x(185), EY - 98, x(286), EY - 74); });
        }
        // Trazos de sombra del pómulo.
        for (let i = 0; i < 4; i++) stroke(6, () => { c.moveTo(x(262 + i * 25), EY + 150 + i * 5); c.lineTo(x(222 + i * 25), EY + 246 - i * 7); });
      }
      c.strokeStyle = INK;
      stroke(9, () => { c.moveTo(X(38), EY + 158); c.quadraticCurveTo(X(12), EY + 184, X(-30), EY + 162); });
      const MY = EY + 282;
      if (f === 'grito') {
        c.fillStyle = '#5b1020';
        c.beginPath(); c.moveTo(X(-112), MY - 34); c.quadraticCurveTo(X(0), MY - 62, X(112), MY - 34);
        c.quadraticCurveTo(X(84), MY + 88, X(0), MY + 92); c.quadraticCurveTo(X(-84), MY + 88, X(-112), MY - 34); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.moveTo(X(-98), MY - 34); c.quadraticCurveTo(X(0), MY - 54, X(98), MY - 34); c.lineTo(X(88), MY - 6); c.quadraticCurveTo(X(0), MY - 22, X(-88), MY - 6); c.fill();
        stroke(13, () => { c.moveTo(X(-112), MY - 34); c.quadraticCurveTo(X(0), MY - 62, X(112), MY - 34); c.quadraticCurveTo(X(84), MY + 88, X(0), MY + 92); c.quadraticCurveTo(X(-84), MY + 88, X(-112), MY - 34); });
      } else if (f === 'foco') {
        stroke(13, () => { c.moveTo(X(-92), MY + 6); c.quadraticCurveTo(X(0), MY - 16, X(92), MY + 4); });
        stroke(7, () => { c.moveTo(X(-34), MY + 48); c.lineTo(X(36), MY + 47); });
      } else {
        stroke(13, () => { c.moveTo(X(-98), MY + 2); c.quadraticCurveTo(X(10), MY + 40, X(118), MY - 26); });
        stroke(8, () => { c.moveTo(X(112), MY - 46); c.quadraticCurveTo(X(136), MY - 26, X(128), MY - 4); });
        stroke(7, () => { c.moveTo(X(-26), MY + 62); c.lineTo(X(40), MY + 60); });
      }
    });
  }

  // ---------- Ropa ----------
  private wear(look: Look, parent: THREE.Object3D, ...o: THREE.Object3D[]) {
    parent.add(...o);
    this.looks[look].push(...o);
  }

  private shoe(look: Look, main: string, accent: string, sole: string, high: boolean, dress = false) {
    const { ink } = this;
    const up = ink.toon(main);
    const ac = ink.toon(accent);
    const so = ink.toon(sole);
    // Suela y capellada se arman acostadas (el largo es el eje vertical del corte).
    const lay = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);
    const soleG = lay(loft([
      { y: -0.27, rx: 0.02, rf: 0.045 }, { y: -0.25, rx: 0.1, rf: 0.05 }, { y: -0.1, rx: 0.135, rf: 0.05 }, { y: 0.15, rx: 0.13, rf: 0.045 },
      { y: 0.4, rx: 0.155, rf: 0.045 }, { y: 0.56, rx: dress ? 0.08 : 0.125, rf: 0.045 }, { y: 0.63, rx: 0.02, rf: 0.035 },
    ], { p: 3.4 }));
    const upG = lay(loft([
      { y: -0.25, rx: 0.03, rf: 0.05, z: -0.12 }, { y: -0.22, rx: 0.1, rf: 0.13, z: -0.14 }, { y: -0.05, rx: 0.125, rf: 0.17, z: -0.16 },
      { y: 0.14, rx: 0.12, rf: 0.14, z: -0.13 }, { y: 0.34, rx: 0.14, rf: 0.095, z: -0.09 }, { y: 0.52, rx: dress ? 0.085 : 0.12, rf: 0.07, z: -0.07 }, { y: 0.6, rx: 0.03, rf: 0.03, z: -0.06 },
    ], { p: 2.5 }));
    for (const l of this.legs) {
      const g = new THREE.Group();
      const s = ink.mesh(soleG, so, 0.012);
      s.position.y = -FOOT + 0.05;
      const u = ink.mesh(upG, up, 0.012);
      u.position.y = -FOOT + 0.07;
      g.add(s, u);
      if (high) {
        const collar = ink.mesh(loft([{ y: 0.17, rx: 0.13, rf: 0.14 }, { y: 0.08, rx: 0.122, rf: 0.135 }, { y: -0.1, rx: 0.125, rf: 0.16 }], { p: 2.3 }), ac, 0.012);
        collar.position.z = -0.03;
        g.add(collar);
      }
      if (!dress) {
        for (let i = 0; i < 4; i++) {
          const lace = ink.mesh(new THREE.CapsuleGeometry(0.014, 0.12, 2, 6), so, 0.007);
          lace.rotation.z = Math.PI / 2;
          lace.position.set(0, 0.012 - i * 0.034, 0.12 + i * 0.07);
          g.add(lace);
        }
        for (const sd of [1, -1]) {
          const stripe = ink.mesh(new THREE.CapsuleGeometry(0.022, 0.2, 2, 6), ac, 0.007);
          stripe.position.set(0.125 * sd, -0.12, 0.1);
          stripe.rotation.set(1.05, 0, 0);
          g.add(stripe);
        }
      }
      this.wear(look, l.end, g);
    }
  }

  private pants(look: Look, color: string, wide: number, hem: number) {
    const { ink } = this;
    const m = ink.toon(color, { side: THREE.DoubleSide });
    for (const l of this.legs) {
      const t = l.tube([
        { y: 0.12, rx: 0.2, rf: 0.22 }, { y: -0.1, rx: 0.25 + wide * 0.3, rf: 0.25 + wide * 0.2, rb: 0.27 + wide * 0.2 },
        { y: -0.6, rx: 0.19 + wide * 0.7, rf: 0.21 + wide * 0.7 }, { y: -1.2, rx: 0.15 + wide, rf: 0.16 + wide },
        { y: -1.7, rx: 0.14 + wide, rf: 0.155 + wide }, { y: -2.2, rx: 0.12 + wide * 0.95, rf: 0.135 + wide * 0.95 },
        { y: hem, rx: 0.13 + wide, rf: 0.15 + wide },
      ], m, { open: true, p: 2.3 });
      this.looks[look].push(t);
    }
    this.wear(look, this.hips, ink.mesh(loft([
      { y: 0.42, rx: 0.4, rf: 0.24, rb: 0.23 }, { y: 0.2, rx: 0.43, rf: 0.25, rb: 0.27 }, { y: -0.05, rx: 0.44, rf: 0.24, rb: 0.29 }, { y: -0.22, rx: 0.3, rf: 0.16, rb: 0.19 },
    ]), m, 0.012));
  }

  private bareLegs(look: Look, sock: string) {
    for (const l of this.legs) {
      this.looks[look].push(
        l.tube([
          { y: 0, rx: 0.2, rf: 0.21 }, { y: -0.4, rx: 0.2, rf: 0.22 }, { y: -0.9, rx: 0.15, rf: 0.165 }, { y: -1.22, rx: 0.128, rf: 0.145, rb: 0.12 },
          { y: -1.42, rx: 0.128, rf: 0.12, rb: 0.15 }, { y: -1.68, rx: 0.14, rf: 0.11, rb: 0.18 }, { y: -2.05, rx: 0.1, rf: 0.095, rb: 0.11 }, { y: -2.45, rx: 0.085, rf: 0.085 },
        ], this.skin),
        l.tube([{ y: -1.78, rx: 0.142, rf: 0.115, rb: 0.182 }, { y: -2.05, rx: 0.115, rf: 0.11, rb: 0.125 }, { y: -2.44, rx: 0.1, rf: 0.105 }], this.ink.toon(sock))
      );
    }
  }

  private basketball() {
    const { ink } = this;
    this.bareLegs('basquet', '#ffffff');
    const short = ink.toon('#f4f1ea', { side: THREE.DoubleSide });
    const trim = ink.toon('#7ba4d5', { side: THREE.DoubleSide });
    this.legs.forEach((l, i) => {
      const t = l.tube([
        { y: 0.14, rx: 0.2, rf: 0.24 }, { y: -0.1, rx: 0.28, rf: 0.29, rb: 0.31 }, { y: -0.6, rx: 0.315, rf: 0.33 }, { y: -1.06, rx: 0.335, rf: 0.35 },
      ], short, { open: true, p: 2.4 });
      const hem = l.tube([{ y: -0.97, rx: 0.342, rf: 0.357 }, { y: -1.09, rx: 0.35, rf: 0.365 }], trim, { open: true, p: 2.4, line: 0.01 });
      const side = ink.mesh(new THREE.BoxGeometry(0.02, 0.92, 0.2), trim, 0.008);
      side.position.set((i ? -1 : 1) * 0.305, -0.5, 0);
      l.a.add(side);
      this.looks.basquet.push(t, hem, side);
    });
    this.wear('basquet', this.hips,
      ink.mesh(loft([
        { y: 0.22, rx: 0.495, rf: 0.3, rb: 0.28 }, { y: 0.1, rx: 0.5, rf: 0.31, rb: 0.32 }, { y: -0.08, rx: 0.49, rf: 0.29, rb: 0.33 }, { y: -0.24, rx: 0.34, rf: 0.18, rb: 0.2 },
      ]), short, 0.012),
      ink.mesh(loft([{ y: 0.26, rx: 0.5, rf: 0.305, rb: 0.285 }, { y: 0.14, rx: 0.51, rf: 0.315, rb: 0.31 }], { open: true }), trim, 0.01)
    );
    this.shoe('basquet', '#ffffff', '#4d86c6', '#ffffff', true);
    const wrist = this.arms[1].tube([{ y: -1.36, rx: 0.108, rf: 0.1 }, { y: -1.45, rx: 0.112, rf: 0.102 }, { y: -1.54, rx: 0.1, rf: 0.09 }], ink.toon('#f39a0b'));
    this.looks.basquet.push(wrist, this.jersey);
  }

  private sleeves(look: Look, color: string, wide: number, end: number, line?: string) {
    const m = this.ink.toon(color, { side: THREE.DoubleSide });
    for (const l of this.arms) {
      const all: Ring[] = [
        { y: 0.215, rx: 0.01, rf: 0.01 }, { y: 0.18, rx: 0.13, rf: 0.14 }, { y: 0.05, rx: 0.215 + wide * 0.2, rf: 0.225 + wide * 0.3 }, { y: -0.14, rx: 0.225 + wide * 0.6, rf: 0.235 + wide * 0.6 },
        { y: -0.45, rx: 0.19 + wide, rf: 0.2 + wide }, { y: -0.86, rx: 0.15 + wide, rf: 0.155 + wide }, { y: -1.2, rx: 0.14 + wide * 0.8, rf: 0.135 + wide * 0.8 }, { y: -1.56, rx: 0.108 + wide * 0.6, rf: 0.1 + wide * 0.6 },
      ];
      const rings = all.filter((r) => r.y > end);
      const lastR = all.find((r) => r.y <= end) ?? all[all.length - 1];
      rings.push({ ...lastR, y: end });
      this.looks[look].push(l.tube(rings, m, { open: true }));
      if (line) this.looks[look].push(l.tube([{ y: end + 0.02, rx: 0.1 + wide * 0.3, rf: 0.092 + wide * 0.3 }, { y: end - 0.06, rx: 0.098 + wide * 0.3, rf: 0.09 + wide * 0.3 }], this.ink.toon(line), { open: true }));
    }
  }

  /** Solapa o borde que acompaña la abertura de una campera. */
  private lapel(rings: Ring[], color: string, width: (t: number) => number) {
    const g: THREE.Object3D[] = [];
    const m = this.ink.toon(color, { side: THREE.DoubleSide });
    for (const s of [1, -1]) {
      const pos: number[] = [];
      const idx: number[] = [];
      rings.forEach((r, i) => {
        const at = (extra: number, off: number) => {
          const a = Math.PI / 2 - s * ((r.gap ?? 0) + extra);
          return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.91 * (r.rx + off), r.y, Math.sin(a) ** 0.91 * (r.rf + off) + (r.z ?? 0)];
        };
        pos.push(...at(-0.02, 0.012), ...at(width(i / (rings.length - 1)), 0.03));
        if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
      });
      const b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      b.setIndex(idx);
      b.computeVertexNormals();
      g.push(this.ink.mesh(b, m, 0));
      const edge = new THREE.CatmullRomCurve3(rings.map((_, i) => new THREE.Vector3(...pos.slice(i * 6 + 3, i * 6 + 6))));
      g.push(this.ink.mesh(new THREE.TubeGeometry(edge, 24, 0.009, 5), this.ink.flat(INK), 0));
    }
    return g;
  }

  private suit() {
    const { ink } = this;
    const navy = '#16255e';
    this.pants('traje', navy, 0.035, -2.42);
    this.shoe('traje', '#23140d', '#23140d', '#0b0b12', false, true);
    this.sleeves('traje', navy, 0.02, -1.46, '#ffffff');
    // Camisa con dos botones abiertos.
    this.wear('traje', this.chest,
      ink.mesh(loft([
        { y: 0.92, rx: 0.2, rf: 0.17, rb: 0.17, z: -0.05, gap: 0.42 }, { y: 0.8, rx: 0.35, rf: 0.19, rb: 0.2, z: -0.04, gap: 0.32 }, { y: 0.6, rx: 0.56, rf: 0.29, rb: 0.23, gap: 0.12 },
        { y: 0.42, rx: 0.51, rf: 0.33, rb: 0.24, gap: 0.004 }, { y: 0.15, rx: 0.47, rf: 0.3, rb: 0.23, gap: 0.004 }, { y: -0.3, rx: 0.42, rf: 0.25, rb: 0.22, gap: 0.004 },
      ]), ink.toon('#ffffff', { side: THREE.DoubleSide }), 0.01)
    );
    const jacket: Ring[] = [
      { y: 0.93, rx: 0.22, rf: 0.18, rb: 0.2, z: -0.06, gap: 1.15 }, { y: 0.82, rx: 0.42, rf: 0.21, rb: 0.23, z: -0.05, gap: 0.85 }, { y: 0.7, rx: 0.63, rf: 0.29, rb: 0.27, z: -0.03, gap: 0.62 },
      { y: 0.5, rx: 0.63, rf: 0.38, rb: 0.3, gap: 0.48 }, { y: 0.2, rx: 0.56, rf: 0.38, rb: 0.29, gap: 0.3 }, { y: -0.15, rx: 0.49, rf: 0.33, rb: 0.27, gap: 0.09 },
      { y: -0.5, rx: 0.52, rf: 0.34, rb: 0.32, gap: 0.12 }, { y: -0.95, rx: 0.56, rf: 0.35, rb: 0.37, gap: 0.34 },
    ];
    const cloth = ink.toon(navy, { side: THREE.DoubleSide });
    this.wear('traje', this.chest, ink.mesh(loft(jacket, { seg: 40 }), cloth, 0.013), ...this.lapel(jacket.slice(0, 6), '#0a1338', (t) => 0.42 * Math.sin(Math.PI * (0.25 + t * 0.72))));
    for (const s of [1, -1]) {
      const collar = ink.mesh(new THREE.BoxGeometry(0.2, 0.13, 0.02), ink.toon('#ffffff'), 0.01);
      collar.position.set(0.13 * s, 0.88, 0.11);
      collar.rotation.set(-0.5, 0.55 * s, -0.62 * s);
      this.wear('traje', this.chest, collar);
    }
    const pocket = ink.mesh(new THREE.ConeGeometry(0.055, 0.12, 4), ink.toon('#f39a0b'), 0.008);
    pocket.position.set(0.33, 0.43, 0.33);
    pocket.rotation.set(0.1, 0.35, 0.1);
    const button = ink.mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12), ink.toon('#0a1338'), 0.006);
    button.position.set(0.02, -0.16, 0.345);
    button.rotation.x = Math.PI / 2;
    this.wear('traje', this.chest, pocket, button);
  }

  private tee(look: Look, color: string, print?: string) {
    const { ink } = this;
    const m = ink.toon(color, { side: THREE.DoubleSide });
    this.sleeves(look, color, 0.075, -0.68);
    this.wear(look, this.chest,
      ink.mesh(loft([
        { y: 0.88, rx: 0.2, rf: 0.17, rb: 0.17, z: -0.05 }, { y: 0.8, rx: 0.38, rf: 0.2, rb: 0.21, z: -0.05 }, { y: 0.66, rx: 0.62, rf: 0.29, rb: 0.26, z: -0.02 },
        { y: 0.4, rx: 0.61, rf: 0.37, rb: 0.28 }, { y: 0, rx: 0.57, rf: 0.36, rb: 0.29 }, { y: -0.5, rx: 0.56, rf: 0.34, rb: 0.31 }, { y: -1.0, rx: 0.58, rf: 0.35, rb: 0.34 },
      ], { open: true, seg: 36 }), m, 0.013),
      ink.mesh(new THREE.TorusGeometry(0.19, 0.03, 8, 28).rotateX(Math.PI / 2 + 0.2).translate(0, 0.885, -0.03), ink.toon('#111a3a'), 0.008)
    );
    if (!print) return;
    // Estampa curvada sobre el pecho.
    const g = new THREE.CylinderGeometry(0.62, 0.62, 0.62, 20, 1, true, -0.5, 1);
    const map = ink.keep(new THREE.TextureLoader().load(print));
    map.colorSpace = THREE.SRGBColorSpace;
    const p = ink.mesh(g, ink.toon('#ffffff', { map, transparent: true, alphaTest: 0.4, dots: 0 }), 0);
    p.position.set(0, 0.24, -0.235);
    this.wear(look, this.chest, p);
  }

  private skate() {
    this.tee('skate', '#f39a0b', '/assets/cutouts/isotipo.webp');
    this.pants('skate', '#3f5f97', 0.12, -2.4);
    this.shoe('skate', '#101736', '#f6dbaf', '#f6dbaf', false);
  }

  private streetwear() {
    const { ink } = this;
    this.tee('street', '#10183a');
    this.pants('street', '#c8ae83', 0.1, -2.38);
    this.shoe('street', '#ffffff', '#d4480a', '#ffffff', false);
    this.sleeves('street', '#02207a', 0.1, -1.4);
    const coat: Ring[] = [
      { y: 0.95, rx: 0.24, rf: 0.2, rb: 0.22, z: -0.07, gap: 1.1 }, { y: 0.82, rx: 0.46, rf: 0.25, rb: 0.26, z: -0.05, gap: 0.8 }, { y: 0.68, rx: 0.69, rf: 0.34, rb: 0.32, z: -0.02, gap: 0.62 },
      { y: 0.4, rx: 0.68, rf: 0.43, rb: 0.34, gap: 0.52 }, { y: 0, rx: 0.64, rf: 0.42, rb: 0.35, gap: 0.5 }, { y: -0.55, rx: 0.63, rf: 0.41, rb: 0.37, gap: 0.5 }, { y: -1.12, rx: 0.66, rf: 0.43, rb: 0.4, gap: 0.55 },
    ];
    this.wear('street', this.chest, ink.mesh(loft(coat, { seg: 40 }), ink.toon('#02207a', { side: THREE.DoubleSide }), 0.013), ...this.lapel(coat, '#f39a0b', () => 0.1));
    const chain = ink.mesh(new THREE.TorusGeometry(0.24, 0.016, 8, 40, Math.PI * 1.2).rotateZ(Math.PI * 0.9), ink.toon('#ffcf5c', { dots: 0 }), 0.007);
    chain.scale.set(1, 1.25, 1);
    chain.position.set(0, 0.62, 0.3);
    chain.rotation.x = -0.46;
    this.wear('street', this.chest, chain);
  }

  // ---------- Uso ----------
  async loadJersey(base: string, aniso: number) {
    const g = await buildGarment(base, aniso, this.fabric);
    this.garment = g;
    this.jersey.add(g.group);
  }

  look(l: Look) {
    for (const k of Object.keys(this.looks) as Look[]) if (k !== l) this.looks[k].forEach((o) => (o.visible = false));
    this.looks[l].forEach((o) => (o.visible = true));
  }

  face(f: Face) {
    this.faceMat.map = this.faces[f];
  }

  /** Aplica la pose. Con `ground`, baja o sube el cuerpo hasta apoyar el pie más bajo en ese nivel. */
  apply(p: Pose, ground: number | null = 0) {
    this.hips.rotation.set(...p.hips);
    this.spine.rotation.set(...p.spine);
    this.neck.rotation.set(p.neck[0] * 0.5, p.neck[1] * 0.5, p.neck[2] * 0.5);
    this.head.rotation.set(p.neck[0] * 0.5, p.neck[1] * 0.5, p.neck[2] * 0.5);
    const limb = (l: Limb, r: V3, s: number, bend: number) => {
      l.a.rotation.set(r[0], r[1] * s, r[2] * s);
      l.b.rotation.set(bend, 0, 0);
    };
    limb(this.arms[0], p.aL, 1, -p.eL);
    limb(this.arms[1], p.aR, -1, -p.eR);
    limb(this.legs[0], p.lL, 1, p.kL);
    limb(this.legs[1], p.lR, -1, p.kR);
    this.legs[0].end.rotation.x = p.fL;
    this.legs[1].end.rotation.x = p.fR;
    this.handL.group.rotation.set(...p.hL);
    this.handR.group.rotation.set(p.hR[0], -p.hR[1], -p.hR[2]);
    this.handL.curl(p.cL);
    this.handR.curl(p.cR);
    this.hips.position.y = HIP;
    if (ground !== null) {
      this.root.updateMatrixWorld(true);
      const v = new THREE.Vector3();
      let low = Infinity;
      for (const l of this.legs) for (const z of [-0.22, 0.52]) low = Math.min(low, v.set(0, -FOOT, z).applyMatrix4(l.end.matrixWorld).y);
      this.hips.position.y += ground - low;
    }
    this.root.updateMatrixWorld(true);
  }

  /** Lleva la muñeca a un punto del mundo; `pole` dice hacia dónde apunta el codo. */
  reach(side: 'L' | 'R', target: THREE.Vector3, pole: THREE.Vector3, weight = 1) {
    if (weight <= 0) return;
    const l = this.arms[side === 'L' ? 0 : 1];
    this.root.updateMatrixWorld(true);
    const inv = l.root.matrixWorld.clone().invert();
    const t = target.clone().applyMatrix4(inv);
    const pl = pole.clone().transformDirection(inv);
    const d = Math.min(t.length(), (UPPER + FORE) * 0.998);
    const dir = t.clone().normalize();
    const along = (UPPER ** 2 - FORE ** 2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, UPPER ** 2 - along ** 2));
    const side1 = pl.addScaledVector(dir, -pl.dot(dir)).normalize();
    const elbow = dir.clone().multiplyScalar(along).addScaledVector(side1, h);
    const up = elbow.clone().normalize();
    const fore = dir.clone().multiplyScalar(d).sub(elbow).normalize();
    const y = up.clone().negate();
    const z = fore.clone().addScaledVector(up, -fore.dot(up)).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
    l.a.quaternion.slerp(q, weight);
    l.b.rotation.x = lerp(l.b.rotation.x, -Math.acos(THREE.MathUtils.clamp(up.dot(fore), -1, 1)), weight);
    this.root.updateMatrixWorld(true);
  }

  dispose() {
    [...this.arms, ...this.legs].forEach((l) => l.dispose());
    this.garment?.dispose();
  }
}
