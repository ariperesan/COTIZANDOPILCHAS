import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clamp01 } from '../ease';

/**
 * Jugador 3D con esqueleto (Microsoft Rocketbox, licencia MIT en public/assets/modelos/jugador).
 * Las posiciones están en centímetros del modelo: el aro queda en z = 0 y él corre hacia +z.
 */
const DIR = '/assets/modelos/jugador/';
export const SCALE = 0.11;
type P = [number, number, number];
type Key<T> = [number, T];
const V = (p: P) => new THREE.Vector3(...p);

/** Curva suave (Hermite) que pasa por todas las claves. */
function track(keys: Key<P>[], t: number): THREE.Vector3 {
  if (t <= keys[0][0]) return V(keys[0][1]);
  const last = keys.length - 1;
  if (t >= keys[last][0]) return V(keys[last][1]);
  const i = keys.findIndex((k) => k[0] > t) - 1;
  const [t0, a] = keys[i];
  const [t1, b] = keys[i + 1];
  const h = t1 - t0;
  const u = (t - t0) / h;
  const slope = (j: number, c: number) => (j <= 0 || j >= last ? 0 : (keys[j + 1][1][c] - keys[j - 1][1][c]) / (keys[j + 1][0] - keys[j - 1][0]));
  const at = (c: number) => {
    // Sin pasarse de largo cuando la clave es un tope.
    const d = (b[c] - a[c]) / h;
    const lim = (m: number) => (d === 0 || m * d < 0 ? 0 : Math.sign(m) * Math.min(Math.abs(m), Math.abs(d) * 3));
    const [m0, m1] = [lim(slope(i, c)) * h, lim(slope(i + 1, c)) * h];
    const [u2, u3] = [u * u, u * u * u];
    return (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * m1;
  };
  return new THREE.Vector3(at(0), at(1), at(2));
}

const PELVIS: Key<P>[] = [[1.3, [15, 85, -610]], [1.4, [15, 84, -560]], [1.55, [15, 86, -480]], [1.72, [15, 82, -395]], [1.9, [15, 77, -305]], [2.05, [15, 92, -232]], [2.35, [15, 137, -165]], [2.7, [15, 174, -108]], [3, [15, 194, -64]], [3.2, [14, 192, -42]], [3.45, [15, 175, -44]], [3.9, [15, 171, -38]], [4.3, [15, 171, -47]], [4.9, [15, 171, -43]]];
/** Inclinación, giro y ladeo de la cadera. */
const HIP: Key<P>[] = [[1.4, [0.2, 0.1, 0]], [1.72, [0.18, -0.12, 0]], [1.9, [0.02, -0.1, 0]], [2.05, [0.05, -0.12, 0.03]], [2.7, [0.02, -0.3, 0.05]], [3.2, [0.28, 0.12, 0]], [3.5, [-0.05, 0.05, 0]], [3.9, [-0.32, 0, 0]], [4.35, [0.12, 0, 0]], [4.9, [0, 0, 0]]];
const SPINE: Key<P>[] = [[1.4, [0.2, -0.15, 0]], [1.72, [0.3, 0.1, 0]], [2.05, [0, -0.1, 0]], [2.7, [-0.3, -0.45, -0.1]], [2.95, [-0.2, -0.3, -0.1]], [3.2, [0.3, 0.25, -0.12]], [3.5, [0.05, 0.1, -0.12]], [4.9, [0.05, 0.05, -0.12]]];
const FOOT_L: Key<P>[] = [[1.4, [22, 40, -640]], [1.55, [22, 56, -535]], [1.7, [22, 34, -375]], [1.84, [22, 11, -268]], [2, [22, 12, -262]], [2.08, [22, 24, -256]], [2.35, [24, 62, -212]], [2.7, [27, 98, -158]], [3, [28, 114, -112]], [3.2, [26, 110, -72]], [3.45, [24, 99, -34]], [3.9, [24, 97, 0]], [4.35, [24, 94, -66]], [4.9, [24, 93, -44]]];
const FOOT_R: Key<P>[] = [[1.4, [8, 20, -520]], [1.46, [8, 11, -503]], [1.58, [8, 12, -500]], [1.68, [8, 34, -492]], [1.82, [8, 55, -400]], [1.95, [8, 56, -290]], [2.1, [8, 74, -196]], [2.35, [6, 98, -130]], [2.7, [4, 128, -84]], [3, [2, 134, -66]], [3.2, [4, 114, -62]], [3.45, [6, 98, -28]], [3.9, [6, 100, 12]], [4.35, [6, 95, -58]], [4.9, [6, 93, -42]]];
const TOES_L: Key<P>[] = [[1.4, [1.2, 0, 0]], [1.7, [0.1, 0, 0]], [1.84, [0, 0, 0]], [1.98, [0.15, 0, 0]], [2.1, [0.9, 0, 0]], [2.7, [0.9, 0, 0]], [4.9, [0.7, 0, 0]]];
const TOES_R: Key<P>[] = [[1.4, [-0.1, 0, 0]], [1.46, [0, 0, 0]], [1.58, [0.3, 0, 0]], [1.7, [1.1, 0, 0]], [1.95, [0.6, 0, 0]], [2.7, [0.5, 0, 0]], [4.9, [0.75, 0, 0]]];
const HAND_R: Key<P>[] = [[1.4, [-6, 98, -528]], [1.72, [6, 100, -362]], [1.9, [3, 112, -272]], [2.05, [-4, 142, -205]], [2.35, [-14, 212, -140]], [2.7, [-20, 264, -128]], [2.93, [-17, 287, -98]], [3.1, [-5, 305, -34]], [3.2, [0, 299, -9]], [3.32, [0, 283, -25]], [4.9, [0, 282, -27]]];
const HAND_L: Key<P>[] = [[1.4, [32, 96, -540]], [1.72, [25, 98, -362]], [1.9, [22, 110, -272]], [2.05, [19, 141, -205]], [2.2, [26, 166, -172]], [2.4, [46, 176, -130]], [2.7, [62, 200, -88]], [3, [60, 212, -46]], [3.2, [58, 196, -30]], [3.5, [52, 162, -24]], [3.9, [47, 138, -40]], [4.9, [45, 133, -44]]];
/** Orientación de las manos: hacia dónde van los dedos y hacia dónde mira la palma. */
const GRIP_R: Key<[P, P]>[] = [[1.4, [[0.1, -0.2, 1], [0.7, 0.5, 0.2]]], [2.05, [[0.1, 0.4, 1], [0.8, 0.2, 0.1]]], [2.35, [[0.1, 1, 0.3], [0.3, -0.2, 1]]], [2.7, [[0, 0.8, -0.6], [0, 0.5, 0.8]]], [2.95, [[0, 1, 0], [0, 0, 1]]], [3.12, [[0, 0.3, 1], [0, -1, 0.3]]], [3.2, [[0, -0.25, 1], [0, -1, -0.25]]], [3.32, [[0, 0.15, 1], [0, -1, 0.15]]]];
const GRIP_L: Key<[P, P]>[] = [[1.4, [[-0.1, -0.2, 1], [-1, 0.2, 0]]], [2.1, [[-0.1, 0.4, 1], [-1, 0.1, 0]]], [2.6, [[0.6, 0.1, 0.8], [0, -1, 0.2]]], [3.3, [[0.3, -0.3, 1], [-0.3, -1, 0]]], [4.2, [[0, -1, 0.2], [-1, 0, 0]]]];
const CURL_R: Key<P>[] = [[3.2, [0.28, 0, 0]], [3.34, [0.95, 0, 0]]];

/** Terna de ejes a partir de una dirección y una referencia. */
function basis(dir: THREE.Vector3, ref: THREE.Vector3) {
  const x = dir.clone().normalize();
  const z = new THREE.Vector3().crossVectors(x, ref).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z));
}

