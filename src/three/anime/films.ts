import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { GarmentPose } from '../garment';
import { Actor, STAND, mix, pose, run, sequence, type Pose } from './actor';
import { CM, inkBottle, type Bottle, type PerfumeModel } from './bottles';
import { Ink, INK, clamp01, ease, lerp, rnd, span } from './ink';
import { DECK, RIM, arena, ball, board, gate, street, type SetPiece } from './sets';

export type FilmName = 'volcada' | 'flip' | 'perfume-basquet' | 'perfume-skate' | 'clip-invictus' | 'clip-sauvage' | 'real-skate';

/** Lo que se dibuja por encima del 3D en ese instante. */
export interface Cue {
  /** Onomatopeya de manga: texto, posición en % y giro. */
  sfx?: { text: string; x: number; y: number; rot: number; k: number };
  /** Cuadro en negativo del impacto. */
  invert?: boolean;
  /** Nube que tapa la pantalla, de 0 a 1. */
  mist?: number;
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

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const vlerp = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);

function lights(scene: THREE.Scene, sun: string, sky: string, ground: string, at: THREE.Vector3, power = 2.9) {
  const key = new THREE.DirectionalLight(sun, power);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.05;
  key.shadow.bias = -0.0006;
  const c = key.shadow.camera;
  c.left = c.bottom = -6;
  c.right = c.top = 6;
  c.near = 1;
  c.far = 40;
  scene.add(key, key.target, new THREE.HemisphereLight(sky, ground, 1.7));
  const follow = (p: THREE.Vector3) => {
    key.position.copy(p).add(at);
    key.target.position.copy(p);
  };
  follow(V(0, 3, 0));
  return follow;
}

