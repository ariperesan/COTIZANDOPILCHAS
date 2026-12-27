import * as THREE from 'three';
import { disposeScene, type Cue, type Film } from '../film';
import { ease, lerp, span } from '../ease';
import { Burst, V, bowl, keyLight, label, makeRoom } from './arena';
import { arenaLight, stands } from './court';
import { canvasTexture, rnd } from './skateboard';

/** Medidas en decímetros: disco de 7,6 cm, arco de 1,83 × 1,22 m. */
const PUCK = { r: 0.381, h: 0.254 };
const GOAL = { z: -62, w: 18.3, h: 12.2, d: 10 };
const T = { hit: 1.6, cut: 1.95, net: 2.3, rest: 3.1, end: 5.1 };

function puck() {
  const knurl = canvasTexture(1024, 64, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 1024, 64);
    c.strokeStyle = '#fff';
    c.lineWidth = 2.5;
    for (let i = -8; i < 136; i++) for (const s of [1, -1]) {
      c.beginPath();
      c.moveTo(i * 8, s > 0 ? 10 : 54);
      c.lineTo(i * 8 + 28, s > 0 ? 54 : 10);
      c.stroke();
    }
  }, false);
  const rubber = { roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.6 };
  const top = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#0b0c0f';
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = '#f39a0b';
    c.lineWidth = 12;
    c.beginPath();
    c.arc(256, 256, 196, 0, 7);
    c.stroke();
    c.textAlign = 'center';
    c.fillStyle = '#f39a0b';
    c.font = 'italic 900 118px "Sofia Sans Extra Condensed"';
    c.fillText('COTIZANDO', 256, 250);
    c.fillStyle = '#fff';
    c.fillText('PILCHAS', 256, 352);
  });
  const side = new THREE.MeshPhysicalMaterial({ color: '#0d0e11', bumpMap: knurl, bumpScale: 1.4, ...rubber });
  const face = new THREE.MeshPhysicalMaterial({ map: top, ...rubber });
  const { r, h } = PUCK;
  const m = new THREE.Group();
  const body = new THREE.Mesh(new THREE.LatheGeometry([[0, -h / 2], [r - 0.025, -h / 2], [r, -h / 2 + 0.025], [r, h / 2 - 0.025], [r - 0.025, h / 2], [0, h / 2]].map(([x, y]) => new THREE.Vector2(x, y)), 96), side);
  const print = new THREE.Mesh(new THREE.CircleGeometry(r - 0.03, 64).rotateX(-Math.PI / 2), face);
  print.position.y = h / 2 + 0.002;
  body.castShadow = true;
  m.add(body, print);
  return m;
}