interface Limb { a: THREE.Bone; b: THREE.Bone; c: THREE.Bone; la: number; lb: number; ra: THREE.Quaternion; rb: THREE.Quaternion }

export class Player {
  readonly group = new THREE.Group();
  readonly ball = new THREE.Vector3();
  private rig = new THREE.Group();
  private bones = new Map<string, THREE.Bone>();
  private rest = new Map<THREE.Bone, { q: THREE.Quaternion; p: THREE.Vector3; world: THREE.Quaternion; at: THREE.Vector3 }>();
  private limbs: Record<'armR' | 'armL' | 'legR' | 'legL', Limb>;
  private palms: Record<'R' | 'L', THREE.Quaternion>;

  static async create(renderer: THREE.WebGLRenderer) {
    const tex = new THREE.TextureLoader();
    const names = ['cuerpo', 'cabeza'];
    const [gltf, ...maps] = await Promise.all([
      new GLTFLoader().loadAsync(`${DIR}jugador.glb`),
      ...names.flatMap((n) => ['', '-normal', '-brillo'].map((k) => tex.loadAsync(`${DIR}${n}${k}.webp`))),
    ]);
    maps.forEach((m, i) => {
      m.colorSpace = i % 3 ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      m.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    });
    const skins = names.map((_, i) => new THREE.MeshPhysicalMaterial({
      map: maps[i * 3], normalMap: maps[i * 3 + 1], roughnessMap: maps[i * 3 + 2], roughness: 1, normalScale: new THREE.Vector2(1.1, 1.1),
      specularIntensity: 0.7, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9a70'),
    }));
    return new Player(gltf.scene, Object.fromEntries(names.map((n, i) => [n, skins[i]])));
  }

