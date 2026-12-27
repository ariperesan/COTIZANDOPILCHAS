import * as THREE from 'three';
import { disposeScene, type Cue, type Film } from '../film';
import { ease, lerp, span } from '../ease';
import { Burst, V, bowl, keyLight, label, makeRoom } from './arena';
import { arenaLight, stands } from './court';
import { canvasTexture, rnd } from './skateboard';

/** Medidas en decímetros: pelota de 7,4 cm y bate de 86 cm. */
const R = 0.37;
const T = { hit: 1.7, away: 1.95, rest: 2.75, end: 4.8 };

/** Costura de una pelota de béisbol. */
const seam = (u: number, r: number) => {
  const a = 0.44;
  const s = u * Math.PI * 4;
  const th = Math.PI / 2 - (Math.PI / 2 - a) * Math.cos(s);
  const ph = s / 2 + a * Math.sin(2 * s);
  return V(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)).multiplyScalar(r);
};

function baseball() {
  const g = new THREE.Group();
  const grain = canvasTexture(1024, 512, (c) => {
    c.fillStyle = '#888';
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = `rgba(${rnd(i) > 0.5 ? '255,255,255' : '0,0,0'},.13)`;
      c.fillRect(rnd(i + 0.1) * 1024, rnd(i + 0.2) * 512, 2 + rnd(i) * 3, 2);
    }
  }, false);
  const skin = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), new THREE.MeshPhysicalMaterial({ color: '#efe7d6', roughness: 0.52, bumpMap: grain, bumpScale: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.5 }));
  const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => seam(i / 160, R * 0.998)), true), 400, 0.006, 6, true), new THREE.MeshStandardMaterial({ color: '#a89a80', roughness: 0.9 }));
  const n = 108;
  const thread = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0075, 0.042, 3, 8), new THREE.MeshStandardMaterial({ color: '#c01418', roughness: 0.55 }), n * 2);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const p = seam(i / n, R * 1.006);
    const along = seam(i / n + 0.001, R).sub(seam(i / n - 0.001, R)).normalize();
    const out = p.clone().normalize();
    const side = along.clone().cross(out);
    [1, -1].forEach((s, j) => {
      const dir = side.clone().multiplyScalar(s).addScaledVector(along, 0.6).normalize();
      m.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir)).setPosition(p.clone().addScaledVector(dir, 0.026));
      thread.setMatrixAt(i * 2 + j, m);
    });
  }
  for (const o of [skin, line, thread]) {
    o.castShadow = true;
    g.add(o);
  }
  return g;
}

/** Bate de fresno: la empuñadura queda en el origen y la punta hacia +y. */
function bat() {
  const pts = [[0, -0.1], [0.24, -0.08], [0.25, 0.06], [0.15, 0.2], [0.12, 0.5], [0.125, 2.4], [0.17, 3.8], [0.26, 5.2], [0.32, 6.4], [0.335, 7.8], [0.3, 8.35], [0.16, 8.55], [0, 8.58]].map(([x, y]) => new THREE.Vector2(x, y));
  const curve = new THREE.SplineCurve(pts).getPoints(140).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  const map = label(4096, 512, (c) => {
    c.fillStyle = '#c58f52';
    c.fillRect(0, 0, 4096, 512);
    for (let i = 0; i < 240; i++) {
      c.strokeStyle = `rgba(${rnd(i) > 0.35 ? '96,52,18' : '240,200,140'},${0.08 + rnd(i + 0.4) * 0.22})`;
      c.lineWidth = 1 + rnd(i + 0.7) * 4;
      const y = rnd(i + 0.2) * 512;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(1300, y + (rnd(i + 0.1) - 0.5) * 50, 2700, y + (rnd(i + 0.5) - 0.5) * 50, 4096, y);
      c.stroke();
    }
    c.fillStyle = '#0b1230';
    c.fillRect(0, 0, 1150, 512);
  }, 'COTIZANDO PILCHAS', '#2a1206', 210, 2350);
  // La textura está acostada: el largo del bate va en x.
  map.center.set(0.5, 0.5);
  map.rotation = Math.PI / 2;
  const wood = new THREE.Mesh(new THREE.LatheGeometry(curve, 64), new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.18 }));
  wood.castShadow = true;
  const g = new THREE.Group();
  g.add(wood);
  return g;
}

