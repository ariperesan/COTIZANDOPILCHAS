import * as THREE from 'three';
import { disposeScene, type Cue, type Film } from '../film';
import { clamp01, ease, lerp, span } from '../ease';
import { Player } from './player';
import { canvasTexture, rnd } from './skateboard';

/** Medidas en decímetros: pelota de 24 cm, aro de 45 cm a 3,05 m. */
const BALL = 1.2;
const RIM = { y: 30.5, r: 2.28, z: 0 };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** El jugador tiene sus propias claves en player.ts, con estos mismos tiempos. */
const T = { shot: 1.4, jump: 2.05, slam: 3.02, rim: 3.2, under: 3.5, out: 4, end: 4.7 };

function leather() {
  const [w, h] = [2048, 1024];
  const seam = new Float32Array(w * h);
  const P = V(0, 0, 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    P.setFromSphericalCoords(1, (y / h) * Math.PI, (x / w) * Math.PI * 2);
    // Dos círculos cruzados y dos curvas que abrazan los costados.
    const curve = Math.abs(Math.hypot(P.y / 0.72, P.z / 0.9) - 1) * 0.72 + (Math.abs(P.x) < 0.2 ? 1 : 0);
    seam[y * w + x] = Math.min(Math.abs(P.x), Math.abs(P.y), curve);
  }
  const make = (color: boolean) => canvasTexture(w, h, (c) => {
    const d = c.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const wide = Math.max(0.05, Math.sin((y / h) * Math.PI));
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const groove = clamp01((0.026 - seam[i]) / 0.008);
        // Granos en panal, corridos al azar para que no formen dibujos.
        const row = Math.floor(y / 9);
        const count = Math.max(6, Math.round((w * wide) / 10));
        const px = (x / w) * count + (row % 2) * 0.5;
        const id = (Math.floor(px) % count) + row * 613;
        const [dx, dy] = [((px % 1) - 0.5) * 10 - (rnd(id) - 0.5) * 2.6, (y % 9) - 4.5 - (rnd(id + 0.5) - 0.5) * 2.2];
        const grain = clamp01(1.3 - Math.hypot(dx, dy) / 4.4);
        const wear = 0.86 + 0.14 * Math.sin(x * 0.011 + Math.sin(y * 0.017) * 2) * Math.cos(y * 0.013);
        const k = (0.72 + grain * 0.32) * wear;
        const rgb = color ? [196 * k, 84 * k, 30 * k].map((v) => lerp(v, 14, groove)) : Array(3).fill((70 + grain * 150) * (1 - groove));
        d.data.set([...rgb, 255], i * 4);
      }
    }
    c.putImageData(d, 0, 0);
    if (color) {
      c.fillStyle = 'rgba(20,10,6,.86)';
      c.textAlign = 'center';
      c.font = 'italic 900 92px "Sofia Sans Extra Condensed"';
      for (const x of [256, 1280]) {
        c.fillText('COTIZANDO', x, 420);
        c.fillText('PILCHAS', x, 640);
      }
    }
  }, color);
  return new THREE.MeshPhysicalMaterial({ map: make(true), bumpMap: make(false), bumpScale: 1.6, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5 });
}

