import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Prenda 3D armada con fotos reales. La silueta sale del canal alfa de la foto y el
 * volumen se calcula como un torso: secciones ovaladas que se cierran en los hombros
 * y quedan abiertas en cuello, sisas y ruedo.
 */

const NX = 150;
const NY = 190;
const HEIGHT = 2; // alto del lienzo en unidades de escena
const DEPTH_FRONT = 0.33;
const DEPTH_BACK = 0.27;

export interface GarmentPose {
  rotY: number;
  rotX: number;
  x: number;
  y: number;
  scale: number;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
    img.src = src;
  });

function readAlpha(img: HTMLImageElement): Uint8Array {
  const c = document.createElement('canvas');
  c.width = NX + 1;
  c.height = NY + 1;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const a = new Uint8Array(c.width * c.height);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  return a;
}

function smooth(v: Float32Array, r: number): Float32Array {
  const out = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) {
    let s = 0;
    let n = 0;
    for (let k = -r; k <= r; k++) {
      const j = Math.min(v.length - 1, Math.max(0, i + k));
      const w = r + 1 - Math.abs(k);
      s += v[j] * w;
      n += w;
    }
    out[i] = s / n;
  }
  return out;
}

/** Perfil de cuarto de círculo: 0 en el borde, 1 desde t = 1. */
const round = (t: number) => {
  const c = 1 - Math.min(1, Math.max(0, t));
  return Math.sqrt(1 - c * c);
};

/** Profundidad del torso en cada punto de la grilla, a partir de la silueta completa. */
function buildDepth(mask: Uint8Array): Float32Array {
  const cols = NX + 1;
  const rows = NY + 1;
  const left = new Float32Array(rows);
  const right = new Float32Array(rows);
  let first = -1;
  let last = 0;
  for (let y = 0; y < rows; y++) {
    let l = -1;
    let r = -1;
    for (let x = 0; x < cols; x++) {
      if (mask[y * cols + x]) {
        if (l < 0) l = x;
        r = x;
      }
    }
    if (l >= 0) {
      if (first < 0) first = y;
      last = y;
      left[y] = l;
      right[y] = r;
    }
  }
  for (let y = 0; y < rows; y++) {
    const s = Math.min(last, Math.max(first, y));
    left[y] = left[s];
    right[y] = right[s];
  }

  // Línea de hombros: borde superior de cada columna, con el cuello puenteado.
  const top = new Float32Array(cols);
  for (let x = 0; x < cols; x++) {
    let y = 0;
    while (y < rows && !mask[y * cols + x]) y++;
    top[x] = y;
  }
  const mid = Math.round((left[last] + right[last]) / 2);
  let peakL = mid;
  let peakR = mid;
  for (let x = 0; x < cols; x++) {
    if (x < mid && top[x] < top[peakL]) peakL = x;
    if (x > mid && top[x] < top[peakR]) peakR = x;
  }
  for (let x = peakL; x <= peakR; x++) {
    const t = (x - peakL) / Math.max(1, peakR - peakL);
    top[x] = top[peakL] * (1 - t) + top[peakR] * t;
  }
  const topS = smooth(top, 3);

  const sl = smooth(left, 5);
  const sr = smooth(right, 5);
  const maxHalf = (sr[Math.round(rows * 0.5)] - sl[Math.round(rows * 0.5)]) / 2;
  const depth = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    const cx = (sl[y] + sr[y]) / 2;
    const hw = Math.max(1, (sr[y] - sl[y]) / 2);
    // 1 debajo de la sisa, 0 en los hombros: arriba los costados quedan abiertos.
    const body = THREE.MathUtils.smoothstep(hw / maxHalf, 0.8, 0.98);
    for (let x = 0; x < cols; x++) {
      const u = Math.min(1, Math.abs(x - cx) / hw);
      const closed = Math.sqrt(Math.max(0, 1 - u * u));
      const open = Math.sqrt(Math.max(0, 1 - u * u * 0.72));
      const oval = open * (1 - body) + closed * body;
      const s = Math.min(1, Math.max(0, (y - topS[x]) / (rows * 0.24)));
      const shoulder = Math.sqrt(1 - (1 - s) * (1 - s));
      // La silueta suavizada no coincide justo con el borde real: en las últimas celdas
      // frente y espalda se juntan sobre el borde real para que la costura quede cerrada.
      const side = round((Math.min(x - left[y], right[y] - x) - 1.2) / 6);
      const seam = round((y - top[x] - 1.2) / 6);
      depth[y * cols + x] = oval * shoulder * (1 - body + body * side) * seam;
    }
  }
  return depth;
}