/** Líneas de velocidad detrás del personaje, a 12 cuadros por segundo como en un animé. */
function speedLines(camera: THREE.Camera, ink: Ink) {
  const u = { uK: { value: 0 }, uF: { value: 0 }, uA: { value: 1.6 }, uBg: { value: new THREE.Color('#f39a0b') }, uC: { value: new THREE.Vector2(0.5, 0.5) } };
  const m = ink.keep(new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uK,uF,uA; uniform vec3 uBg; uniform vec2 uC;
      float h(float n){ return fract(sin(n*91.7+uF*17.3)*43758.5); }
      void main(){ vec2 p=(vUv-uC)*vec2(uA,1.); float r=length(p); float a=(atan(p.y,p.x)/6.2832+.5)*150.; float i=floor(a); float f=abs(fract(a)-.5);
        float start=.2+h(i)*.34; float w=smoothstep(start,start+.5,r)*.5*step(.32,h(i+40.));
        float l=step(f,w); vec3 c=mix(uBg,${'vec3(.004,.008,.05)'},l); c=mix(c,vec3(1.),(1.-l)*smoothstep(.42,.05,r)*.75);
        gl_FragColor=vec4(c,step(.02,uK)); 
        #include <colorspace_fragment>
      }`,
  }));
  const p = new THREE.Mesh(ink.keep(new THREE.PlaneGeometry(1, 1)), m);
  p.visible = false;
  p.renderOrder = -1;
  camera.add(p);
  return (on: boolean, t: number, dist = 14, color = '#f39a0b') => {
    p.visible = on;
    if (!on) return;
    const cam = camera as THREE.PerspectiveCamera;
    const h = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 1.05;
    p.position.z = -dist;
    p.scale.set(h * cam.aspect, h, 1);
    u.uK.value = 1;
    u.uA.value = cam.aspect;
    u.uF.value = Math.floor(t * 12);
    u.uBg.value.set(color);
  };
}

/** Partículas calculadas a partir del tiempo desde el disparo. */
function particles(ink: Ink, n: number, star: boolean) {
  const g = ink.keep(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('info', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const m = ink.keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: star ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uS: { value: 800 } },
    vertexShader: 'attribute vec2 info; varying float vA; uniform float uS; void main(){ vA=info.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(700.,info.x*uS/max(.2,-p.z)); }',
    fragmentShader: star
      ? 'varying float vA; void main(){ vec2 p=abs(gl_PointCoord-.5)*2.; float s=max(0.,1.-pow(p.x,.45)-pow(p.y,.45)+.28); gl_FragColor=vec4(vec3(1.,.8,.4)*s*2.2,vA*step(.001,s)); }'
      : 'varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.),vA*smoothstep(1.,.15,r)); }',
  }));
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.visible = false;
  p.renderOrder = 5;
  const pos = g.attributes.position as THREE.BufferAttribute;
  const info = g.attributes.info as THREE.BufferAttribute;
  return {
    object: p,
    set: (on: boolean, scale: number, f: (i: number) => [number, number, number, number, number]) => {
      p.visible = on;
      if (!on) return;
      m.uniforms.uS.value = scale;
      for (let i = 0; i < n; i++) {
        const [x, y, z, s, a] = f(i);
        pos.setXYZ(i, x, y, z);
        info.setXY(i, s, a);
      }
      pos.needsUpdate = info.needsUpdate = true;
    },
  };
}

const pop = (t: number, a: number, b: number) => (t < a || t > b ? 0 : Math.min(1, (t - a) / 0.09) * Math.min(1, (b - t) / 0.12));

abstract class Base implements Film {
  abstract duration: number;
  short = 0;
  reveal = Infinity;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 220);
  protected ink = new Ink();
  protected lines = speedLines(this.camera, this.ink);
  protected aspect = 1.6;
  constructor() {
    this.scene.add(this.camera);
  }
  protected shot(pos: THREE.Vector3, look: THREE.Vector3, fov: number, roll = 0) {
    this.camera.position.copy(pos);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(look);
    this.camera.rotateZ(roll);
    // En vertical se abre el ángulo para que el personaje no se corte.
    this.camera.fov = this.aspect < 1 ? Math.min(78, fov * lerp(1.42, 1, this.aspect)) : fov;
    this.camera.updateProjectionMatrix();
  }
  /** Píxeles por unidad a un metro de cámara, para el tamaño de las partículas. */
  protected px() {
    return this.height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
  }
  private height = 800;
  update(t: number, width: number, height: number): Cue {
    this.aspect = this.camera.aspect = width / height;
    this.height = height;
    this.ink.cell.value = Math.max(5, height / 120);
    this.lines(false, 0);
    return this.act(t);
  }
  /** Reflejo suave que solo toma la prenda fotografiada; la tinta no lo usa. */
  studio(renderer: THREE.WebGLRenderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    this.scene.environment = this.ink.keep(pmrem.fromScene(room, 0.04)).texture;
    this.scene.environmentIntensity = 0.12;
    room.dispose();
    pmrem.dispose();
  }
  protected abstract act(t: number): Cue;
  dispose() {
    this.ink.dispose();
  }
}

// ---------- Básquet: corrida, volcada y prenda ----------

export class Dunk extends Base {
  duration = 5.9;
  short = 2.12;
  reveal = 4.2;
  private set = arena(this.ink);
  private ball = ball(this.ink);
  private light = lights(this.scene, '#fff3dc', '#a9bfff', '#7a4a2a', V(-4, 9, 6));

  constructor(private actor: Actor, actorInk: Ink, private heroPose: () => GarmentPose) {
    super();
    // El personaje usa su propia tinta: se disuelve junto con el estadio.
    this.fades = [this.ink.fade, actorInk.fade];
    actorInk.cell = this.ink.cell;
    this.scene.add(this.set.group, this.ball, actor.root);
    actor.look('basquet');
  }
  private fades: { value: number }[];

  static async create(base: string, renderer: THREE.WebGLRenderer, heroPose: () => GarmentPose) {
    const ink = new Ink();
    const actor = new Actor(ink, 'jugador');
    await actor.loadJersey(base, renderer.capabilities.getMaxAnisotropy());
    const film = new Dunk(actor, ink, heroPose);
    film.owned = ink;
    film.studio(renderer);
    return film;
  }
  private owned?: Ink;

  protected act(t: number): Cue {
    const { actor: a, ball: b } = this;
    const { ring, net, board: bb } = this.set.hoop;
    const T = { jump: 1.45, slam: 2.85, drop: 3.4, land: 3.78, up: 4.4, melt: 4.75, end: 5.7 };
    const cue: Cue = {};
    const u = span(t, T.jump, T.slam);

    // Trayectoria del cuerpo.
    let z = lerp(-15.5, -5.6, span(t, 0, T.jump));
    let y = 0;
    if (t > T.jump) {
      z = lerp(-5.6, -1.28, u);
      y = 3.02 * Math.sin(Math.min(1, u / 0.8) * (Math.PI / 2));
    }
    if (t > T.slam) y = lerp(3.02, 2.75, ease(span(t, T.slam, T.slam + 0.25)));
    if (t > T.drop) y = 2.75 * (1 - span(t, T.drop, T.land) ** 2);
    a.root.position.set(0.12, y, z);

    // Poses.
    const phase = t * 11.5;
    const gather = pose({ hips: [0.3, 0.1, 0], spine: [0.35, 0, 0], neck: [-0.4, 0, 0], lL: [-1.15, 0, 0.08], kL: 1.35, lR: [0.25, 0, 0.05], kR: 0.55, aL: [-0.5, 0, 0.35], eL: 1.2, aR: [-0.6, 0, 0.3], eR: 1.1, cL: 0.6, cR: 0.35 });
    const rise = pose({ hips: [-0.05, -0.25, 0], spine: [-0.12, -0.2, 0], neck: [-0.35, 0.2, 0], lL: [-1.5, 0, 0.12], kL: 1.75, lR: [0.3, 0, 0.06], kR: 0.75, fL: 0.45, fR: 0.7, aL: [-1.2, 0, 0.75], eL: 0.5, aR: [-2.7, 0, 0.2], eR: 0.7, cL: 0.25, cR: 0.3 });
    const cock = pose({ hips: [-0.22, -0.35, 0], spine: [-0.32, -0.25, 0.04], neck: [-0.1, 0.35, 0], lL: [-1.15, 0, 0.2], kL: 1.95, lR: [-0.1, 0, 0.12], kR: 1.75, fL: 0.6, fR: 0.7, aL: [-0.35, 0, 1.3], eL: 0.45, aR: [-3.25, 0, 0.2], eR: 1.25, cL: 0.15, cR: 0.3 });
    const slam = pose({ hips: [0.12, 0.05, 0], spine: [0.38, 0.1, 0], neck: [-0.45, -0.1, 0], lL: [-0.95, 0, 0.22], kL: 1.5, lR: [-0.55, 0, 0.2], kR: 1.7, fL: 0.6, fR: 0.6, aL: [-0.5, 0, 0.95], eL: 0.8, aR: [-2.35, 0, 0.05], eR: 0.15, cL: 0.2, cR: 0.75 });
    const hang = pose({ hips: [-0.2, 0, 0], spine: [-0.05, 0, 0], neck: [-0.2, 0, 0], lL: [-0.5, 0, 0.16], kL: 1.1, lR: [-0.25, 0, 0.16], kR: 0.9, fL: 0.6, fR: 0.6, aL: [-0.5, 0, 0.5], eL: 0.7, aR: [-2.8, 0, 0.05], eR: 0.1, cR: 1 });
    const crouch = pose({ hips: [0.45, 0, 0], spine: [0.45, 0, 0], neck: [-0.65, 0, 0], lL: [-1.45, 0, 0.3], kL: 1.85, fL: -0.35, lR: [-1.3, 0, 0.3], kR: 1.75, fR: -0.35, aL: [-0.2, 0, 0.75], eL: 0.6, aR: [-0.2, 0, 0.75], eR: 0.6 });
    const proud = pose({ hips: [0, 0, 0], spine: [-0.02, 0, 0], neck: [0.04, 0.12, 0], aL: [0.08, 0, 0.26], eL: 0.32, aR: [0.08, 0, 0.26], eR: 0.32, lL: [0, 0, 0.17], lR: [0, 0, 0.17], cL: 1, cR: 1 });

    let p: Pose;
    if (t < T.jump) p = mix(run(phase), gather, ease(span(t, T.jump - 0.22, T.jump)));
    else p = sequence(t, [[T.jump, gather], [1.75, rise], [2.35, cock], [2.68, cock], [T.slam, slam], [3.1, hang], [T.drop, hang], [T.land, crouch], [T.land + 0.12, crouch], [T.up, proud], [9, proud]]);
    const air = t > T.jump && t < T.land;
    a.apply(p, air ? null : 0);

    // Pelota: pique, mano, aro y rebote.
    const down = Math.abs(Math.cos((phase + 0.6) / 2));
    if (t < T.jump - 0.15) {
      b.position.set(-0.78, 0.335 + down * 2.05, z + 0.85);
      a.reach('R', V(-0.78, Math.max(2.05, b.position.y + 0.55), z + 0.62), V(-0.8, -0.2, -0.6), 0.9);
      a.handR.group.rotation.set(-1.15, 0, 0);
      b.rotation.set(t * 9, 0, 0.4);
    } else {
      const hit = span(t, T.slam - 0.13, T.slam);
      if (t < T.drop) a.reach('R', t < T.slam + 0.1 ? V(-0.12, RIM.y + 0.72, -0.42) : V(-0.05, RIM.y + 0.18, -0.68), V(-0.7, 0.2, -0.6), hit);
      if (t < T.slam) {
        a.handR.group.updateWorldMatrix(true, false);
        const held = a.handR.group.localToWorld(V(0.36, -0.17, 0.02));
        b.position.copy(vlerp(held, V(0, RIM.y + 0.3, 0), hit));
        b.rotation.set(0.6, 0.4 + t, 0.4);
      } else {
        const f = t - T.slam;
        const fall = RIM.y + 0.1 - 9 * f - 16 * f * f;
        const f2 = Math.max(0, t - 3.33);
        b.position.set(f2 * 1.8, fall > 0.335 ? fall : 0.335 + Math.abs(Math.sin(f2 * 4.2)) * 3 * Math.exp(-f2 * 1.4), f2 * 2.4);
        b.rotation.set(t * 7, 0, 0);
      }
    }

    // El aro vibra y la red se estira.
    const s = Math.max(0, t - T.slam);
    const shake = t > T.slam ? Math.exp(-s * 3.2) : 0;
    ring.rotation.x = shake * 0.16 * Math.cos(s * 34);
    bb.rotation.x = shake * 0.03 * Math.cos(s * 30);
    net.scale.set(1 + shake * 0.35 * Math.sin(s * 22), 1 + shake * 0.4 * Math.cos(s * 17), 1 + shake * 0.35 * Math.sin(s * 22));
    const boom = shake * 0.16;
    const jolt = V(boom * Math.sin(t * 91), boom * Math.cos(t * 77), 0);

    a.face(t > 1.9 && t < 3.3 ? 'grito' : t > T.up ? 'sonrisa' : 'foco');
    a.fabric.uTime.value = t;
    a.fabric.uWind.value = lerp(air ? 0.03 : 0.012, 0.012, span(t, T.melt, T.end));
    this.set.update(t, clamp01(0.25 + ease(span(t, 2.5, 2.9))));
    this.light(V(0, y + 3, z));

    // Cámara.
    const me = V(0, y + 3.3, z);
    if (t < T.jump) {
      const k = span(t, 0, T.jump);
      this.shot(V(lerp(4.6, 3.4, k), lerp(1.2, 1.9, k), z + lerp(6.2, 5.2, k)), me.clone().add(V(0, -0.2, 0)), 42, 0.05);
    } else if (t < 2.12) {
      this.shot(V(2.3, 0.6, lerp(1.6, 2.6, span(t, T.jump, 2.12))), me.clone().add(V(0, 0.2, 0)), 46, -0.12);
    } else if (t < 2.72) {
      const k = span(t, 2.12, 2.72);
      this.shot(V(lerp(3.3, 2.6, k), y + 3.5, z + lerp(4.4, 3.5, k)), V(-0.1, y + 4.55, z), 42, 0.14);
      this.lines(true, t, 12);
      cue.sfx = { text: '¡AHORA!', x: 24, y: 24, rot: -11, k: pop(t, 2.2, 2.7) };
    } else if (t < T.drop) {
      this.shot(V(4.1, 6.7, 1.9).add(jolt), V(0, 7.7, -0.8), 48, 0.1);
      if (t > T.slam && t < T.slam + 0.2) this.lines(true, t, 13, '#ffffff');
      cue.invert = t >= T.slam && t < T.slam + 0.085;
      cue.sfx = { text: '¡CLAVADA!', x: 32, y: 74, rot: -8, k: pop(t, T.slam + 0.02, T.drop) };
    } else {
      const k = ease(span(t, T.drop, T.melt));
      this.shot(vlerp(V(1.7, 0.9, 5.4), V(0.7, 3.3, 5.2), k), V(0, Math.max(lerp(2.4, 3.6, k), y + 2.6), z), 46);
      const m = ease(span(t, T.melt - 0.1, T.end));
      if (m > 0) {
        // La cámara termina en el mismo encuadre que el visor de la portada.
        const h = this.heroPose();
        const hero = new THREE.Matrix4().compose(V(h.x, h.y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(h.rotX, h.rotY, 0)), V(h.scale, h.scale, h.scale));
        const end = a.jersey.matrixWorld.clone().multiply(hero.invert()).multiply(new THREE.Matrix4().makeTranslation(0, 0, 5.4));
        const [pos, q, sc] = [V(0, 0, 0), new THREE.Quaternion(), V(0, 0, 0)];
        end.decompose(pos, q, sc);
        this.camera.position.lerp(pos, m);
        this.camera.quaternion.slerp(q, m);
        this.camera.fov = lerp(this.camera.fov, 26, m);
        this.camera.updateProjectionMatrix();
      }
    }
    const f = span(t, T.melt, T.end - 0.25);
    this.fades.forEach((x) => (x.value = f));
    a.fabric.uWorn.value = 1 - ease(span(t, T.melt + 0.35, T.end));
    return cue;
  }
  dispose() {
    this.actor.dispose();
    this.owned?.dispose();
    super.dispose();
  }
}

// ---------- Skate: flip ----------

const RIDE = pose({ hips: [0.12, 0, 0], spine: [0.22, 0.1, 0], neck: [-0.2, 0.35, 0], lL: [-0.5, 0.2, 0.36], kL: 0.75, fL: -0.25, lR: [-0.5, 0.2, 0.36], kR: 0.75, fR: -0.25, aL: [-0.15, 0, 0.75], eL: 0.6, aR: [-0.1, 0, 0.7], eR: 0.55, cL: 0.4, cR: 0.4 });

export class Flip extends Base {
  duration = 4.6;
  short = 1.1;
  private set = street(this.ink);
  private deck = board(this.ink);
  private actor = new Actor(this.ink, 'skater');
  private light = lights(this.scene, '#ffdf9e', '#a6a9ff', '#7a3a2a', V(-6, 9, 8), 3.1);

  constructor() {
    super();
    this.scene.add(this.set.group, this.deck, this.actor.root);
    this.actor.look('skate');
  }

  protected act(t: number): Cue {
    const a = this.actor;
    const cue: Cue = {};
    const T = { pop: 1.35, land: 2.6, stop: 3.7 };
    const u = span(t, T.pop, T.land);
    const x = t < T.pop ? lerp(-12.5, -3.4, t / T.pop) : t < T.land ? lerp(-3.4, -0.4, u) : lerp(-0.4, 1.6, 1 - (1 - span(t, T.land, T.stop)) ** 2);
    const air = t > T.pop && t < T.land;
    const jump = air ? 2.35 * Math.sin(Math.PI * u) : 0;
    const flip = ease(span(u, 0.12, 0.74));

    const low = mix(RIDE, pose({ ...RIDE, hips: [0.35, 0, 0], spine: [0.5, 0.1, 0], lL: [-1.2, 0.2, 0.42], kL: 1.7, fL: -0.5, lR: [-1.2, 0.2, 0.42], kR: 1.7, fR: -0.5, aL: [0.3, 0, 0.6], aR: [0.3, 0, 0.6] }), 1);
    const tuck = pose({ hips: [0.2, -0.15, 0.08], spine: [0.42, -0.15, 0], neck: [0.05, 0.1, 0], lL: [-1.5, 0.25, 0.62], kL: 1.85, fL: -0.1, lR: [-1.25, 0.25, 0.5], kR: 1.95, fR: 0.1, aL: [-0.5, 0, 1.55], eL: 0.45, aR: [-0.2, 0, 1.4], eR: 0.6, cL: 0.2, cR: 0.2 });
    const chill = pose({ hips: [0, -0.12, 0.03], spine: [-0.03, -0.06, -0.02], neck: [0.06, -0.15, 0.05], lL: [-0.42, 0.35, 0.3], kL: 0.62, fL: -0.12, lR: [0, 0.1, 0.12], kR: 0.04, aL: [0.1, -0.4, 0.2], eL: 0.45, aR: [0.02, 0, 0.2], eR: 0.35, cL: 0.6, cR: 0.6 });
    const breathe = Math.sin(t * 2.1) * 0.012;
    const p = sequence(t, [[0, RIDE], [0.95, RIDE], [T.pop - 0.05, low], [T.pop + 0.28, tuck], [T.land - 0.32, tuck], [T.land, mix(RIDE, low, 0.5)], [T.land + 0.14, low], [T.land + 0.6, RIDE], [T.stop - 0.2, RIDE], [T.stop + 0.35, chill], [99, chill]]);
    p.spine = [p.spine[0] + breathe, p.spine[1], p.spine[2]];

    // Al frenar pisa el piso con el pie de atrás y deja el de adelante sobre la tabla.
    const step = ease(span(t, T.stop - 0.15, T.stop + 0.3));
    a.root.position.set(x - 0.62 * step, 0, 0.15 * step);
    a.root.rotation.y = lerp(0.12, -0.16, step);
    a.apply(p, lerp(DECK, 0, step) + jump);
    this.deck.position.set(x + 0.12 * step, DECK - 0.052 + Math.max(0, jump - (air ? 0.34 * Math.sin(Math.PI * clamp01(u * 1.25)) : 0)), 0.15);
    this.deck.rotation.set(-flip * Math.PI * 2, air ? 0.12 * Math.sin(Math.PI * u) : -0.2 * step, air ? 0.5 * Math.sin(Math.PI * span(u, 0, 0.35)) * (1 - span(u, 0.2, 0.5)) : 0);
    a.face(air ? 'grito' : t > T.land ? 'sonrisa' : 'foco');
    this.light(V(x, 3, 0));

    if (t < T.pop) this.shot(V(x + 2.6, 1.5, 8.4), V(x + 0.6, 2.6, 0), 42, 0.03);
    else if (t < T.land) {
      const k = ease(u);
      this.shot(V(x + lerp(1.9, -1.2, k), 0.65, lerp(7.2, 6.4, k)), V(x, lerp(2.6, 3.9, Math.sin(Math.PI * u)), 0), 50, -0.1);
      if (u > 0.22 && u < 0.7) this.lines(true, t, 11, '#ff7a1c');
      cue.sfx = { text: '¡FLIP!', x: 76, y: 28, rot: 9, k: pop(u, 0.26, 0.72) };
    } else {
      const k = ease(span(t, T.land, T.stop + 0.4));
      const wide = this.aspect > 1;
      // Encuadre final de portada: a la derecha en pantalla ancha, arriba en el celular.
      const end = wide ? V(-1.4, 2.7, 12.4) : V(1.1, 2.1, 13.5);
      const look = wide ? V(-1.7, 3.0, 0) : V(1.1, 1.25, 0);
      this.shot(vlerp(V(x - 1, 1.1, 6.6), end, k).add(V(Math.sin(t * 0.5) * 0.1 * k, 0, 0)), vlerp(V(x, 2.7, 0), look, k), lerp(48, 34, k));
      cue.sfx = { text: '¡CLAC!', x: 26, y: 70, rot: -8, k: pop(t, T.land + 0.02, T.land + 0.5) };
    }
    return cue;
  }
  dispose() {
    this.actor.dispose();
    super.dispose();
  }
}

// ---------- Del juego al perfume ----------

/** Dos disparos al cuello, con el frasco derecho en la mano. Lo comparten los pases y los clips. */
class Spray {
  readonly bottle: Bottle;
  private mist: ReturnType<typeof particles>[];
  constructor(ink: Ink, scene: THREE.Scene, private actor: Actor, kind: PerfumeModel) {
    this.bottle = inkBottle(ink, kind);
    this.bottle.group.scale.setScalar(CM * 1.12);
    this.mist = [0, 1, 2].map(() => particles(ink, 170, false));
    scene.add(this.bottle.group, ...this.mist.map((m) => m.object));
  }
  show(on: boolean) {
    this.bottle.group.visible = on;
    if (!on) this.mist.forEach((m) => (m.object.visible = false));
  }
  /** Mano y frasco: `at` es el centro del frasco respecto del personaje; `aim`, hacia dónde dispara. */
  hold(at: THREE.Vector3, aim: THREE.Vector3, weight = 1) {
    const a = this.actor;
    a.root.updateMatrixWorld(true);
    const world = a.root.localToWorld(at.clone());
    const target = a.root.localToWorld(aim.clone());
    const f = target.clone().sub(world).setY(0).normalize();
    // Dedos cruzados respecto del disparo, pulgar arriba, palma contra el vidrio.
    const right = a.root.localToWorld(V(-1, 0, 0)).sub(a.root.position).normalize();
    const palm = f.clone().multiplyScalar(0.25).addScaledVector(right, -1).setY(0).normalize();
    const up = V(0, 1, 0);
    const yAxis = up.clone().cross(palm).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(palm, yAxis, up));
    const wrist = world.clone().addScaledVector(palm, -0.13).addScaledVector(yAxis, 0.16);
    a.reach('R', wrist, a.root.localToWorld(V(-1.2, -1.1, -0.4)).sub(a.root.position), weight);
    const h = a.handR.group;
    const parent = h.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
    h.quaternion.slerp(parent.multiply(q), weight);
    a.handR.curl(0.78);
    const g = this.bottle.group;
    h.updateWorldMatrix(true, false);
    const c = h.localToWorld(V(0.13, -0.16, 0));
    g.position.copy(c).add(V(0, -this.bottle.height * 0.42 * CM * 1.12, 0));
    // Se gira para que la etiqueta quede a la vista, no del todo de espaldas a cámara.
    g.rotation.set(0, Math.atan2(f.x, f.z) * 0.35 + 0.42, 0);
  }
  /** Nube número `i`, disparada hace `dt` segundos. */
  puff(i: number, dt: number, to: THREE.Vector3, px: number, big = 1) {
    const from = this.bottle.group.localToWorld(this.bottle.nozzle.clone());
    const dir = to.clone().sub(from);
    const len = dir.length();
    dir.normalize();
    const [s1, s2] = [V(0, 1, 0).cross(dir).normalize(), V(0, 0, 0)];
    s2.crossVectors(dir, s1);
    this.mist[i].set(dt > 0 && dt < 1.3, px, (n) => {
      const r = (k: number) => rnd(n * 3.7 + k * 57 + i * 401);
      const age = dt - r(1) * 0.24;
      if (age < 0) return [0, -50, 0, 0, 0];
      const go = len * (0.75 + r(2) * 0.75) * (1 - Math.exp(-age * 7));
      const wide = go * 0.34 * Math.sqrt(r(3));
      const an = r(4) * Math.PI * 2;
      const q = from.clone().addScaledVector(dir, go).addScaledVector(s1, Math.cos(an) * wide).addScaledVector(s2, Math.sin(an) * wide);
      return [q.x, q.y + age * 0.14, q.z, (0.1 + age * 0.62 * (0.5 + r(5))) * big, 0.5 * Math.max(0, 1 - age / (0.7 + r(6) * 0.35))];
    });
  }
}

const NECK_R = V(-0.2, 4.28, 0.12);
const NECK_L = V(0.24, 4.28, 0.14);

export class ToPerfume extends Base {
  duration = 6.9;
  short = 2.55;
  private set: SetPiece;
  private prop: THREE.Group;
  private spray: Spray;
  private stars = particles(this.ink, 130, true);
  private light: (p: THREE.Vector3) => void;
  private flash = new THREE.PointLight('#ffd58a', 0, 14);

  constructor(private from: 'basquet' | 'skate', private actor: Actor, private actorInk: Ink) {
    super();
    const night = from === 'basquet';
    this.set = night ? gate(this.ink) : street(this.ink);
    this.prop = night ? ball(this.ink) : board(this.ink);
    this.light = night
      ? lights(this.scene, '#ffe2ae', '#93a8ff', '#3b2c5c', V(-4, 7, 9), 2.8)
      : lights(this.scene, '#ffdf9e', '#a6a9ff', '#7a3a2a', V(-6, 9, 8), 3.1);
    this.spray = new Spray(actorInk, this.scene, actor, night ? 'invictus' : 'sauvage');
    actorInk.cell = this.ink.cell;
    this.scene.add(this.set.group, this.prop, actor.root, this.stars.object, this.flash);
  }

  static async create(from: 'basquet' | 'skate', base: string, renderer: THREE.WebGLRenderer) {
    const ink = new Ink();
    const actor = new Actor(ink, from === 'basquet' ? 'jugador' : 'skater');
    if (from === 'basquet') await actor.loadJersey(base, renderer.capabilities.getMaxAnisotropy());
    const film = new ToPerfume(from, actor, ink);
    film.studio(renderer);
    return film;
  }

  protected act(t: number): Cue {
    const { actor: a, spray: sp, prop } = this;
    const hoops = this.from === 'basquet';
    const T = { stop: 1.55, spin: 1.65, swap: 2.05, done: 2.55, s1: 3.3, s2: 4.2, out: 5.05, end: 6.9 };
    const cue: Cue = {};
    const fancy = t >= T.swap;
    a.look(fancy ? (hoops ? 'traje' : 'street') : hoops ? 'basquet' : 'skate');
    a.fabric.uTime.value = t;

    // Llegada: el jugador sale caminando del estadio; el skater deja rodar la tabla.
    const arrive = span(t, 0, T.stop);
    const z = hoops ? lerp(-13, 0, 1 - (1 - arrive) ** 1.35) : 0;
    const x = hoops ? 0 : lerp(-8, 0, 1 - (1 - span(t, 0, 1.15)) ** 1.6);
    const turn = ease(span(t, T.spin, T.done));
    a.root.position.set(x, 0, z);
    a.root.rotation.y = turn * Math.PI * 4;

    const open = pose({ spine: [-0.08, 0, 0], neck: [-0.12, 0, 0], aL: [-0.15, 0, 0.75], aR: [-0.15, 0, 0.75], eL: 0.7, eR: 0.7, lL: [-0.1, 0, 0.06], lR: [0.06, 0, 0.06], cL: 0.2, cR: 0.2 });
    const elegant = pose({ hips: [0, 0.12, 0.02], spine: [-0.02, -0.05, -0.02], neck: [0.02, 0.06, 0.03], lL: [-0.16, 0.2, 0.14], kL: 0.18, lR: [0.02, 0.1, 0.12], aL: [-0.28, -0.7, 0.18], eL: 1.05, aR: [-0.4, 0, 0.3], eR: 1, cL: 0.75, cR: 0.7 });
    const tiltL = pose({ ...elegant, neck: [-0.16, 0.2, 0.34] });
    const tiltR = pose({ ...elegant, spine: [-0.03, 0.12, 0.02], neck: [-0.16, -0.24, -0.34] });
    const walk = mix(run(t * 6.6, 0.42), STAND, ease(span(t, T.stop - 0.3, T.stop)));
    const roll = mix(RIDE, STAND, ease(span(t, 0.95, T.stop)));
    const p = t < T.stop
      ? hoops ? walk : roll
      : sequence(t, [[T.stop, STAND], [T.spin + 0.25, open], [T.swap + 0.15, open], [T.done + 0.15, elegant], [T.s1 - 0.15, tiltL], [T.s1 + 0.4, tiltL], [T.s2 - 0.1, tiltR], [T.s2 + 0.45, tiltR], [T.out, elegant], [99, elegant]]);
    const onDeck = hoops ? 0 : 1 - ease(span(t, 1.0, 1.25));
    const hop = hoops ? 0 : Math.sin(Math.PI * span(t, 0.95, 1.3)) * 0.35;
    a.apply(p, DECK * onDeck + hop);

    if (hoops) {
      const toss = span(t, 1.0, 1.7);
      if (toss <= 0) {
        a.reach('L', a.root.localToWorld(V(0.92, 2.72, 0.12)), V(0.9, -0.3, -0.8), 1);
        prop.position.copy(a.root.localToWorld(V(0.78, 2.98, 0.28)));
      } else prop.position.set(0.78 + toss * 7, Math.max(0.335, 2.98 + 3.4 * toss - 8 * toss * toss), z + 0.3 + toss * 1.5);
      prop.rotation.set(t * 5, 0, -t * 4);
    } else {
      const go = Math.max(0, t - 1.05);
      prop.position.set(x + go * 7.5, DECK - 0.052, 0.15);
      prop.rotation.set(0, 0, 0);
    }

    // Transformación: anillo de chispas que sube mientras gira.
    const m = span(t, T.spin, T.done + 0.25);
    const px = this.px();
    this.stars.set(m > 0 && m < 1, px, (i) => {
      const k = i / 130;
      const an = k * 34 + t * 7;
      const h = clamp01(m * 1.5 - k * 0.45);
      const r = 1.05 + 0.5 * Math.sin(Math.PI * h) + rnd(i) * 0.3;
      return [x + Math.cos(an) * r, h * 6.1, z + Math.sin(an) * r, 0.12 + rnd(i + 9) * 0.34, Math.sin(Math.PI * clamp01(h)) * (1 - m * 0.3)];
    });
    this.flash.position.set(x, 3.4, z + 2);
    this.flash.intensity = 90 * Math.exp(-(((t - T.swap) / 0.16) ** 2));

    // Frasco y disparos.
    const got = t > T.swap + 0.05;
    sp.show(got);
    if (got) {
      const rest = V(-0.62, 3.75, 1.0);
      const one = V(-0.82, 4.1, 0.78);
      const two = V(0.52, 4.02, 1.12);
      const give = V(-0.3, 4.0, 1.42);
      const at = t < T.s1 ? vlerp(rest, one, ease(span(t, T.done + 0.1, T.s1 - 0.12)))
        : t < T.s2 ? vlerp(one, two, ease(span(t, T.s1 + 0.4, T.s2 - 0.12)))
        : vlerp(two, give, ease(span(t, T.s2 + 0.45, T.out + 0.25)));
      const aim = t < T.s1 + 0.45 ? NECK_R : t < T.s2 + 0.5 ? NECK_L : V(0, 4.1, 8);
      sp.hold(at, aim, ease(span(t, T.swap + 0.05, T.done + 0.1)));
      sp.puff(0, t - T.s1, a.root.localToWorld(NECK_R.clone()), px);
      sp.puff(1, t - T.s2, a.root.localToWorld(NECK_L.clone()), px);
      const cam = this.camera.position.clone();
      sp.puff(2, t - (T.out + 0.7), cam.add(V(0, 0, 0.4)), px, 4.5);
    }
    a.face(t < T.spin ? 'foco' : (t > T.s1 - 0.05 && t < T.s1 + 0.6) || (t > T.s2 - 0.05 && t < T.s2 + 0.65) || (t > T.spin && t < T.done) ? 'calma' : 'sonrisa');
    this.set.update(t, 0.5);
    this.light(V(x, 3, z));

    if (t < T.stop) {
      const k = ease(arrive);
      if (hoops) this.shot(V(lerp(-5, -0.6, k), lerp(1.4, 2.4, k), lerp(17, 8.4, k)), V(0, lerp(8.2, 3.1, k), lerp(-7, 0, k)), 44);
      else this.shot(V(x + 1.6, 1.8, 8.6), V(x, 2.8, 0), 44);
    } else if (t < T.done) {
      const k = ease(span(t, T.stop, T.done));
      this.shot(V(lerp(hoops ? -0.6 : 1.6, 0.4, k), lerp(hoops ? 2.4 : 1.8, 3.4, k), lerp(8.5, 7.6, k)), V(0, 3.15, 0), 44);
      if (t > T.swap - 0.18 && t < T.swap + 0.2) this.lines(true, t, 13, hoops ? '#1f47b8' : '#f39a0b');
    } else {
      const k = ease(span(t, T.done, T.done + 0.5));
      const g = ease(span(t, T.out, T.out + 0.8));
      const near = vlerp(V(0.4, 3.4, 7.6), V(0.35, 4.45, 5.1), k);
      const b = this.spray.bottle.group.position;
      this.shot(vlerp(near, V(b.x + 0.12, b.y + 0.42, b.z + 1.9), g), vlerp(vlerp(V(0, 3.15, 0), V(0, 4.35, 0.1), k), V(b.x + 0.02, b.y + 0.24, b.z), g), lerp(44, 37, k));
      const s1 = pop(t, T.s1, T.s1 + 0.42);
      const s2 = pop(t, T.s2, T.s2 + 0.42);
      if (s1) cue.sfx = { text: '¡PSST!', x: 22, y: 42, rot: -9, k: s1 };
      if (s2) cue.sfx = { text: '¡PSST!', x: 79, y: 38, rot: 8, k: s2 };
      cue.mist = ease(span(t, T.out + 0.8, T.end - 0.45));
    }
    return cue;
  }
  dispose() {
    this.actor.dispose();
    this.actorInk.dispose();
    super.dispose();
  }
}

// ---------- Clip vertical para redes: el personaje presenta el perfume ----------

export const CLIP = { hook: 2.6, spray: 5.4, product: 8.6, end: 10.6 };

export class PerfumeClip extends Base {
  duration = CLIP.end;
  private set: SetPiece;
  private spray: Spray;
  private actor: Actor;

  constructor(private kind: PerfumeModel) {
    super();
    const night = kind === 'invictus';
    this.set = night ? gate(this.ink) : street(this.ink);
    this.actor = new Actor(this.ink, night ? 'jugador' : 'skater');
    this.actor.look(night ? 'traje' : 'street');
    this.spray = new Spray(this.ink, this.scene, this.actor, kind);
    this.scene.add(this.set.group, this.actor.root);
    lights(this.scene, night ? '#ffe2ae' : '#ffdf9e', night ? '#93a8ff' : '#a6a9ff', '#5a3350', V(-4, 7, 9), 2.9)(V(0, 3, 0));
  }

  protected act(t: number): Cue {
    const { actor: a, spray: sp } = this;
    const cue: Cue = {};
    const s1 = CLIP.hook + 0.55;
    const s2 = CLIP.hook + 1.6;
    const beat = Math.sin(t * 5.2);
    const talk = pose({ hips: [0, 0.05, 0.02], spine: [0.03 + beat * 0.012, 0.06, 0], neck: [beat * 0.05, 0.08 + Math.sin(t * 2.3) * 0.1, Math.sin(t * 1.7) * 0.06], aL: [-0.75 + beat * 0.08, -0.5, 0.35], eL: 1.45 + beat * 0.12, hL: [0, 0, 0.4], cL: 0.25, cR: 0.75 });
    const p = sequence(t, [[0, talk], [CLIP.hook, talk], [s1 - 0.1, pose({ ...talk, neck: [-0.16, 0.2, 0.32] })], [s1 + 0.4, pose({ ...talk, neck: [-0.16, 0.2, 0.32] })], [s2 - 0.1, pose({ ...talk, neck: [-0.16, -0.22, -0.32] })], [s2 + 0.5, pose({ ...talk, neck: [-0.16, -0.22, -0.32] })], [CLIP.spray, talk], [99, talk]]);
    a.apply(p, 0);
    const show = V(-0.5, 3.98 + beat * 0.02, 1.3);
    const one = V(-0.82, 4.1, 0.78);
    const two = V(0.52, 4.02, 1.12);
    const at = t < s1 ? vlerp(show, one, ease(span(t, CLIP.hook - 0.1, s1 - 0.12))) : t < s2 ? vlerp(one, two, ease(span(t, s1 + 0.4, s2 - 0.12))) : vlerp(two, show, ease(span(t, s2 + 0.5, s2 + 1)));
    sp.hold(at, t < CLIP.hook || t > s2 + 0.6 ? V(0, 4.1, 8) : t < s1 + 0.45 ? NECK_R : NECK_L);
    const px = this.px();
    sp.puff(0, t - s1, NECK_R, px);
    sp.puff(1, t - s2, NECK_L, px);
    a.face((t > s1 - 0.05 && t < s1 + 0.6) || (t > s2 - 0.05 && t < s2 + 0.65) ? 'calma' : t < CLIP.hook && beat > 0.35 ? 'grito' : 'sonrisa');
    this.set.update(t, 0.6);
    // Cámara en mano, como si se filmara solo.
    const w = V(Math.sin(t * 1.9) * 0.05, Math.sin(t * 2.7) * 0.035, 0);
    this.shot(V(0.25, 4.45, 5.2).add(w), V(0, 4.12, 0.1).add(w.multiplyScalar(0.4)), 34, Math.sin(t * 1.3) * 0.012);
    if (t < 0.42) this.lines(true, t, 9);
    const k1 = pop(t, s1, s1 + 0.42);
    const k2 = pop(t, s2, s2 + 0.42);
    if (k1) cue.sfx = { text: '¡PSST!', x: 24, y: 40, rot: -9, k: k1 };
    if (k2) cue.sfx = { text: '¡PSST!', x: 76, y: 38, rot: 8, k: k2 };
    return cue;
  }
  dispose() {
    this.actor.dispose();
    super.dispose();
  }
}

export async function createFilm(name: FilmName, renderer: THREE.WebGLRenderer, base: string, heroPose: () => GarmentPose): Promise<Film> {
  // Las texturas llevan texto: hay que tener la letra antes de dibujarlas.
  await Promise.all([document.fonts.load('italic 900 100px "Sofia Sans Extra Condensed"'), document.fonts.load('900 100px "Sofia Sans Extra Condensed"'), document.fonts.load('700 100px "Sofia Sans"')]).catch(() => undefined);
  switch (name) {
    case 'volcada': return Dunk.create(base, renderer, heroPose);
    case 'flip': return new Flip();
    case 'perfume-basquet': return ToPerfume.create('basquet', base, renderer);
    case 'perfume-skate': return ToPerfume.create('skate', base, renderer);
    case 'real-skate': return (await import('../real/skate')).RealSkate.create(renderer);
    case 'clip-invictus': return new PerfumeClip('invictus');
    case 'clip-sauvage': return new PerfumeClip('sauvage');
  }
}

export function filmRenderer(alpha: boolean) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.setClearColor(INK, 0);
  return r;
}