/** Parquet de tablas, con las líneas pintadas y barniz. */
function parquet() {
  const n = 2048;
  const draw = (mode: 'color' | 'rough') => canvasTexture(n, n, (c) => {
    const rows = 32;
    const size = n / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd(r) * 500;
      for (let i = 0; x < n; i++) {
        const w = 230 + rnd(r * 31 + i) * 330;
        const v = rnd(r * 17 + i * 3.1);
        c.fillStyle = mode === 'color' ? `hsl(${28 + v * 7} ${52 + v * 10}% ${48 + v * 13}%)` : `hsl(0 0% ${30 + v * 14}%)`;
        c.fillRect(x, r * size, w, size);
        if (mode === 'color') for (let g = 0; g < 16; g++) {
          c.fillStyle = `rgba(92,46,14,${rnd(g + i * 9 + r) * 0.17})`;
          c.fillRect(x + rnd(g + r) * w * 0.4, r * size + rnd(g * 3 + i + r) * size, w * (0.3 + rnd(g) * 0.6), 1 + rnd(g + 5) * 2);
        }
        c.fillStyle = mode === 'color' ? 'rgba(40,18,6,.75)' : '#bbb';
        c.fillRect(x, r * size, 2, size);
        x += w;
      }
      c.fillRect(0, r * size, n, 1.6);
    }
    if (mode === 'rough') for (let i = 0; i < 500; i++) {
      c.strokeStyle = `rgba(255,255,255,${rnd(i) * 0.13})`;
      c.beginPath();
      c.moveTo(rnd(i + 0.1) * n, rnd(i + 0.2) * n);
      c.lineTo(rnd(i + 0.3) * n, rnd(i + 0.2) * n + (rnd(i + 0.6) - 0.5) * 260);
      c.stroke();
    }
  }, mode === 'color');
  const [map, rough] = [draw('color'), draw('rough')];
  for (const t of [map, rough]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(24, 24);
  }
  return new THREE.MeshPhysicalMaterial({ map, roughnessMap: rough, roughness: 1, clearcoat: 0.55, clearcoatRoughness: 0.14, transparent: true, opacity: 0.9 });
}

/** Tribuna oscura con focos y teléfonos, fuera de foco. */
export const stands = () => canvasTexture(4096, 1024, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 1024);
  [[0, '#01030c'], [0.35, '#050c2c'], [0.75, '#0b1a4c'], [1, '#050a20']].forEach(([o, v]) => g.addColorStop(o as number, v as string));
  c.fillStyle = g;
  c.fillRect(0, 0, 4096, 1024);
  c.globalCompositeOperation = 'lighter';
  const dot = (x: number, y: number, r: number, rgb: string, a: number) => {
    const d = c.createRadialGradient(x, y, r * 0.2, x, y, r);
    d.addColorStop(0, `rgba(${rgb},${a * 0.75})`);
    d.addColorStop(0.85, `rgba(${rgb},${a})`);
    d.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = d;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  const crowd = ['90,120,210', '190,120,60', '150,150,190', '210,90,40', '60,80,170'];
  for (let i = 0; i < 2600; i++) dot(rnd(i) * 4096, 430 + rnd(i + 0.3) * 520, 9 + rnd(i + 0.6) * 15, crowd[i % 5], 0.05 + rnd(i + 0.8) * 0.13);
  for (let i = 0; i < 190; i++) dot(rnd(i + 0.15) * 4096, 380 + rnd(i + 0.35) * 520, 7 + rnd(i + 0.65) * 13, '225,235,255', 0.25 + rnd(i + 0.7) * 0.5);
  for (let i = 0; i < 26; i++) dot((i + 0.5) * 157.5, 190 + (i % 2) * 40, 44, '255,244,224', 0.95);
});

/** Luz de estadio para los reflejos: focos arriba, tribuna alrededor y el color del piso. */
export function arenaLight(renderer: THREE.WebGLRenderer, map: THREE.Texture, floor: string) {
  const s = new THREE.Scene();
  const trash: { dispose(): void }[] = [];
  const add = (g: THREE.BufferGeometry, m: THREE.MeshBasicMaterial) => {
    trash.push(g, m);
    const o = new THREE.Mesh(g, m);
    s.add(o);
    return o;
  };
  add(new THREE.SphereGeometry(60, 24, 12), new THREE.MeshBasicMaterial({ color: '#0c1330', side: THREE.BackSide }));
  add(new THREE.CylinderGeometry(50, 50, 40, 40, 1, true), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide })).position.y = 14;
  add(new THREE.CircleGeometry(48, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: floor })).position.y = -5;
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(16, 15, 13), side: THREE.DoubleSide });
  for (let i = 0; i < 10; i++) {
    const p = add(new THREE.PlaneGeometry(6, 2.2), lamp);
    p.position.set((i % 5) * 9 - 18, 26, i < 5 ? 10 : -12);
    p.lookAt(0, 0, 0);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(s, 0.015);
  pmrem.dispose();
  trash.forEach((x) => x.dispose());
  return rt;
}