/** Palo: la hoja apoya en el origen y la caña sube hacia atrás. */
function stick() {
  const g = new THREE.Group();
  const tape = canvasTexture(512, 128, (c) => {
    c.fillStyle = '#14161c';
    c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 22; i++) {
      c.fillStyle = i % 2 ? '#1d2029' : '#0c0d11';
      c.fillRect(i * 24, 0, 21, 128);
      c.fillStyle = 'rgba(255,255,255,.10)';
      c.fillRect(i * 24, 0, 2, 128);
    }
  });
  const [nx, ny] = [40, 8];
  const blade = new THREE.BoxGeometry(3.1, 0.76, 0.1, nx, ny, 1);
  const p = blade.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i) + 1.55, p.getY(i) + 0.38, p.getZ(i)];
    const u = x / 3.1;
    // Curva hacia adelante, punta redonda y talón que sube a la caña.
    const tip = Math.max(0, (u - 0.86) / 0.14);
    p.setXYZ(i, x, (y - 0.38) * (1 - tip * tip * 0.55) + 0.38 + tip * tip * 0.1, z - u * u * 0.42);
  }
  blade.computeVertexNormals();
  const b = new THREE.Mesh(blade, new THREE.MeshPhysicalMaterial({ map: tape, bumpMap: tape, bumpScale: 2, roughness: 0.8 }));
  /** La punta amarilla va contra la hoja en las dos caras, y el texto se lee derecho en cada una. */
  const paint = (front: boolean) => label(4096, 256, (c) => {
    if (!front) c.setTransform(-1, 0, 0, 1, 4096, 0);
    c.fillStyle = '#02207a';
    c.fillRect(0, 0, 4096, 256);
    c.fillStyle = '#f39a0b';
    c.fillRect(0, 0, 620, 256);
    c.fillStyle = '#d4480a';
    c.fillRect(620, 0, 90, 256);
    c.fillStyle = '#f4f1e8';
    for (let i = 0; i < 26; i++) c.fillRect(3300 + i * 32, 0, 27, 256);
    c.setTransform(front ? -1 : 1, 0, 0, front ? -1 : 1, front ? 4096 : 0, front ? 256 : 0);
  }, 'COTIZANDO PILCHAS', '#ffffff', 200, 2446);
  const [front, back] = [true, false].map((f) => new THREE.MeshPhysicalMaterial({ map: paint(f), roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.1 }));
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.3, 0.2), [front, front, front, front, front, back]);
  const lie = (135 * Math.PI) / 180;
  shaft.position.set(0.12 + Math.cos(lie) * 7.1, 0.36 + Math.sin(lie) * 7.1, 0);
  shaft.rotation.z = lie;
  for (const m of [b, shaft]) {
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

function ice() {
  const g = new THREE.Group();
  const scratch = (n: number, light: boolean) => {
    const t = canvasTexture(2048, 2048, (c) => {
      c.fillStyle = light ? '#e9f2fa' : '#3a3a3a';
      c.fillRect(0, 0, 2048, 2048);
      for (let i = 0; i < n; i++) {
        c.strokeStyle = light ? `rgba(${rnd(i) > 0.5 ? '255,255,255' : '150,180,212'},${0.12 + rnd(i + 0.3) * 0.4})` : `rgba(255,255,255,${0.08 + rnd(i + 0.3) * 0.4})`;
        c.lineWidth = 0.6 + rnd(i + 0.8) * 1.8;
        c.beginPath();
        const a = rnd(i + 0.5) * 6.28;
        c.arc(rnd(i + 0.1) * 2048, rnd(i + 0.2) * 2048, 120 + rnd(i + 0.6) * 1200, a, a + 0.1 + rnd(i + 0.7) * 0.5);
        c.stroke();
      }
    }, light);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(22, 22);
    return t;
  };
  const lay = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number, z = 0) => {
    const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), mat);
    m.position.set(0, y, z);
    m.receiveShadow = true;
    g.add(m);
  };
  lay(new THREE.PlaneGeometry(640, 640), new THREE.MeshPhysicalMaterial({ map: scratch(520, true), roughnessMap: scratch(520, false), roughness: 1, clearcoat: 0.7, clearcoatRoughness: 0.12, transparent: true, opacity: 0.86 }), 0);
  lay(new THREE.PlaneGeometry(640, 640), new THREE.MeshBasicMaterial({ color: '#9fb6cc' }), -14);
  const paint = (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.7, transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  lay(new THREE.PlaneGeometry(400, 0.5), paint('#c8102e'), 0.008, GOAL.z);
  lay(new THREE.PlaneGeometry(400, 3), paint('#0b3aa8'), 0.008, 118);
  lay(new THREE.RingGeometry(18, 18.5, 80, 1, Math.PI, Math.PI), paint('#c8102e'), 0.008, GOAL.z);
  lay(new THREE.RingGeometry(44.5, 45, 96), paint('#c8102e'), 0.008, 0);
  lay(new THREE.CircleGeometry(3, 48), paint('#c8102e'), 0.007, 0);
  // Barandas: blancas, con el zócalo amarillo.
  const band = (h: number, y: number, color: string) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, h, 96, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.4, side: THREE.BackSide }));
    m.position.y = y;
    g.add(m);
  };
  band(10.7, 5.35, '#e8edf3');
  band(2, 1, '#f39a0b');
  band(0.6, 11, '#02207a');
  return g;
}

