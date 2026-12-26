import * as THREE from 'three';
import type { Cue, Film } from '../anime/films';
import { clamp01, ease, lerp, span } from '../anime/ink';
import { SUN, cityLight, road, skyline } from './city';
import { WHEEL_R, rnd, skateboard } from './skateboard';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const T = { pull: 2.5, pop: 3.9, land: 5.35, still: 6.1 };

/** Velocidad del piso en unidades (10 cm) por segundo; en el aire va en cámara lenta. */
const speed = (t: number) => {
  if (t < T.pop) return 34;
  if (t < T.land) return lerp(34, 9, Math.min(1, (t - T.pop) / 0.25));
  return t < T.still ? lerp(20, 12, span(t, T.land, T.still)) : 0;
};
const PATH = (() => {
  const d = [0];
  for (let i = 1; i <= 800; i++) d.push(d[i - 1] + speed(i / 100) / 100);
  return d;
})();
const distance = (t: number) => {
  const i = Math.min(799, Math.floor(t * 100));
  return lerp(PATH[i], PATH[i + 1], clamp01(t * 100 - i));
};

/** Patineta filmada como con el celular pegado al piso: la rueda, la tabla andando, un flip y la gráfica. */
export class RealSkate implements Film {
  duration = 7.4;
  short = 2.5;
  reveal = Infinity;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 1.6, 0.05, 400);
  private board;
  private road = road();
  private sky: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private env: THREE.WebGLRenderTarget;
  private key = new THREE.DirectionalLight('#ffc58a', 6.5);
  private flare: THREE.Sprite;
  private grit: THREE.InstancedMesh;
  private contact = new THREE.Group();
  private aspect = 1.6;

  private constructor(renderer: THREE.WebGLRenderer, dragon: HTMLImageElement) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    const map = skyline();
    map.wrapS = THREE.RepeatWrapping;
    this.env = cityLight(renderer, map);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = 0.85;
    this.scene.fog = new THREE.Fog('#a8694f', 24, 140);
    this.sky = new THREE.Mesh(new THREE.CylinderGeometry(170, 170, 220, 64, 1, true), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false }));
    this.sky.position.y = 98;
    this.scene.background = new THREE.Color('#16203f');
    // El sol del dibujo queda justo detrás de donde viene la luz.
    this.sky.rotation.y = Math.atan2(SUN.x, SUN.z) - Math.PI;
    this.board = skateboard(dragon);
    const k = this.key;
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024);
    k.shadow.radius = 3;
    k.shadow.normalBias = 0.012;
    k.shadow.bias = -0.0004;
    Object.assign(k.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 1, far: 60 });
    k.position.copy(SUN).multiplyScalar(30);
    const fill = new THREE.DirectionalLight('#c3d3ff', 1.7);
    fill.position.set(6, 9, 14);

    const glow = document.createElement('canvas');
    glow.width = glow.height = 256;
    const c = glow.getContext('2d')!;
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, 'rgba(255,240,210,1)'], [0.08, 'rgba(255,214,150,.8)'], [0.3, 'rgba(255,160,80,.22)'], [1, 'rgba(255,120,40,0)']].forEach(([o, v]) => g.addColorStop(o as number, v as string));
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    this.flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glow), blending: THREE.AdditiveBlending, depthTest: true, depthWrite: false, fog: false }));
    this.flare.scale.setScalar(59);
    this.flare.position.copy(SUN).multiplyScalar(100);

    this.grit = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.012, 0), new THREE.MeshStandardMaterial({ color: '#8d8175', roughness: 0.9 }), 70);
    this.grit.frustumCulled = false;
    // Rebote cálido del piso en la panza de la tabla y sombra de contacto de cada rueda.
    const bounce = new THREE.HemisphereLight('#8b97c9', '#b9774f', 1.1);
    const dark = document.createElement('canvas');
    dark.width = dark.height = 128;
    const d = dark.getContext('2d')!;
    const s = d.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, 'rgba(0,0,0,.95)'], [0.35, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']].forEach(([o, v]) => s.addColorStop(o as number, v as string));
    d.fillStyle = s;
    d.fillRect(0, 0, 128, 128);
    const blob = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dark), transparent: true, depthWrite: false, fog: false });
    for (const x of [1.95, -1.95]) for (const z of [0.86, -0.86]) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2), blob);
      o.position.set(x, 0.004, z);
      this.contact.add(o);
    }
    this.scene.add(bounce, this.contact, this.camera, this.sky, this.road.object, this.board.group, k, k.target, fill, this.flare, this.grit);
  }

  static async create(renderer: THREE.WebGLRenderer) {
    const dragon = new Image();
    dragon.src = '/assets/cutouts/isotipo.webp';
    await dragon.decode();
    return new RealSkate(renderer, dragon);
  }

  private shot(pos: THREE.Vector3, look: THREE.Vector3, fov: number, roll = 0) {
    const c = this.camera;
    c.position.copy(pos);
    c.up.set(0, 1, 0);
    c.lookAt(look);
    c.rotateZ(roll);
    c.fov = this.aspect < 1 ? Math.min(74, fov * lerp(1.65, 1, this.aspect)) : fov;
    c.updateProjectionMatrix();
    this.road.uniforms.uFocus.value.set(look.x, 0, look.z);
  }

  update(t: number, width: number, height: number): Cue {
    this.aspect = this.camera.aspect = width / height;
    const b = this.board.group;
    const v = speed(t);
    const gone = distance(Math.min(t, 7.9));
    this.road.uniforms.uOff.value = gone;
    this.road.uniforms.uBlur.value = v / 95;
    this.sky.material.map!.offset.x = -gone * 0.00006;
    this.board.roll(gone / WHEEL_R, clamp01((v - 3) / 9));
    // Vibración del piso y pulso de quien filma.
    const back = this.aspect > 1 ? 9.2 : 14.5;
    const buzz = v > 10 && (t < T.pop || t > T.land) ? 1 : 0;
    const hand = V(Math.sin(t * 2.3) * 0.02 + Math.sin(t * 5.1) * 0.008, Math.sin(t * 2.9 + 1) * 0.016 + Math.sin(t * 27) * 0.0035 * buzz, 0);
    b.position.set(0, Math.max(0, Math.sin(t * 61) * Math.sin(t * 13)) * 0.006 * buzz, 0);
    b.rotation.set(0, Math.sin(t * 1.7) * 0.012, 0);

    if (t < T.pull) {
      // Pegado a la rueda de adelante, con la calle corriendo hacia la cámara.
      const k = ease(t / T.pull);
      this.shot(V(lerp(3.3, 2.75, k), lerp(0.2, 0.34, k), lerp(1.95, 2.5, k)).add(hand), V(lerp(1.98, 1.8, k), lerp(0.3, 0.36, k), 0.72).add(hand), lerp(33, 36, k), -0.05);
    } else if (t < T.pop) {
      const k = ease(span(t, T.pull, T.pop));
      const far = V(2.6, 0.75, back);
      this.shot(V(2.75, 0.34, 2.5).lerp(far, k).add(hand), V(1.8, 0.36, 0.72).lerp(V(0, 0.75, 0), k).add(hand), lerp(36, 40, k), lerp(-0.05, -0.02, k));
      const crouch = ease(span(t, T.pop - 0.14, T.pop));
      b.rotation.z = crouch * 0.12;
      b.position.y += crouch * 0.14;
    } else if (t < T.still) {
      const u = span(t, T.pop, T.land);
      const air = Math.sin(Math.PI * u);
      const spin = ease(span(u, 0.08, 0.86));
      const bump = t > T.land ? Math.exp(-(t - T.land) * 9) * Math.sin((t - T.land) * 34) * 0.07 : 0;
      b.rotation.set(-spin * Math.PI * 2, Math.sin(t * 1.7) * 0.012 + air * 0.16, 0.5 * Math.sin(Math.PI * span(u, 0, 0.5)) * (1 - span(u, 0.2, 0.7)) + bump);
      // Gira sobre su centro, no sobre las ruedas.
      const c = 0.75;
      b.position.y = air * 3.3 + c - c * Math.cos(b.rotation.x);
      b.position.z = -c * Math.sin(b.rotation.x);
      const k = ease(u);
      this.shot(V(lerp(2.6, -1.6, k), lerp(0.75, 0.5, air), back).add(hand), V(0, 0.75 + air * 2.3, 0).add(hand), 42, lerp(-0.02, 0.05, k));
    } else {
      // Quieta sobre el canto, como la dejan en la vereda: se ve la gráfica.
      const k = ease(span(t, T.still, this.duration + 0.6));
      const wide = this.aspect > 1;
      b.rotation.set(-Math.PI / 2, 0, 0);
      b.position.set(0, 1.03, -0.75);
      const drift = V(Math.sin(t * 0.5) * 0.08, Math.sin(t * 0.4) * 0.03, 0);
      const from = wide ? V(2.6, 0.9, 9.5) : V(2, 1.2, 12);
      const to = wide ? V(-3.4, 1.6, 15.6) : V(0.6, 1.9, 16);
      const look = wide ? V(-4.3, 1.1, 0) : V(0, -0.9, 0);
      this.shot(from.lerp(to, k).add(drift), look, 38, 0);
      this.road.uniforms.uFocus.value.set(0, 0, 0);
    }

    this.contact.visible = t < T.pop - 0.1 || (t > T.land && t < T.still);

    // Piedritas que levanta la rueda.
    const m = new THREE.Matrix4();
    for (let i = 0; i < 70; i++) {
      const life = 0.32 + rnd(i) * 0.3;
      const age = (t * 0.9 + rnd(i + 0.5) * 4) % life;
      const on = v > 25 && t < T.pop && rnd(i + Math.floor((t * 0.9 + rnd(i + 0.5) * 4) / life)) > 0.55;
      const s = on ? 0.3 + rnd(i + 0.8) : 0;
      m.makeScale(s, s, s).setPosition(1.9 - age * (6 + rnd(i + 0.2) * 9), Math.max(0.01, 0.02 + age * (1.4 + rnd(i + 0.3) * 2) - age * age * 6), (i % 2 ? 0.86 : -0.86) + (rnd(i + 0.6) - 0.5) * 0.7 * (0.3 + age * 3));
      this.grit.setMatrixAt(i, m);
    }
    this.grit.instanceMatrix.needsUpdate = true;
    return {};
  }

  dispose() {
    this.env.dispose();
    this.road.textures.forEach((x) => x.dispose());
    this.scene.traverse((o) => {
      const x = o as THREE.Mesh;
      x.geometry?.dispose();
      for (const m of [x.material ?? []].flat()) {
        for (const k of Object.values(m)) if (k instanceof THREE.Texture) k.dispose();
        m.dispose();
      }
    });
    this.grit.dispose();
  }
}