/** Red de nylon: rombos que se abren cuando pasa la pelota. */
class Net {
  readonly mesh: THREE.Mesh;
  private pts: { a: number; k: number; ring: number }[] = [];
  constructor() {
    const [strands, seg, ring] = [24, 34, 6];
    const idx: number[] = [];
    for (let s = 0; s < strands; s++) for (let i = 0; i <= seg; i++) for (let j = 0; j < ring; j++) {
      const k = i / seg;
      const zig = (Math.abs(((k * 6) % 2) - 1) - 0.5) * (Math.PI / 6);
      this.pts.push({ a: (Math.floor(s / 2) / 12) * Math.PI * 2 + (s % 2 ? zig : -zig), k, ring: (j / ring) * Math.PI * 2 });
      if (i < seg) {
        const [p, q] = [(s * (seg + 1) + i) * ring, (s * (seg + 1) + i + 1) * ring];
        idx.push(p + j, p + ((j + 1) % ring), q + j, p + ((j + 1) % ring), q + ((j + 1) % ring), q + j);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pts.length * 3), 3));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#f3f1ea', roughness: 0.8, side: THREE.DoubleSide }));
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }
  update(ballY: number, t: number, since: number) {
    const p = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const kick = since > 0 ? Math.exp(-since * 3.4) : 0;
    this.pts.forEach(({ a, k, ring }, i) => {
      const whip = kick * Math.sin(since * 21 - k * 3) * k;
      const len = 4.3 * (1 + whip * 0.32);
      const y = -k * len;
      let r = lerp(RIM.r * 0.98, 1.25, k ** 0.72) * (1 + kick * 0.22 * Math.sin(since * 17 + k * 5) * k);
      const d = ballY - (RIM.y + y);
      if (Math.abs(d) < BALL * 1.12) r = Math.max(r, Math.sqrt(BALL * 1.12 * BALL * 1.12 - d * d) + 0.05);
      const sway = Math.sin(t * 1.4) * 0.05 * k;
      const w = 0.05;
      const q = r + Math.cos(ring) * w;
      p.setXYZ(i, Math.sin(a) * q + Math.cos(a) * Math.sin(ring) * w + sway, RIM.y + y, Math.cos(a) * q - Math.sin(a) * Math.sin(ring) * w);
    });
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/** La pelota pica pegada a la cámara, el jugador corre, salta y la vuelca, y la pelota cae sobre la lente. */
export class RealCourt implements Film {
  duration = T.end;
  short = T.shot;
  reveal = T.out + 0.1;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(36, 1.6, 0.1, 900);
  private ball: THREE.Mesh;
  private mirror: THREE.Mesh;
  private contact: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private net = new Net();
  private env: THREE.WebGLRenderTarget;
  private key = new THREE.SpotLight('#fff1dc', 26000, 160, 0.42, 0.5, 2);
  /** Luz cálida que sigue al jugador. */
  private spot = new THREE.SpotLight('#ffe0b8', 2600, 90, 0.5, 0.8, 2);
  private aspect = 1.6;

  static async create(renderer: THREE.WebGLRenderer) {
    return new RealCourt(renderer, await Player.create(renderer));
  }

  private constructor(renderer: THREE.WebGLRenderer, private player: Player) {
    renderer.toneMappingExposure = 1.05;
    const map = stands();
    map.wrapS = THREE.RepeatWrapping;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(330, 330, 260, 64, 1, true), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide }));
    wall.position.y = 105;
    this.scene.background = new THREE.Color('#01030c');
    this.env = arenaLight(renderer, map, '#7a4521');
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = 0.75;

    this.ball = new THREE.Mesh(new THREE.SphereGeometry(BALL, 96, 64), leather());
    this.ball.castShadow = true;
    this.mirror = new THREE.Mesh(this.ball.geometry, this.ball.material);
    const wood = new THREE.Mesh(new THREE.PlaneGeometry(560, 560).rotateX(-Math.PI / 2), parquet());
    wood.receiveShadow = true;
    const under = new THREE.Mesh(new THREE.PlaneGeometry(560, 560).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#070302' }));
    under.position.y = -40;
    const blob = canvasTexture(256, 256, (c) => {
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      [[0, 'rgba(0,0,0,.95)'], [0.3, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']].forEach(([o, v]) => g.addColorStop(o as number, v as string));
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    });
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }));
    this.contact.position.y = 0.02;
    this.contact.renderOrder = 2;

    const k = this.key;
    k.position.set(-26, 78, 40);
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024);
    k.shadow.bias = -0.0008;
    k.shadow.normalBias = 0.03;
    k.shadow.radius = 4;
    const rim = new THREE.DirectionalLight('#86a4ff', 3.4);
    rim.position.set(30, 30, -40);
    const front = new THREE.DirectionalLight('#ffe3c0', 1.5);
    front.position.set(12, 14, 60);
    this.scene.add(this.roof(), front, this.camera, wall, under, wood, this.lines(), this.ball, this.mirror, this.contact, this.net.mesh, this.player.group, this.hoop(), k, k.target, rim, this.spot, this.spot.target);
  }

  /** Techo del estadio: vigas y focos, para cuando la cámara mira hacia arriba. */
  private roof() {
    const map = canvasTexture(1024, 1024, (c) => {
      c.fillStyle = '#050a1c';
      c.fillRect(0, 0, 1024, 1024);
      c.strokeStyle = '#16224c';
      for (let i = 0; i <= 16; i++) {
        c.lineWidth = i % 4 ? 3 : 9;
        for (const [x, y] of [[1, 0], [0, 1]]) {
          c.beginPath();
          c.moveTo(i * 64 * x, i * 64 * y);
          c.lineTo(i * 64 * x + 1024 * y, i * 64 * y + 1024 * x);
          c.stroke();
        }
      }
      for (let i = 0; i < 36; i++) {
        const [x, y] = [(i % 6) * 170 + 87, Math.floor(i / 6) * 170 + 87];
        const g = c.createRadialGradient(x, y, 6, x, y, 74);
        [[0, 'rgba(255,248,232,1)'], [0.24, 'rgba(255,240,214,1)'], [0.34, 'rgba(160,185,255,.35)'], [1, 'rgba(90,120,255,0)']].forEach(([o, v]) => g.addColorStop(o as number, v as string));
        c.fillStyle = g;
        c.fillRect(x - 80, y - 80, 160, 160);
      }
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(520, 520).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map }));
    m.position.y = 190;
    return m;
  }

  private lines() {
    const g = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ color: '#f4f1e8', roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2 });
    const blue = new THREE.MeshPhysicalMaterial({ color: '#02207a', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.15, polygonOffset: true, polygonOffsetFactor: -1 });
    const put = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, z: number) => {
      const o = new THREE.Mesh(geo.rotateX(-Math.PI / 2), m);
      o.position.set(x, 0.012, z);
      o.receiveShadow = true;
      g.add(o);
    };
    put(new THREE.PlaneGeometry(49, 58), blue, 0, 13);
    for (const x of [-24.5, 24.5]) put(new THREE.PlaneGeometry(0.5, 58), paint, x, 13);
    put(new THREE.PlaneGeometry(49.5, 0.5), paint, 0, 42);
    put(new THREE.RingGeometry(17.5, 18, 72, 1, Math.PI, Math.PI), paint, 0, 42);
    put(new THREE.RingGeometry(72, 72.5, 120, 1, Math.PI, Math.PI), paint, 0, 0);
    put(new THREE.PlaneGeometry(200, 0.5), paint, 0, -16);
    return g;
  }

  private hoop() {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.castShadow = true;
      g.add(o);
      return o;
    };
    const red = new THREE.MeshPhysicalMaterial({ color: '#c93306', roughness: 0.34, metalness: 0.35, clearcoat: 0.6 });
    add(new THREE.TorusGeometry(RIM.r, 0.1, 16, 80).rotateX(Math.PI / 2), red, 0, RIM.y, RIM.z);
    for (let i = 0; i < 12; i++) add(new THREE.TorusGeometry(0.13, 0.035, 8, 14), red, Math.sin((i / 12) * 6.283) * RIM.r, RIM.y - 0.15, Math.cos((i / 12) * 6.283) * RIM.r);
    add(new THREE.BoxGeometry(1.5, 0.22, 1.6), red, 0, RIM.y - 0.02, -2.95);
    add(new THREE.BoxGeometry(1.7, 1.6, 0.16), red, 0, RIM.y - 0.35, -3.72);
    const back = -3.9;
    const pane = add(new THREE.BoxGeometry(18.3, 10.7, 0.16), new THREE.MeshPhysicalMaterial({ color: '#cfe0f2', transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, clearcoat: 1, depthWrite: false }), 0, RIM.y + 3.85, back);
    pane.castShadow = false;
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
    const frame = (w: number, h: number, y: number, t: number) => {
      for (const s of [1, -1]) {
        add(new THREE.BoxGeometry(w, t, 0.05), white, 0, y + (s * (h - t)) / 2, back + 0.1);
        add(new THREE.BoxGeometry(t, h, 0.05), white, (s * (w - t)) / 2, y, back + 0.1);
      }
    };
    frame(18.3, 10.7, RIM.y + 3.85, 0.4);
    frame(6.1, 4.6, RIM.y + 2.6, 0.45);
    const pad = new THREE.MeshPhysicalMaterial({ color: '#02207a', roughness: 0.6, clearcoat: 0.2 });
    add(new THREE.BoxGeometry(18.6, 0.7, 0.7), pad, 0, RIM.y - 1.75, back);
    for (const s of [1, -1]) add(new THREE.BoxGeometry(0.6, 3.6, 0.7), pad, s * 9.2, RIM.y - 0.3, back);
    const steel = new THREE.MeshStandardMaterial({ color: '#20242e', metalness: 0.8, roughness: 0.4 });
    add(new THREE.BoxGeometry(2, 2, 13), steel, 0, RIM.y + 1.5, back - 7);
    const arm = add(new THREE.BoxGeometry(2.2, 34, 2.2), steel, 0, 15, back - 17);
    arm.rotation.x = 0.16;
    return g;
  }

  private shot(pos: THREE.Vector3, look: THREE.Vector3, fov: number, roll = 0) {
    const c = this.camera;
    c.position.copy(pos);
    c.lookAt(look);
    c.rotateZ(roll);
    c.fov = this.aspect < 1 ? Math.min(74, fov * lerp(1.5, 1, this.aspect)) : fov;
    c.updateProjectionMatrix();
  }

  /** Pegada al aro cuando la mano baja; el golpe sacude la cámara. */
  private slam(t: number, hand: THREE.Vector3) {
    const k = span(t, T.slam, T.under);
    const hit = t > T.rim ? Math.exp(-(t - T.rim) * 9) * Math.sin((t - T.rim) * 70) * 0.35 : 0;
    this.shot(V(lerp(10.5, 9.4, k), RIM.y + lerp(4.6, 3.4, k) + hit, lerp(-1.6, -0.6, k)).add(hand), V(-0.6, RIM.y - 0.6 + hit * 0.6, this.aspect < 1 ? 1.5 : 2.6), 50, -0.05);
  }

  update(t: number, width: number, height: number): Cue {
    this.aspect = this.camera.aspect = width / height;
    const b = this.ball;
    this.player.group.visible = t >= T.shot;
    if (t >= T.shot) this.player.update(t);
    const hand = V(Math.sin(t * 2.3) * 0.06 + Math.sin(t * 5.3) * 0.025, Math.sin(t * 2.9) * 0.05, 0);
    const cue: Cue = {};
    let squash = 1;
    if (t < T.shot) {
      // Tres piques que se acercan a la lente.
      const beat = 0.7;
      const n = Math.floor(t / beat);
      const u = t / beat - n;
      const h = 5.6;
      const y = 4 * h * u * (1 - u);
      const near = Math.min(u, 1 - u) * beat;
      squash = 1 - 0.1 * Math.max(0, 1 - near / 0.035);
      b.position.set(lerp(-3.4, 0.4, t / T.shot), BALL * squash + y, lerp(40, 47, t / T.shot));
      b.rotation.set(t * 3.4, 0.5, 0.35);
      const k = ease(t / T.shot);
      this.shot(V(lerp(0.4, 2.6, k), lerp(1.1, 1.9, k), lerp(49.5, 53.6, k)).add(hand), b.position.clone().setY(lerp(1.7, 2.6, k) + y * 0.3).add(hand), 46, -0.04);
    } else if (t < T.rim) {
      b.position.copy(this.player.ball);
      b.rotation.set(0.6 - Math.max(0, t - T.jump) * 0.6, 0.5, 0.35);
      const c = this.player.chest();
      if (t < T.jump) {
        // Corre hacia la cámara, que retrocede a ras del piso.
        const k = span(t, T.shot, T.jump);
        this.shot(V(lerp(-13, -11, k), lerp(4.5, 3.2, k), c.z - lerp(19, 21, k)).add(hand), c.clone().add(V(0, -2.5, -2)), 44, 0.05);
      } else if (t < T.slam) {
        // El vuelo, en cámara lenta y desde abajo.
        const k = ease(span(t, T.jump, T.slam));
        this.shot(V(lerp(25, 21, k), lerp(8, 18, k), lerp(17, 10, k)).add(hand), V(0, lerp(17.5, 26, k), lerp(16, 5.5, k)).lerp(c.clone().add(V(0, 2, -1.5)), this.aspect < 1 ? 0.7 : 0), lerp(43, 39, k), lerp(-0.05, 0.04, k));
      } else this.slam(t, hand);
    } else {
      // Cámara lenta: cruza la red y cae sobre la lente.
      const u = span(t, T.rim, T.end);
      const y = RIM.y + BALL * 0.7 - 9 * u - 9 * u * u;
      const settle = ease(span(t, T.rim, T.rim + 0.12));
      b.position.set(lerp(this.player.ball.x, 0, settle) * (1 - settle), y, lerp(0.6, 0, settle));
      b.rotation.set(-(t - T.rim) * 2.2, 0.5, 0.35);
      if (t < T.under) this.slam(t, hand);
      else {
        // Desde abajo de la red: él sigue colgado del aro.
        const k = span(t, T.under, T.end);
        this.shot(V(lerp(3.4, 1.4, k), RIM.y - 15, lerp(-2.6, -1, k)), V(0, RIM.y - lerp(4, 2.4, k), lerp(1.8, 0.6, k)), 46, lerp(0.1, 0.26, k));
      }
      cue.opacity = 1 - ease(span(t, T.out, T.end));
    }
    b.scale.set(1 + (1 - squash) * 0.5, squash, 1 + (1 - squash) * 0.5);
    this.mirror.position.set(b.position.x, -b.position.y, b.position.z);
    this.mirror.rotation.set(-b.rotation.x, b.rotation.y, -b.rotation.z);
    this.mirror.scale.set(b.scale.x, -b.scale.y, b.scale.z);
    const lift = Math.max(0, b.position.y - BALL);
    this.contact.position.x = b.position.x;
    this.contact.position.z = b.position.z;
    this.contact.scale.setScalar(1.7 + lift * 0.55);
    this.contact.material.opacity = Math.max(0, 0.95 - lift * 0.2);
    this.key.target.position.copy(t < T.shot ? b.position : this.player.chest());
    const c = this.key.target.position;
    this.spot.position.set(c.x + 20, c.y + 9, c.z - 16);
    this.spot.target.position.copy(c);
    this.spot.visible = t >= T.shot;
    this.net.update(t > T.rim - 0.06 ? b.position.y : 99, t, t - T.rim - 0.3);
    return cue;
  }

  dispose() {
    this.env.dispose();
    disposeScene(this.scene);
  }
}
