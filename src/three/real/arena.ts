import * as THREE from 'three';
import { canvasTexture, rnd } from './skateboard';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Tribuna redonda, techo de noche y focos: sirve para cualquier estadio. Medidas en decímetros. */
export function bowl(map: THREE.Texture, y = 105) {
  map.wrapS = THREE.RepeatWrapping;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(330, 330, 260, 64, 1, true), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide }));
  wall.position.y = y;
  return wall;
}

/** Luz principal con sombra, apuntada a donde pasa la acción. */
export function keyLight(color: string, power: number, [x, y, z]: number[], reach: number) {
  const k = new THREE.DirectionalLight(color, power);
  k.position.set(x, y, z);
  k.castShadow = true;
  k.shadow.mapSize.set(2048, 2048);
  k.shadow.bias = -0.0005;
  k.shadow.normalBias = 0.02;
  k.shadow.radius = 4;
  Object.assign(k.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 160 });
  return k;
}

/** Tierra o hielo que salta con el golpe. */
export class Burst {
  readonly mesh: THREE.InstancedMesh;
  constructor(color: string, size: number, private count: number, private from: THREE.Vector3, private push: THREE.Vector3) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(size, 0), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), count);
    this.mesh.frustumCulled = false;
  }
  update(t: number) {
    this.mesh.visible = t > 0 && t < 1.6;
    const [m, q] = [new THREE.Matrix4(), new THREE.Quaternion()];
    for (let i = 0; i < this.count; i++) {
      const p = V(rnd(i) - 0.5, rnd(i + 0.3), rnd(i + 0.6) - 0.5).multiplyScalar(5 + rnd(i + 0.9) * 9).add(this.push.clone().multiplyScalar(0.4 + rnd(i + 0.2)));
      p.multiplyScalar(t).add(this.from);
      p.y -= 9 * t * t;
      m.compose(p, q.setFromEuler(new THREE.Euler(t * 9 * rnd(i), t * 7, i)), V(1, 1, 1).multiplyScalar(p.y < 0 ? 0 : 0.35 + rnd(i + 0.4)));
      this.mesh.setMatrixAt(i, m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Corre la toma para dejarle lugar al título: a la derecha en compu, arriba en celular. */
export function makeRoom(c: THREE.PerspectiveCamera, w: number, h: number, k: number) {
  if (k <= 0) c.clearViewOffset();
  else c.setViewOffset(w, h, w > h ? -w * 0.17 * k : 0, w > h ? h * 0.02 * k : h * 0.17 * k, w, h);
}

/** Letras de la marca pintadas sobre madera o fibra. */
export const label = (w: number, h: number, base: (c: CanvasRenderingContext2D) => void, text: string, color: string, size: number, x = w / 2) =>
  canvasTexture(w, h, (c) => {
    base(c);
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `italic 900 ${size}px "Sofia Sans Extra Condensed"`;
    c.fillText(text, x, h / 2);
  });