function buildGeometry(
  cut: Uint8Array,
  depth: Float32Array,
  aspect: number,
  side: 1 | -1
): THREE.BufferGeometry {
  const cols = NX + 1;
  const rows = NY + 1;
  const w = HEIGHT * aspect;
  const pos = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  const D = side === 1 ? DEPTH_FRONT : DEPTH_BACK;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const fx = x / NX;
      const fy = y / NY;
      // Pecho apenas más lleno que la cintura.
      const chest = 1 + 0.12 * Math.exp(-((fy - 0.36) ** 2) / 0.03) * (side === 1 ? 1 : 0.6);
      // Pliegues de caída, más marcados hacia el ruedo.
      const fold =
        (Math.sin(fx * 21 + side) * 0.011 + Math.sin(fx * 37 + 2 * side) * 0.005) *
        THREE.MathUtils.smoothstep(fy, 0.35, 1) *
        Math.min(1, depth[i] * 1.6);
      pos[i * 3] = (fx - 0.5) * w * 0.94;
      pos[i * 3 + 1] = (0.5 - fy) * HEIGHT;
      pos[i * 3 + 2] = side * (depth[i] * D * chest + fold);
      uv[i * 2] = side === 1 ? fx : 1 - fx;
      uv[i * 2 + 1] = 1 - fy;
    }
  }
  const idx: number[] = [];
  const near = (x: number, y: number) => {
    for (let dy = -1; dy <= 2; dy++)
      for (let dx = -1; dx <= 2; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < cols && yy < rows && cut[yy * cols + xx]) return true;
      }
    return false;
  };
  for (let y = 0; y < NY; y++) {
    for (let x = 0; x < NX; x++) {
      if (!near(x, y)) continue;
      const a = y * cols + x;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      if (side === 1) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export interface FabricUniforms {
  uTime: { value: number };
  uWind: { value: number };
  /** 1 = puesta y metida en el short, 0 = colgada. */
  uWorn: { value: number };
}

/** Las cuatro caras de la prenda. La usan el visor y el jugador, que lleva puesta la misma. */
export async function buildGarment(base: string, maxAniso: number, uniforms: FabricUniforms) {
  const [fi, bi, ii, fn, bn] = await Promise.all(
    ['frente', 'espalda', 'interior', 'frente_n', 'espalda_n'].map((n) => loadImage(`${base}/${n}.webp`))
  );
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];
  const tex = (img: HTMLImageElement, color: boolean) => {
    const t = new THREE.Texture(img);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    t.needsUpdate = true;
    disposables.push(t);
    return t;
  };
  const fabric = (p: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, alphaTest: 0.5, ...p });
    m.alphaToCoverage = true;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;\nuniform float uWorn;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float fall = smoothstep(0.9, -1.0, position.y);
          transformed.z += (sin(position.x * 3.2 + uTime * 1.3) + sin(position.y * 2.6 - uTime * 1.7)) * uWind * fall;
          transformed.x += sin(position.y * 2.1 - uTime * 1.1) * uWind * fall;
          float tuck = smoothstep(0.15, -0.6, position.y) * uWorn;
          transformed.xz *= vec2(1.0 - 0.3 * tuck, 1.0 - 0.14 * tuck);`
        );
    };
    disposables.push(m);
    return m;
  };

  const full = readAlpha(ii);
  const cutFront = readAlpha(fi);
  const depth = buildDepth(full);
  const aspect = fi.width / fi.height;
  const gf = buildGeometry(cutFront, depth, aspect, 1);
  const gb = buildGeometry(full, depth, aspect, -1);
  // La cara interna de la espalda usa la foto del frente, donde se ve la etiqueta.
  const gi = gb.clone();
  const uv = gi.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  disposables.push(gf, gb, gi);

  const front = tex(fi, true);
  const outer = (map: THREE.Texture, normalMap: THREE.Texture) =>
    fabric({ map, normalMap, normalScale: new THREE.Vector2(1, 1), side: THREE.FrontSide });
  const lining = (map: THREE.Texture) => fabric({ map, color: '#c9ccd6', side: THREE.BackSide });
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  add(gf, outer(front, tex(fn, false)));
  add(gf, lining(front));
  add(gb, outer(tex(bi, true), tex(bn, false)));
  add(gi, lining(tex(ii, true)));
  return { group, dispose: () => disposables.forEach((d) => d.dispose()) };
}

export interface StageOptions {
  reducedMotion?: boolean;
  onReady?: () => void;
  onError?: (e: unknown) => void;
}

export class GarmentStage {
  readonly canvas: HTMLCanvasElement;
  readonly pose: GarmentPose = { rotY: 0, rotX: 0, x: 0, y: 0, scale: 1 };
  /** Giro que agrega la persona al arrastrar. */
  drag = 0;
  autoSpin = 0;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  private group = new THREE.Group();
  private uniforms: FabricUniforms = { uTime: { value: 0 }, uWind: { value: 0.012 }, uWorn: { value: 0 } };
  private current: GarmentPose = { rotY: 0, rotX: 0, x: 0, y: 0, scale: 1 };
  private dragCurrent = 0;
  private velocity = 0;
  private lastT = 0;
  private visible = true;
  private disposed = false;
  private disposables: { dispose(): void }[] = [];
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private opts: StageOptions;

  constructor(private host: HTMLElement, base: string, opts: StageOptions = {}) {
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.canvas = this.renderer.domElement;
    this.canvas.style.cssText = 'display:block;width:100%;height:100%';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    host.appendChild(this.canvas);

    this.camera.position.set(0, 0, 5.4);
    this.scene.add(this.group);
    this.addLights();
    if (opts.reducedMotion) this.uniforms.uWind.value = 0;

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      this.renderer.setAnimationLoop(this.visible && !this.disposed ? this.tick : null);
      this.lastT = 0;
    });
    this.io.observe(host);
    this.resize();

    this.load(base).then(
      () => !this.disposed && opts.onReady?.(),
      (e) => !this.disposed && opts.onError?.(e)
    );
  }

  private addLights() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    this.scene.environment = env.texture;
    this.scene.environmentIntensity = 0.3;
    room.dispose();
    pmrem.dispose();
    this.disposables.push(env);

    const key = new THREE.DirectionalLight('#fff6e8', 2.7);
    key.position.set(-3.4, 2.4, 2.7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.normalBias = 0.03;
    key.shadow.radius = 5;
    const cam = key.shadow.camera;
    cam.left = cam.bottom = -1.7;
    cam.right = cam.top = 1.7;
    cam.near = 1;
    cam.far = 9;
    const warm = new THREE.DirectionalLight('#ffab2e', 3);
    warm.position.set(3.4, 0.8, -0.9);
    const cool = new THREE.DirectionalLight('#4f7dff', 4);
    cool.position.set(-3, -0.6, -1.9);
    this.scene.add(key, warm, cool);
  }

  private async load(base: string) {
    const g = await buildGarment(base, this.renderer.capabilities.getMaxAnisotropy(), this.uniforms);
    if (this.disposed) return g.dispose();
    this.group.add(g.group);
    this.disposables.push(g);
  }

  addVelocity(v: number) {
    this.velocity = THREE.MathUtils.clamp(this.velocity + v, -0.6, 0.6);
  }

  private resize() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private apply(k: number, dt: number) {
    const c = this.current;
    const p = this.pose;
    this.drag += this.autoSpin * dt;
    this.velocity *= Math.exp(-dt * 3.2);
    this.drag += this.velocity * dt * 6;
    c.rotY += (p.rotY - c.rotY) * k;
    c.rotX += (p.rotX - c.rotX) * k;
    c.x += (p.x - c.x) * k;
    c.y += (p.y - c.y) * k;
    c.scale += (p.scale - c.scale) * k;
    this.dragCurrent += (this.drag - this.dragCurrent) * Math.min(1, k * 1.6);
    this.group.rotation.set(c.rotX, c.rotY + this.dragCurrent, 0);
    this.group.position.set(c.x, c.y, 0);
    this.group.scale.setScalar(c.scale);
  }

  private tick = (ms: number) => {
    const dt = this.lastT ? Math.min(0.05, (ms - this.lastT) / 1000) : 0.016;
    this.lastT = ms;
    this.uniforms.uTime.value += dt;
    this.apply(this.opts.reducedMotion ? 1 : 1 - Math.exp(-dt * 7), dt);
    this.renderer.render(this.scene, this.camera);
  };

  /** Lleva la prenda a la pose pedida sin animar (primer cuadro). */
  snap() {
    this.dragCurrent = this.drag;
    this.apply(1, 0);
  }

  /**
   * Modo contenido: prenda centrada y tamaño fijo para sacar fotos o grabar.
   * Devuelve cómo dibujar cada cuadro y cómo volver al visor normal.
   */
  beginExport(w: number, h: number) {
    this.pause(true);
    const saved = { drag: this.drag, pose: { ...this.pose }, fov: this.camera.fov, ratio: this.renderer.getPixelRatio() };
    this.velocity = 0;
    Object.assign(this.pose, { rotX: 0.03, rotY: 0, x: 0, y: 0.08, scale: 1 });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(13)) / Math.min(1, w / h / 0.86)));
    this.camera.updateProjectionMatrix();
    return {
      draw: (target: CanvasRenderingContext2D, angle: number, seconds: number) => {
        this.uniforms.uTime.value = seconds;
        this.drag = this.dragCurrent = angle;
        this.apply(1, 0);
        this.renderer.render(this.scene, this.camera);
        target.drawImage(this.canvas, 0, 0, w, h);
      },
      end: () => {
        Object.assign(this.pose, saved.pose);
        this.drag = this.dragCurrent = saved.drag;
        this.camera.fov = saved.fov;
        this.renderer.setPixelRatio(saved.ratio);
        this.resize();
        this.pause(false);
      },
    };
  }

  pause(p: boolean) {
    this.renderer.setAnimationLoop(p || this.disposed || !this.visible ? null : this.tick);
    this.lastT = 0;
  }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.ro.disconnect();
    this.io.disconnect();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
