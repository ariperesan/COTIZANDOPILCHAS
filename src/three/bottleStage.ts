import * as THREE from 'three';
import { studioBottle, studioEnv, type Bottle, type PerfumeModel } from './anime/bottles';

export const BOTTLE_LOOK: Record<PerfumeModel, { bg: string; word: string; ink: string; shadow: string }> = {
  invictus: { bg: '#c9dbe8', word: 'INVICTUS', ink: '#02207a', shadow: '#5f7f9c' },
  sauvage: { bg: '#000c33', word: 'SAUVAGE', ink: '#1f47b8', shadow: '#00041a' },
};

export interface BottleView {
  rotY: number;
  /** Tapa levantada, de 0 a 1. */
  lift: number;
  /** Corrimiento en pantalla, en fracción del alto visible. */
  x: number;
  y: number;
  /** Fracción del alto que ocupa el frasco. */
  size: number;
}

/** Frasco de vidrio en estudio. El fondo es opaco porque el vidrio refracta lo que tiene atrás. */
export class BottleStage {
  readonly view: BottleView = { rotY: -0.35, lift: 0, x: 0, y: 0, size: 0.56 };
  drag = 0;
  spin = 0;
  private now: BottleView = { ...this.view };
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(24, 1, 1, 400);
  private bottle: Bottle;
  private word: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private capY: number;
  private trash: { dispose(): void }[] = [];

  constructor(private renderer: THREE.WebGLRenderer, readonly kind: PerfumeModel, withWord: boolean) {
    const look = BOTTLE_LOOK[kind];
    this.scene.background = new THREE.Color(look.bg);
    const env = studioEnv(renderer, kind);
    this.scene.environment = env.texture;
    this.bottle = studioBottle(kind);
    this.capY = this.bottle.cap.position.y;
    const key = new THREE.DirectionalLight('#ffffff', 1.4);
    key.position.set(-6, 14, 12);
    this.scene.add(this.bottle.group, key);

    const el = document.createElement('canvas');
    el.width = 2048;
    el.height = 760;
    const c = el.getContext('2d')!;
    c.font = 'italic 900 760px "Sofia Sans Extra Condensed"';
    c.fillStyle = look.ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const fit = Math.min(1, 1960 / c.measureText(look.word).width);
    c.setTransform(fit, 0, 0, 1, 1024, 400);
    c.fillText(look.word, 0, 0);
    const map = new THREE.CanvasTexture(el);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    // alphaTest en vez de transparencia: lo transparente no se refracta en el vidrio.
    this.word = new THREE.Mesh(new THREE.PlaneGeometry(1, 760 / 2048), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false }));
    this.word.visible = withWord;
    this.scene.add(this.word);

    const s = document.createElement('canvas');
    s.width = s.height = 256;
    const g = s.getContext('2d')!;
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, `${look.shadow}ee`);
    grad.addColorStop(0.35, `${look.shadow}88`);
    grad.addColorStop(1, `${look.shadow}00`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const smap = new THREE.CanvasTexture(s);
    smap.colorSpace = THREE.SRGBColorSpace;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(17, 11), new THREE.MeshBasicMaterial({ map: smap, transparent: true, depthWrite: false, toneMapped: false }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    this.scene.add(floor);
    this.trash.push(env, this.bottle, map, smap, this.word.geometry, this.word.material, floor.geometry, floor.material);
  }

  snap() {
    Object.assign(this.now, this.view);
  }

  render(dt: number, w: number, h: number) {
    const n = this.now;
    const k = dt ? 1 - Math.exp(-dt * 6) : 1;
    (Object.keys(n) as (keyof BottleView)[]).forEach((key) => (n[key] += (this.view[key] - n[key]) * k));
    this.drag += this.spin * dt;
    const cam = this.camera;
    cam.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    // En pantallas angostas manda el ancho, para que las asas no se corten.
    const visible = Math.max(this.bottle.height / n.size, 13.5 / cam.aspect);
    const d = visible / 2 / tan;
    const mid = this.bottle.height / 2;
    cam.position.set(0, mid + visible * 0.05, d);
    cam.lookAt(0, mid, 0);
    cam.setViewOffset(w, h, -n.x * h, n.y * h, w, h);
    cam.updateProjectionMatrix();
    this.bottle.group.rotation.y = n.rotY + this.drag;
    this.bottle.cap.position.y = this.capY + n.lift * 4.6;
    const wide = Math.min(visible * cam.aspect * 1.02, visible * 2.3) * 1.2;
    this.word.scale.setScalar(wide);
    this.word.position.set(0, mid + 0.6, -d * 0.2);
    this.renderer.render(this.scene, cam);
  }

  dispose() {
    this.trash.forEach((x) => x.dispose());
  }
}

export function bottleRenderer() {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping;
  return r;
}

/** Monta el visor en la página; solo dibuja mientras se ve. */
export async function mountBottle(host: HTMLElement, kind: PerfumeModel, withWord: boolean) {
  await document.fonts.load('italic 900 100px "Sofia Sans Extra Condensed"').catch(() => undefined);
  await document.fonts.load('700 100px "Sofia Sans"').catch(() => undefined);
  const renderer = bottleRenderer();
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  canvas.setAttribute('aria-hidden', 'true');
  let ratio = Math.min(window.devicePixelRatio, 2);
  const stage = new BottleStage(renderer, kind, withWord);
  const size = () => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(host.clientWidth || 1, host.clientHeight || 1, false);
  };
  size();
  host.appendChild(canvas);
  stage.render(0, host.clientWidth, host.clientHeight);
  let [last, frames, spent] = [0, 0, 0];
  const tick = (now: number) => {
    const dt = last ? Math.min(0.06, (now - last) / 1000) : 0;
    spent += last ? (now - last) / 1000 : 0;
    last = now;
    if (++frames === 40) {
      if (spent / 40 > 0.034 && ratio > 0.8) {
        ratio = Math.max(0.75, ratio * 0.7);
        size();
      }
      frames = spent = 0;
    }
    if (dt) stage.render(dt, host.clientWidth, host.clientHeight);
  };
  const io = new IntersectionObserver(([e]) => {
    last = frames = spent = 0;
    renderer.setAnimationLoop(e.isIntersecting ? tick : null);
  });
  const ro = new ResizeObserver(size);
  io.observe(host);
  ro.observe(host);
  return {
    stage,
    dispose: () => {
      renderer.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      stage.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