  private constructor(model: THREE.Object3D, skins: Record<string, THREE.Material>) {
    this.rig.add(model);
    this.group.add(this.rig);
    // Corre hacia el aro, que en la cancha queda hacia -z.
    this.group.rotation.y = Math.PI;
    this.group.scale.setScalar(SCALE);
    model.updateMatrixWorld(true);
    model.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isMesh) {
        m.material = skins[(m.material as THREE.Material).name];
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
      }
      const b = o as THREE.Bone;
      if (b.isBone) this.bones.set(b.name.replace('Bip01_', ''), b);
    });
    this.group.updateMatrixWorld(true);
    const inv = this.group.matrixWorld.clone().invert();
    const turn = this.group.quaternion.clone().invert();
    for (const b of this.bones.values()) this.rest.set(b, { q: b.quaternion.clone(), p: b.position.clone(), world: turn.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())), at: b.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv) });
    const limb = (s: string, names: string[], bend?: THREE.Vector3): Limb => {
      const [a, b, c] = names.map((n) => this.bone(`${s}_${n}`));
      const [pa, pb, pc] = [a, b, c].map((x) => this.rest.get(x)!.at);
      const [u, l] = [pb.clone().sub(pa), pc.clone().sub(pb)];
      const n = bend ?? u.clone().cross(l);
      return { a, b, c, la: u.length(), lb: l.length(), ra: basis(u, n).invert().multiply(this.rest.get(a)!.world), rb: basis(l, n).invert().multiply(this.rest.get(b)!.world) };
    };
    const knee = new THREE.Vector3(1, 0, 0);
    const arm = ['UpperArm', 'Forearm', 'Hand'];
    const leg = ['Thigh', 'Calf', 'Foot'];
    this.limbs = { armR: limb('R', arm), armL: limb('L', arm), legR: limb('R', leg, knee), legL: limb('L', leg, knee) };
    const palm = (s: 'R' | 'L') => {
      const at = (n: string) => this.rest.get(this.bone(`${s}_${n}`))!.at;
      const fingers = at('Finger2').clone().sub(at('Hand'));
      const across = at('Finger1').clone().sub(at('Finger4'));
      const face = s === 'R' ? across.clone().cross(fingers) : fingers.clone().cross(across);
      return basis(fingers, face).invert().multiply(this.rest.get(this.bone(`${s}_Hand`))!.world);
    };
    this.palms = { R: palm('R'), L: palm('L') };
  }

  private bone(n: string) {
    const b = this.bones.get(n);
    if (!b) throw new Error(`Falta el hueso ${n}`);
    return b;
  }

  /** Posición y giro de un hueso medidos en el espacio del jugador. */
  private at(b: THREE.Object3D) {
    return this.group.worldToLocal(b.getWorldPosition(new THREE.Vector3()));
  }
  private turn(b: THREE.Object3D) {
    return this.group.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.getWorldQuaternion(new THREE.Quaternion()));
  }
  private set(b: THREE.Object3D, q: THREE.Quaternion) {
    b.quaternion.copy(this.turn(b.parent!).invert().multiply(q));
    b.updateMatrixWorld(true);
  }
  private spin(b: THREE.Object3D, [x, y, z]: P) {
    this.set(b, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')).multiply(this.turn(b)));
  }

  /** Dobla codo o rodilla para que la punta llegue al objetivo. */
  private reach(l: Limb, target: THREE.Vector3, pole: THREE.Vector3) {
    const from = this.at(l.a);
    const to = target.clone().sub(from);
    const d = Math.min(to.length(), (l.la + l.lb) * 0.992);
    to.normalize();
    const side = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
    const cos = (l.la * l.la + d * d - l.lb * l.lb) / (2 * l.la * d);
    const mid = from.clone().addScaledVector(to, l.la * cos).addScaledVector(side, l.la * Math.sqrt(Math.max(0, 1 - cos * cos)));
    const end = from.clone().addScaledVector(to, d);
    const normal = mid.clone().sub(from).cross(end.clone().sub(mid));
    this.set(l.a, basis(mid.clone().sub(from), normal).multiply(l.ra));
    this.set(l.b, basis(end.clone().sub(mid), normal).multiply(l.rb));
  }

  private grip(keys: Key<[P, P]>[], t: number) {
    const i = Math.max(0, keys.findIndex((k) => k[0] > t) - 1);
    const [a, b] = t >= keys[keys.length - 1][0] ? [keys[keys.length - 1], keys[keys.length - 1]] : [keys[i], keys[i + 1]];
    const q = (k: Key<[P, P]>) => basis(V(k[1][0]), V(k[1][1]));
    const u = b === a ? 0 : clamp01((t - a[0]) / (b[0] - a[0]));
    return q(a).slerp(q(b), u * u * (3 - 2 * u));
  }

  private hand(s: 'R' | 'L', q: THREE.Quaternion, curl: number) {
    const [hand, fore] = [this.bone(`${s}_Hand`), this.bone(`${s}_Forearm`)];
    const want = q.clone().multiply(this.palms[s]);
    // La mitad del giro de la muñeca la hace el antebrazo, como en un brazo de verdad.
    const axis = this.at(hand).sub(this.at(fore)).normalize();
    const diff = want.clone().multiply(this.turn(hand).invert());
    const along = axis.x * diff.x + axis.y * diff.y + axis.z * diff.z;
    let angle = 2 * Math.atan2(along, diff.w);
    if (angle > Math.PI) angle -= 2 * Math.PI;
    if (angle < -Math.PI) angle += 2 * Math.PI;
    this.set(fore, new THREE.Quaternion().setFromAxisAngle(axis, angle * 0.5).multiply(this.turn(fore)));
    this.set(hand, want);
    const [dir, face] = [new THREE.Vector3(1, 0, 0).applyQuaternion(q), new THREE.Vector3(0, 1, 0).applyQuaternion(q)];
    const hinge = dir.clone().cross(face).normalize();
    for (const f of [1, 2, 3, 4]) {
      const spread = (2.5 - f) * 0.1 * (curl < 0.6 ? 1 : 0.2) * (s === 'R' ? 1 : -1);
      for (const j of ['', '1', '2']) {
        const b = this.bone(`${s}_Finger${f}${j}`);
        const bend = new THREE.Quaternion().setFromAxisAngle(hinge, curl);
        if (!j) bend.multiply(new THREE.Quaternion().setFromAxisAngle(face, spread));
        // Cada falange hereda el giro de la anterior.
        this.set(b, bend.multiply(this.turn(b)));
      }
    }
  }

  update(t: number) {
    for (const [b, r] of this.rest) {
      b.quaternion.copy(r.q);
      b.position.copy(r.p);
    }
    const hip = track(PELVIS, t);
    this.rig.position.set(0, 0, 0);
    this.rig.rotation.set(0, 0, 0);
    this.group.updateMatrixWorld(true);
    const root = this.bones.get('Pelvis')!;
    const base = this.rest.get(root)!.at;
    const turn = track(HIP, t);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(turn.x, turn.y, turn.z, 'YXZ'));
    this.rig.quaternion.copy(q);
    this.rig.position.copy(hip).sub(base.clone().applyQuaternion(q));
    this.group.updateMatrixWorld(true);
    const s = track(SPINE, t);
    for (const n of ['Spine', 'Spine1', 'Spine2']) this.spin(this.bone(n), [s.x / 3, s.y / 3, s.z / 3]);

    const [hr, hl] = [track(HAND_R, t), track(HAND_L, t)];
    for (const [side, h, sign] of [['R', hr, -1], ['L', hl, 1]] as const) {
      const lift = clamp01((h.y - this.at(this.bone(`${side}_UpperArm`)).y) / 55);
      this.spin(this.bone(`${side}_Clavicle`), [0, 0, sign * lift * 0.42]);
    }
    const up = clamp01((hr.y - hip.y - 55) / 40);
    this.reach(this.limbs.armR, hr, new THREE.Vector3(-0.8, -0.6 + up * 0.5, -0.5 + up * 0.9));
    this.reach(this.limbs.armL, hl, new THREE.Vector3(0.8, -0.7, -0.5));
    const gr = this.grip(GRIP_R, t);
    this.hand('R', gr, track(CURL_R, t).x);
    this.hand('L', this.grip(GRIP_L, t), 0.24);
    for (const [l, target, toes, side] of [['legR', FOOT_R, TOES_R, 'R'], ['legL', FOOT_L, TOES_L, 'L']] as const) {
      this.reach(this.limbs[l], track(target, t), new THREE.Vector3(side === 'R' ? -0.12 : 0.12, 0.15, 1));
      const foot = this.bone(`${side}_Foot`);
      this.set(foot, new THREE.Quaternion().setFromEuler(new THREE.Euler(track(toes, t).x, 0, 0)).multiply(this.rest.get(foot)!.world));
    }

    // Mira el aro y aprieta los dientes al volcarla.
    const head = this.bone('Head');
    const look = new THREE.Vector3(0, 277, 10).sub(this.at(head)).normalize();
    const ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(this.turn(head).multiply(this.rest.get(head)!.world.clone().invert()));
    const gaze = new THREE.Quaternion().setFromUnitVectors(ahead, look);
    const angle = 2 * Math.acos(Math.min(1, Math.abs(gaze.w)));
    this.set(head, new THREE.Quaternion().slerp(gaze, Math.min(0.8, 0.75 / Math.max(angle, 0.01))).multiply(this.turn(head)));
    this.spin(this.bone('MJaw'), [0.16 * clamp01((t - 2.8) / 0.3), 0, 0]);

    const wrist = this.at(this.bone('R_Hand'));
    this.ball.copy(wrist).addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(gr), 9).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(gr), 13);
    this.group.localToWorld(this.ball);
  }

  /** Centro del pecho en la cancha, para apuntar cámara y luces. */
  chest() {
    return this.bone('Spine2').getWorldPosition(new THREE.Vector3());
  }
}
