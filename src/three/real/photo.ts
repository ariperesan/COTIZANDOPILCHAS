import * as THREE from 'three';
import type { Cue, Film } from '../film';
import { clamp01, ease, lerp } from '../ease';

/** Las fotos viven en public/assets/personajes: `nombre.webp` y `nombre-profundidad.webp` (blanco = la persona). */
const SHOTS = {
  // focus: centro de la persona, en fracción de la foto. drift: hacia dónde se corre respecto del fondo.
  jugador: { focus: [0.645, 0.5], drift: [0.016, -0.03], zoom: [1.02, 1.16], nozzle: null },
  skater: { focus: [0.65, 0.5], drift: [-0.022, -0.028], zoom: [1.02, 1.14], nozzle: null },
  'jugador-perfume': { focus: [0.59, 0.44], drift: [-0.014, 0], zoom: [1.02, 1.2], nozzle: [0.51, 0.365] },
  'skater-perfume': { focus: [0.565, 0.42], drift: [-0.014, 0], zoom: [1.02, 1.2], nozzle: [0.495, 0.33] },
} as const;
export type ShotName = keyof typeof SHOTS;

/** Una foto con profundidad: la persona se despega del fondo mientras avanza la cámara. */
export class PhotoShot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera();
  private mat: THREE.ShaderMaterial;

  private constructor(private name: ShotName, map: THREE.Texture, depth: THREE.Texture) {
    const shot = SHOTS[name];
    this.mat = new THREE.ShaderMaterial({
      depthTest: false,
      uniforms: {
        uMap: { value: map }, uDepth: { value: depth }, uSpan: { value: new THREE.Vector2(1, 1) }, uCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uShift: { value: new THREE.Vector2() }, uT: { value: 0 }, uSpray: { value: 0 },
        uNozzle: { value: new THREE.Vector2(shot.nozzle?.[0] ?? 0, 1 - (shot.nozzle?.[1] ?? 0)) },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D uMap,uDepth; uniform vec2 uSpan,uCenter,uShift,uNozzle; uniform float uT,uSpray;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ return noise(p)*.5+noise(p*2.1+7.)*.28+noise(p*4.3+3.)*.15+noise(p*9.)*.07; }
        void main(){
          vec2 uv=uCenter+(vUv-.5)*uSpan;
          float d=texture2D(uDepth,uv).r;
          d=max(d,texture2D(uDepth,uv-uShift).r);
          vec3 c=texture2D(uMap,uv-uShift*(d-.35)).rgb;
          if(uSpray>0.){
            vec2 q=(uv-uNozzle)*vec2(1.78,1.); float along=max(0.,q.x);
            float cone=1.-smoothstep(.25,1.,abs(q.y+along*.3)/(.014+along*.3));
            float reach=1.-smoothstep(uSpray*.16,uSpray*.36+.02,along);
            float cloud=fbm(vec2(q.x*9.-uT*3.4,q.y*11.+uT*.5));
            float a=cone*reach*smoothstep(0.,.02,q.x)*smoothstep(.2,.75,cloud)*(1.-along*.8);
            c=mix(c,vec3(1.,.985,.96),clamp(a*.62,0.,.6));
          }
          float v=length((vUv-.5)*vec2(1.,.85)); c*=1.-smoothstep(.42,.8,v)*.42;
          c+=(hash(gl_FragCoord.xy+fract(uT)*91.)-.5)*.045; // grano de película
          gl_FragColor=vec4(c,1.);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  static async create(name: ShotName) {
    const loader = new THREE.TextureLoader();
    const [map, depth] = await Promise.all([`${name}.webp`, `${name}-profundidad.webp`].map((f) => loader.loadAsync(`/assets/personajes/${f}`)));
    return new PhotoShot(name, map, depth);
  }

  /** `k` va de 0 a 1 en lo que dura la toma. */
  update(k: number, t: number, aspect: number) {
    const { focus, drift, zoom, nozzle } = SHOTS[this.name];
    const u = this.mat.uniforms;
    const z = lerp(zoom[0], zoom[1], ease(k));
    const photo = 1600 / 898;
    const w = Math.min(1, aspect / photo) / z;
    const h = Math.min(1, photo / aspect) / z;
    const hand = [Math.sin(t * 2.7) * 0.002, Math.sin(t * 3.4) * 0.0025];
    // Nunca se ve el borde de la foto.
    const keep = (x: number, size: number) => Math.min(1 - size / 2, Math.max(size / 2, x));
    u.uSpan.value.set(w, h);
    // En pantallas anchas la persona queda corrida a la derecha, como en la foto.
    u.uCenter.value.set(keep(lerp(0.5, focus[0], clamp01((photo - aspect) / 1.1)) + hand[0], w), keep(1 - focus[1] + hand[1], h));
    u.uShift.value.set(drift[0] * (k - 0.5) * 2, -drift[1] * (k - 0.5) * 2);
    u.uT.value = t;
    u.uSpray.value = nozzle ? ease(clamp01((k - 0.12) / 0.6)) : 0;
  }

  dispose() {
    this.mat.uniforms.uMap.value.dispose();
    this.mat.uniforms.uDepth.value.dispose();
    this.mat.dispose();
    this.scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}

interface Plan {
  duration: number;
  short: number;
  reveal: number;
  /** Tramo en que se ve la foto; el resto es la escena 3D. */
  photo: [number, number];
  /** Segundo de la escena 3D que corresponde a cada segundo de la película. */
  base?: (t: number) => number;
  /** Nube blanca al pasar de la foto a la escena. */
  puff?: boolean;
}

/** Intercala la toma de la persona dentro de una escena 3D. */
export class WithPerson implements Film {
  duration: number;
  short: number;
  reveal: number;
  private onPhoto = false;
  constructor(private base: Film, private shot: PhotoShot, private plan: Plan) {
    ({ duration: this.duration, short: this.short, reveal: this.reveal } = plan);
  }
  get scene() {
    return this.onPhoto ? this.shot.scene : this.base.scene;
  }
  get camera() {
    return this.onPhoto ? this.shot.camera : this.base.camera;
  }
  update(t: number, width: number, height: number): Cue {
    const [a, b] = this.plan.photo;
    this.onPhoto = t >= a && t < b;
    const puff = this.plan.puff ? 0.9 * Math.exp(-(((t - b) / 0.16) ** 2)) : 0;
    if (this.onPhoto) {
      this.shot.update((t - a) / (b - a), t, width / height);
      return { mist: puff };
    }
    const cue = this.base.update(this.plan.base?.(t) ?? t, width, height);
    return { ...cue, mist: Math.max(cue.mist ?? 0, puff) };
  }
  dispose() {
    this.base.dispose();
    this.shot.dispose();
  }
}