/** Arco con red que se infla cuando entra el disco. */
class Goal {
  readonly group = new THREE.Group();
  private back: THREE.Mesh;
  private rest: Float32Array;
  constructor() {
    const red = new THREE.MeshPhysicalMaterial({ color: '#c8102e', roughness: 0.3, clearcoat: 0.8 });
    const { w, h, d } = GOAL;
    const tube = (pts: THREE.Vector3[], r = 0.3) => {
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), 80, r, 14), red);
      m.castShadow = true;
      this.group.add(m);
    };
    tube([V(-w / 2, 0, 0), V(-w / 2, h - 0.3, 0), V(-w / 2 + 0.3, h, 0), V(w / 2 - 0.3, h, 0), V(w / 2, h - 0.3, 0), V(w / 2, 0, 0)]);
    tube([V(-w / 2, 0.15, 0), V(-w / 2 + 0.6, 0.15, -d), V(w / 2 - 0.6, 0.15, -d), V(w / 2, 0.15, 0)], 0.16);
    const cord = canvasTexture(256, 256, (c) => {
      c.clearRect(0, 0, 256, 256);
      c.strokeStyle = '#fff';
      c.lineWidth = 9;
      for (const i of [0, 64, 128, 192, 256]) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i, 256);
        c.moveTo(0, i);
        c.lineTo(256, i);
        c.stroke();
      }
    });
    cord.wrapS = cord.wrapT = THREE.RepeatWrapping;
    const geo = new THREE.PlaneGeometry(1, 1, 60, 40);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      // Un solo paño: costados, fondo y techo.
      const [u, v] = [p.getX(i) * 2, p.getY(i) + 0.5];
      const wrap = Math.min(1, (1 - Math.abs(u)) / 0.28);
      const up = Math.max(0, (v - 0.72) / 0.28);
      const depth = Math.sin((wrap * Math.PI) / 2) * d * (1 - up * up * 0.98) * (1 - v * 0.25);
      const x = Math.sign(u) * lerp((w / 2) * Math.min(1, Math.abs(u) / 0.72), w / 2, 1 - wrap);
      p.setXYZ(i, x, Math.min(h, v * h * 1.02), -depth);
      uv.setXY(i, u * 6, v * 5);
    }
    this.rest = (p.array as Float32Array).slice();
    this.back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: cord, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 }));
    this.back.frustumCulled = false;
    this.group.add(this.back);
    this.group.position.z = GOAL.z;
  }
  update(since: number, at: THREE.Vector3) {
    const p = this.back.geometry.attributes.position as THREE.BufferAttribute;
    const kick = since > 0 ? Math.exp(-since * 3) * Math.cos(since * 13) : 0;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [this.rest[i * 3], this.rest[i * 3 + 1], this.rest[i * 3 + 2]];
      const near = Math.exp(-((x - at.x) ** 2 + (y - at.y) ** 2) / 9) * Math.min(1, -z / 4);
      p.setZ(i, z - near * kick * 3.4);
    }
    p.needsUpdate = true;
    this.back.geometry.computeVertexNormals();
  }
}

/** El disco corre sobre el hielo, el palo le pega, infla la red y queda quieto delante del arco. */
export class RealRink implements Film {
  duration = T.end;
  short = 1.25;
  reveal = Infinity;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(36, 1.6, 0.05, 900);
  private puck = puck();
  private mirror: THREE.Group;
  private stick = stick();
  private goal = new Goal();
  private chips = new Burst('#f4faff', 0.035, 130, V(-0.6, 0.1, 0), V(0, 3, -12));
  private env: THREE.WebGLRenderTarget;
  private blob: THREE.Mesh;