function ground() {
  const g = new THREE.Group();
  const lay = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number, x = 0, z = 0) => {
    const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const speckle = (base: string, marks: string[], count: number, tall: number) => {
    const t = canvasTexture(1024, 1024, (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < count; i++) {
        c.fillStyle = marks[i % marks.length];
        c.globalAlpha = 0.15 + rnd(i + 0.4) * 0.5;
        c.fillRect(rnd(i) * 1024, rnd(i + 0.2) * 1024, 1.5 + rnd(i + 0.6) * 2, 1.5 + rnd(i + 0.8) * tall);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const grass = speckle('#1d5a24', ['#2f7d31', '#143f19', '#4b9a3f', '#0f3314'], 26000, 12);
  grass.repeat.set(60, 60);
  lay(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: grass, bumpMap: grass, bumpScale: 3, roughness: 0.95 }), 0);
  const dirt = speckle('#8a4f2c', ['#a8673c', '#6c3a1e', '#c08655', '#55290f'], 24000, 3);
  dirt.repeat.set(9, 9);
  lay(new THREE.CircleGeometry(40, 96), new THREE.MeshStandardMaterial({ map: dirt, bumpMap: dirt, bumpScale: 4, roughness: 1 }), 0.02);
  const chalk = new THREE.MeshStandardMaterial({ color: '#f2eee4', roughness: 0.95 });
  for (const s of [1, -1]) {
    const l = lay(new THREE.PlaneGeometry(0.9, 260), chalk, 0.035, s * 95, -95);
    l.rotation.y = -s * Math.PI / 4;
    for (const x of [6, 18]) lay(new THREE.PlaneGeometry(0.7, 18), chalk, 0.035, s * x, 0);
    for (const z of [9, -9]) lay(new THREE.PlaneGeometry(12.7, 0.7), chalk, 0.035, s * 12, z);
  }
  // El plato: cuadrado con punta hacia el receptor.
  const s = new THREE.Shape([[-2.15, 2.15], [2.15, 2.15], [2.15, 0], [0, -2.15], [-2.15, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#f4f2ec', roughness: 0.5, clearcoat: 0.2 }));
  plate.receiveShadow = true;
  g.add(plate);
  return g;
}

/** La pelota viene girando, el bate la saca del estadio y todo queda apoyado en el plato. */
export class RealDiamond implements Film {
  duration = T.end;
  short = 1.35;
  reveal = Infinity;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(36, 1.6, 0.05, 900);
  private ball = baseball();
  private bat = bat();
  private dust = new Burst('#9a5c34', 0.05, 90, V(0, 7.4, -1), V(0, 4, -14));
  private env: THREE.WebGLRenderTarget;

  constructor(renderer: THREE.WebGLRenderer) {
    renderer.toneMappingExposure = 1.05;
    const map = stands();
    this.env = arenaLight(renderer, map, '#5a3a20');
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = 0.6;
    this.scene.background = new THREE.Color('#01030c');
    this.scene.fog = new THREE.Fog('#0a1430', 120, 420);
    const wall = bowl(map, 120);
    (wall.material as THREE.MeshBasicMaterial).fog = false;
    const key = keyLight('#fff0d6', 3.2, [-26, 46, 22], 14);
    const rim = new THREE.DirectionalLight('#7f9dff', 2.6);
    rim.position.set(24, 16, -40);
    this.scene.add(wall, ground(), this.ball, this.bat, this.dust.mesh, key, rim, this.camera);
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
    const hand = V(Math.sin(t * 2.3) * 0.02, Math.sin(t * 2.9) * 0.02, 0);
    const b = this.ball;
    const swing = span(t, T.hit - 0.2, T.hit + 0.22);
    this.bat.visible = t > T.hit - 0.2;
    this.dust.update(t - T.hit);
    if (t < T.rest) {
      // El bate gira parejo sobre la empuñadura y llega cruzado justo en el golpe.
      const a = lerp(-1.75, 1.75, swing);
      const dir = V(-Math.cos(a), 0.05, -Math.sin(a)).normalize();
      this.bat.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
      this.bat.position.set(7.2, 7.2, 0.4);
    }
    if (t < T.hit) {
      const k = t / T.hit;
      const z = lerp(-70, -0.35, k);
      b.position.set(0, 7.55 + Math.sin(k * Math.PI) * 1.2, z);
      b.rotation.set(t * 8, 0.4, 0.3);
      const near = ease(span(t, 1.15, T.hit));
      this.shot(b.position.clone().add(V(lerp(1.5, -3.4, near), lerp(0.25, 0.9, near), lerp(1.7, 4.6, near))).add(hand), b.position.clone().add(V(lerp(0.25, 0.5, near), 0, lerp(-0.6, 0, near))), 36, lerp(0.08, -0.06, near));
      makeRoom(this.camera, w, h, 0);
    } else if (t < T.rest) {
      const u = t - T.hit;
      b.position.set(-u * 2, 7.6 + u * 17, -0.35 - u * 34);
      b.rotation.set(-u * 18, 0.4, 0.3);
      const shake = Math.exp(-u * 10) * Math.sin(u * 80) * 0.16;
      const k = ease(span(t, T.hit + 0.12, T.away + 0.5));
      this.shot(V(-3.4, 8.45 + shake, 4.25).lerp(V(-3, 5.4, 9), k).add(hand), V(0.5, 7.6, -0.35).lerp(b.position, k), lerp(36, 17, k), -0.06);
      makeRoom(this.camera, w, h, 0);
    } else {
      // Todo quieto sobre el plato, con la pelota que llega rodando.
      const k = ease(span(t, T.rest, T.rest + 1.1));
      this.bat.position.set(-3.6, 0.5, 1.95);
      this.bat.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.86, -0.02, -0.5).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -0.4));
      const x = lerp(-3.2, 0.15, k);
      b.position.set(x, 0.16 + R, 0.95);
      b.rotation.set(0.5, 0.7, -(x - 0.15) / R);
      const d = ease(span(t, T.rest, T.end));
      const breathe = Math.sin((t - T.rest) * 0.5) * 0.12;
      this.shot(V(lerp(2.2, 0.9, d) + breathe, lerp(0.9, 2.1, d), lerp(5.6, 7, d)).add(hand), V(0.3, 0.72, 0.4), 34, 0);
      makeRoom(this.camera, w, h, ease(span(t, T.rest + 0.8, T.end)));
    }
    return {};
  }

  dispose() {
    this.env.dispose();
    disposeScene(this.scene);
  }
}
