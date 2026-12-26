import * as THREE from 'three';
import { disposeScene, type Cue, type Film } from '../film';
import { BOTTLE_LOOK, studioBottle, studioEnv, type Bottle, type PerfumeModel } from '../bottles';
import { ease, lerp, span } from '../ease';
import { rnd } from './skateboard';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PUFFS = [1.05, 1.75];

/** El frasco se destapa y tira dos disparos hacia la lente, hasta que la nube tapa todo. */
export class RealSpray implements Film {
  duration = 3.1;
  short = 0.75;
  reveal = 2.6;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(26, 1.6, 0.5, 400);
  private bottle: Bottle;
  private capY: number;
  private env: THREE.WebGLRenderTarget;
  private mist: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private floor: THREE.Mesh;

  constructor(renderer: THREE.WebGLRenderer, private kind: PerfumeModel) {
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    const look = BOTTLE_LOOK[kind];
    this.scene.background = new THREE.Color(look.bg);
    this.env = studioEnv(renderer, kind);
    this.scene.environment = this.env.texture;
    this.bottle = studioBottle(kind);
    this.capY = this.bottle.cap.position.y;
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 1.15, 40), new THREE.MeshPhysicalMaterial({ color: '#cfd3da', metalness: 1, roughness: 0.18 }));
    pump.position.y = this.bottle.nozzle.y - 0.35;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 3, 32), pump.material);
    stem.position.y = this.bottle.nozzle.y - 1.9;
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#101114' }));
    hole.position.set(0, this.bottle.nozzle.y - 0.1, 0.64);
    const key = new THREE.DirectionalLight('#ffffff', 0.5);
    key.position.set(-6, 14, 12);
    const back = new THREE.DirectionalLight(look.rim, 0.6);
    back.position.set(8, 10, -14);

    const s = document.createElement('canvas');
    s.width = s.height = 256;
    const c = s.getContext('2d')!;
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, `${look.shadow}ee`);
    g.addColorStop(1, `${look.shadow}00`);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    const smap = new THREE.CanvasTexture(s);
    smap.colorSpace = THREE.SRGBColorSpace;
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(17, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: smap, transparent: true, depthWrite: false }));

    const n = 1700;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('info', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    this.mist = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uS: { value: 800 } },
      vertexShader: 'attribute vec2 info; varying float vA; uniform float uS; void main(){ vA=info.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(420.,info.x*uS/max(.4,-p.z)); }',
      fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.),vA*pow(max(0.,1.-r),1.6)); }',
    }));
    this.mist.frustumCulled = false;
    this.mist.renderOrder = 5;
    this.scene.add(this.camera, this.bottle.group, pump, stem, hole, key, back, this.floor, this.mist);
  }

  update(t: number, width: number, height: number): Cue {
    const cam = this.camera;
    cam.aspect = width / height;
    const tall = cam.aspect < 1;
    const top = this.bottle.nozzle.y - 0.1;
    const k = ease(span(t, 0, 1));
    // Empieza con el frasco entero y se acerca al atomizador.
    const far = tall ? 58 : 40;
    cam.position.set(lerp(-9, 8.5, k), lerp(this.bottle.height * 0.6, top + 2.6, k), lerp(far, tall ? 30 : 22, k));
    cam.lookAt(0, lerp(this.bottle.height / 2, top - (tall ? 1.2 : 0.4), k), 0);
    cam.fov = 26;
    cam.updateProjectionMatrix();
    const off = ease(span(t, 0.15, 0.85));
    this.bottle.cap.position.set(-off * 3.5, this.capY + off * 15, 0);
    this.bottle.cap.rotation.z = off * 0.5;
    this.bottle.group.rotation.y = lerp(-0.7, 0.12, k);

    const p = this.mist.geometry.attributes.position as THREE.BufferAttribute;
    const info = this.mist.geometry.attributes.info as THREE.BufferAttribute;
    this.mist.material.uniforms.uS.value = height / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
    for (let i = 0; i < p.count; i++) {
      const age = t - PUFFS[i % 2] - rnd(i) * 0.24;
      if (age < 0) {
        info.setXY(i, 0, 0);
        continue;
      }
      const go = (9 + rnd(i + 0.2) * 9) * (1 - Math.exp(-age * 2.4));
      const [a, wide] = [rnd(i + 0.4) * 6.283, Math.sqrt(rnd(i + 0.6)) * 0.3];
      const fine = i % 5 < 3;
      p.setXYZ(i, Math.cos(a) * wide * go + go * 0.22, top + Math.sin(a) * wide * go + go * 0.05 - age * age * 0.5, 0.7 + go);
      info.setXY(i, fine ? 0.05 + age * 0.03 : 0.7 + age * 3.4, (fine ? 0.9 : 0.1) * Math.exp(-age * 1.1) * Math.min(1, age * 14));
    }
    p.needsUpdate = info.needsUpdate = true;
    return { mist: ease(span(t, 1.85, 2.55)) };
  }

  dispose() {
    this.env.dispose();
    this.bottle.dispose();
    disposeScene(this.scene);
  }
}