  constructor(renderer: THREE.WebGLRenderer) {
    renderer.toneMappingExposure = 1.08;
    const map = stands();
    this.env = arenaLight(renderer, map, '#a9bdd0');
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = 0.7;
    this.scene.background = new THREE.Color('#01030c');
    const key = keyLight('#f2f7ff', 2.4, [-20, 48, 24], 14);
    const rim = new THREE.DirectionalLight('#ffc98a', 0.8);
    rim.position.set(30, 14, -34);
    this.mirror = this.puck.clone();
    this.mirror.traverse((o) => (o.castShadow = false));
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTexture(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 20, 64, 64, 64);
      g.addColorStop(0, 'rgba(10,20,45,.8)');
      g.addColorStop(1, 'rgba(10,20,45,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }) }));
    this.scene.add(bowl(map, 118), ice(), this.goal.group, this.puck, this.mirror, this.blob, this.stick, this.chips.mesh, key, rim, this.camera);
  }

  private shot(pos: THREE.Vector3, look: THREE.Vector3, fov: number, roll = 0) {
    this.camera.position.copy(pos);
    this.camera.lookAt(look);
    this.camera.rotateZ(roll);
    this.camera.fov = this.camera.aspect < 1 ? fov * 1.35 : fov;
    this.camera.updateProjectionMatrix();
  }

  update(t: number, w: number, h: number): Cue {
    this.camera.aspect = w / h;
    const hand = V(Math.sin(t * 2.3) * 0.02, Math.sin(t * 2.9) * 0.015, 0);
    const p = this.puck;
    const floor = PUCK.h / 2 + 0.005;
    const into = V(3.4, 7.4, 0);
    this.chips.update(t - T.hit);
    this.goal.update(t < T.rest ? t - T.net : 9, into);
    this.stick.visible = t > T.hit - 0.28;
    p.rotation.set(0, t * 1.6, 0);
    makeRoom(this.camera, w, h, 0);
    if (t < T.rest) {
      // La hoja barre el hielo: baja, pega y sigue de largo.
      const s = (t - T.hit) / 0.28;
      this.stick.rotation.set(-s * 0.75, Math.PI, 0, 'YXZ');
      this.stick.position.set(1.05, Math.max(0, s * s * 1.7 - 0.02), 0.5 - s * 5.4);
    }
    if (t < T.hit) {
      p.position.set(lerp(-34, -0.4, ease(t / T.hit) * 0.35 + (t / T.hit) * 0.65), floor, 0);
      const k = ease(span(t, 0.95, T.hit));
      this.shot(p.position.clone().add(V(lerp(1.9, -1.9, k), lerp(0.42, 1.15, k), lerp(1.5, 5.4, k))).add(hand), p.position.clone().add(V(lerp(-0.5, 0.5, k), lerp(0.06, 0.5, k), 0)), 36, lerp(0.05, -0.04, k));
    } else if (t < T.cut) {
      const u = t - T.hit;
      p.position.set(-0.4 + u * 3, floor + u * 6, -u * 60);
      const shake = Math.exp(-u * 12) * Math.sin(u * 80) * 0.1;
      this.shot(V(-2.3, 1.27 + shake, 5.4).add(hand), V(0.1, 0.6, -u * 12), 36, -0.04);
    } else if (t < T.rest) {
      // Desde atrás de la red.
      const k = span(t, T.cut, T.net);
      const from = V(0, 2, -14);
      const end = V(into.x, into.y, GOAL.z - 7.5);
      p.position.copy(from.lerp(end, k));
      const u = Math.max(0, t - T.net);
      if (u) p.position.set(into.x, Math.max(floor, into.y - 26 * u * u), end.z - Math.exp(-u * 3) * Math.cos(u * 13) * 2 + 2 + u * 3);
      p.rotation.set(0.5 * (1 - Math.min(1, u * 2)), t * 9, 0.2);
      this.shot(V(-0.6, 11.5, GOAL.z - 16).add(hand), V(2.6, 5.6, GOAL.z - 2), lerp(44, 34, ease(span(t, T.cut, T.net + 0.3))), 0.04);
    } else {
      const k = ease(span(t, T.rest, T.rest + 1));
      const z = GOAL.z + 24;
      p.position.set(lerp(-3.6, 0, k), floor, z);
      p.rotation.y = lerp(-3, 0.25, k);
      this.stick.position.set(0.1, 0.12, z - 1.1);
      this.stick.rotation.set(-1.44, 0, 0.62, 'XYZ');
      const d = ease(span(t, T.rest, T.end));
      const breathe = Math.sin((t - T.rest) * 0.5) * 0.12;
      this.shot(V(lerp(-1.6, -0.5, d) + breathe, lerp(0.75, 1.9, d), z + lerp(4.2, 5.2, d)).add(hand), V(0, 0.62, z - 1), 34);
      makeRoom(this.camera, w, h, ease(span(t, T.rest + 0.8, T.end)));
    }
    this.mirror.position.set(p.position.x, -p.position.y, p.position.z);
    this.mirror.rotation.copy(p.rotation);
    this.mirror.scale.y = -1;
    this.blob.position.set(p.position.x, 0.012, p.position.z);
    (this.blob.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - (p.position.y - floor) * 0.6);
    return {};
  }

  dispose() {
    this.env.dispose();
    disposeScene(this.scene);
  }
}
