import * as THREE from 'three';

/** Patineta a escala: 1 unidad = 10 cm. El largo es el eje X y las ruedas apoyan en y = 0. */
export const WHEEL_R = 0.265;
const L = 4.05;
const W = 1.03;
const TRUCK_X = 1.95;
const BOTTOM = WHEEL_R + 0.5;
const THICK = 0.115;

export const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, color = true) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const halfWidth = (x: number) => {
  const k = Math.abs(x) - (L - W);
  return k <= 0 ? W : Math.sqrt(Math.max(0, W * W - k * k));
};
/** Puntas levantadas y cóncavo, como una tabla prensada. */
const lift = (x: number, v: number) => {
  const k = Math.max(0, Math.abs(x) - 2.35);
  return (0.46 * k * k) / (k + 0.45) + 0.075 * v * v * (1 - Math.min(1, k / 1.2));
};

function surface(y: number, up: boolean) {
  const [nx, nv] = [140, 14];
  const [p, uv, idx]: number[][] = [[], [], []];
  for (let i = 0; i <= nx; i++) {
    const x = L * Math.sin(((i / nx) * 2 - 1) * (Math.PI / 2));
    for (let j = 0; j <= nv; j++) {
      const v = (j / nv) * 2 - 1;
      const z = v * halfWidth(x);
      p.push(x, y + lift(x, v), z);
      uv.push((x + L) / (2 * L), (z + W) / (2 * W));
      if (i < nx && j < nv) {
        const a = i * (nv + 1) + j;
        const b = a + nv + 1;
        if (up) idx.push(a, a + 1, b, a + 1, b + 1, b);
        else idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  return geometry(p, uv, idx);
}

function edge() {
  const n = 140;
  const [p, uv, idx]: number[][] = [[], [], []];
  for (const side of [1, -1]) {
    const base = p.length / 3;
    for (let i = 0; i <= n; i++) {
      const x = L * Math.sin(((i / n) * 2 - 1) * (Math.PI / 2));
      for (let j = 0; j <= 4; j++) {
        // El canto es redondeado: la chapa del medio sobresale un pelo.
        const out = 1 + 0.018 * Math.sin((j / 4) * Math.PI);
        p.push(x * (1 + 0.004 * Math.sin((j / 4) * Math.PI)), BOTTOM + (THICK * j) / 4 + lift(x, 1), side * halfWidth(x) * out);
        uv.push(i / 9, j / 4);
        if (i < n && j < 4) {
          const a = base + i * 5 + j;
          if (side > 0) idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6);
          else idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
        }
      }
    }
  }
  return geometry(p, uv, idx);
}

function geometry(p: number[], uv: number[], idx: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function deckArt(dragon: HTMLImageElement) {
  return canvasTexture(2048, 520, (c) => {
    c.fillStyle = '#02207a';
    c.fillRect(0, 0, 2048, 520);
    c.save();
    c.transform(1, 0, -0.22, 1, 60, 0);
    c.fillStyle = '#f39a0b';
    c.fillRect(-200, 0, 560, 520);
    c.fillRect(1760, 0, 600, 520);
    c.fillStyle = '#f6dbaf';
    c.fillRect(372, 0, 22, 520);
    c.fillRect(1726, 0, 22, 520);
    c.restore();
    // Todo entre los dos ejes, que si no tapan el dibujo.
    c.font = 'italic 900 232px "Sofia Sans Extra Condensed", Impact, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = '#f39a0b';
    c.fillText('COTIZANDO', 1000, 178, 385);
    c.fillStyle = '#f6dbaf';
    c.fillText('PILCHAS', 985, 372, 385);
    const h = 440;
    const w = (h * dragon.width) / dragon.height;
    c.drawImage(dragon, 980 - w, 42, w, h);
    // Uso: raspones a lo ancho, donde la tabla desliza, que dejan ver la madera.
    for (let i = 0; i < 420; i++) {
      const slide = i % 3;
      const x = slide ? 860 + rnd(i) * 330 : rnd(i) * 2048;
      const len = 20 + rnd(i + 0.4) * (slide ? 190 : 60);
      const y = rnd(i + 0.7) * 520;
      c.strokeStyle = slide ? `rgba(216,178,122,${0.1 + rnd(i + 0.2) * 0.4})` : `rgba(255,255,255,${rnd(i + 0.2) * 0.18})`;
      c.lineWidth = 0.6 + rnd(i + 0.9) * 2.2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (rnd(i + 0.5) - 0.5) * 34, y + len);
      c.stroke();
    }
  });
}

const plies = () => canvasTexture(1024, 64, (c) => {
  ['#c99a5b', '#e0bb82', '#02207a', '#d8ae70', '#b9854a', '#e3c08a', '#cfa264'].forEach((k, i) => {
    c.fillStyle = k;
    c.fillRect(0, (i * 64) / 7, 1024, 10);
  });
  for (let i = 0; i < 900; i++) {
    c.fillStyle = `rgba(60,30,8,${rnd(i) * 0.22})`;
    c.fillRect(rnd(i + 0.3) * 1024, rnd(i + 0.6) * 64, 20 + rnd(i + 0.8) * 120, 1);
  }
});

const grip = (color: boolean) => canvasTexture(1024, 256, (c) => {
  const d = c.createImageData(1024, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const n = Math.random();
    const v = color ? 14 + n * 20 + (n > 0.985 ? 90 : 0) : 130 + n * 125;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  c.putImageData(d, 0, 0);
}, color);

function wheelPrint(spun: boolean) {
  return canvasTexture(512, 512, (c) => {
    const once = () => {
      c.fillStyle = '#02207a';
      c.font = '900 74px "Sofia Sans Extra Condensed", Impact, sans-serif';
      c.textAlign = 'center';
      [...'COTIZANDO PILCHAS • 53 MM • '].forEach((ch, i, all) => {
        c.save();
        c.rotate((i / all.length) * Math.PI * 2);
        c.fillText(ch, 0, -176);
        c.restore();
      });
      c.fillStyle = '#d4480a';
      c.beginPath();
      c.arc(150, 0, 9, 0, 7);
      c.fill();
    };
    c.translate(256, 256);
    if (!spun) return once();
    c.globalAlpha = 0.012;
    for (let i = 0; i < 240; i++) {
      c.rotate((Math.PI * 2) / 240);
      once();
    }
  });
}

export interface Skateboard {
  group: THREE.Group;
  /** Giro de las ruedas en radianes y cuánto se borronea la impresión, de 0 a 1. */
  roll: (angle: number, blur: number) => void;
}

export function skateboard(dragon: HTMLImageElement): Skateboard {
  const group = new THREE.Group();
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const gripBump = grip(false);
  const gripMap = grip(true);
  for (const t of [gripBump, gripMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 5);
  }
  add(group, surface(BOTTOM + THICK, true), new THREE.MeshStandardMaterial({ map: gripMap, bumpMap: gripBump, bumpScale: 2.2, roughness: 0.92 }));
  add(group, surface(BOTTOM, false), new THREE.MeshPhysicalMaterial({ map: deckArt(dragon), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22 }));
  const ply = plies();
  ply.wrapS = THREE.RepeatWrapping;
  add(group, edge(), new THREE.MeshStandardMaterial({ map: ply, roughness: 0.6 }));

  const steel = new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 1, roughness: 0.24 });
  const cast = new THREE.MeshStandardMaterial({ color: '#aeb4bd', metalness: 1, roughness: 0.42 });
  const dark = new THREE.MeshStandardMaterial({ color: '#15171c', metalness: 0.9, roughness: 0.45 });
  const rubber = new THREE.MeshPhysicalMaterial({ color: '#e8830a', roughness: 0.38, clearcoat: 0.4 });
  const shield = new THREE.MeshStandardMaterial({ color: '#c33a06', roughness: 0.45 });

  // Uretano: flanco crema y banda de rodadura gastada por el piso.
  const tread = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#f2e6cb';
    c.fillRect(0, 0, 256, 256);
    const g = c.createLinearGradient(0, 88, 0, 168);
    [[0, 'rgba(92,80,66,0)'], [0.25, 'rgba(92,80,66,.62)'], [0.75, 'rgba(92,80,66,.62)'], [1, 'rgba(92,80,66,0)']].forEach(([o, k]) => g.addColorStop(o as number, k as string));
    c.fillStyle = g;
    c.fillRect(0, 88, 256, 80);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(50,42,36,${rnd(i) * 0.3})`;
      c.fillRect(rnd(i + 0.2) * 256, 92 + rnd(i + 0.5) * 72, 8 + rnd(i + 0.9) * 40, 1.4);
    }
  });
  const urethane = new THREE.MeshPhysicalMaterial({ map: tread, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color('#ffd9a0') });
  const R = WHEEL_R;
  const profile = [[0.115, -0.13], [0.118, -0.155], [0.135, -0.165], [0.2, -0.165], [0.222, -0.158], [0.243, -0.138], [0.257, -0.11], [R, -0.08], [R, 0.08], [0.257, 0.11], [0.243, 0.138], [0.222, 0.158], [0.2, 0.165], [0.135, 0.165], [0.118, 0.155], [0.115, 0.13]];
  const smooth = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(70);
  const wheelG = new THREE.LatheGeometry(smooth, 72).rotateX(Math.PI / 2);
  const crisp = new THREE.MeshStandardMaterial({ map: wheelPrint(false), transparent: true, roughness: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const spun = new THREE.MeshStandardMaterial({ map: wheelPrint(true), transparent: true, roughness: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.CircleGeometry(0.205, 64);
  const ring = (a: number, b: number, d: number) => new THREE.LatheGeometry([[a, -d], [b, -d], [b, d], [a, d], [a, -d]].map(([x, y]) => new THREE.Vector2(x, y)), 48).rotateX(Math.PI / 2);
  const wheels: THREE.Group[] = [];

  for (const end of [1, -1]) {
    const truck = new THREE.Group();
    truck.position.set(end * TRUCK_X, 0, 0);
    truck.scale.x = end;
    group.add(truck);
    const plate = new THREE.Shape().moveTo(-0.42, -0.26).lineTo(0.42, -0.26).quadraticCurveTo(0.47, -0.26, 0.47, -0.2).lineTo(0.47, 0.2).quadraticCurveTo(0.47, 0.26, 0.42, 0.26).lineTo(-0.42, 0.26).quadraticCurveTo(-0.47, 0.26, -0.47, 0.2).lineTo(-0.47, -0.2).quadraticCurveTo(-0.47, -0.26, -0.42, -0.26);
    const plateG = new THREE.ExtrudeGeometry(plate, { depth: 0.035, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 }).rotateX(-Math.PI / 2);
    add(truck, plateG, cast, 0, BOTTOM - 0.075, 0);
    // Pivote adelante y perno central inclinado con las dos gomas.
    add(truck, new THREE.CylinderGeometry(0.1, 0.17, 0.2, 24), cast, -0.27, BOTTOM - 0.15, 0).rotation.z = 0.5;
    const king = new THREE.Group();
    king.position.set(0.14, R + 0.2, 0);
    king.rotation.z = -0.42;
    truck.add(king);
    add(king, new THREE.CylinderGeometry(0.035, 0.035, 0.52, 16), steel, 0, -0.02);
    add(king, new THREE.CylinderGeometry(0.115, 0.13, 0.12, 32), rubber, 0, 0.13);
    add(king, new THREE.CylinderGeometry(0.1, 0.12, 0.11, 32), rubber, 0, -0.12);
    add(king, new THREE.CylinderGeometry(0.15, 0.15, 0.12, 32), cast, 0, 0.0);
    add(king, new THREE.CylinderGeometry(0.135, 0.135, 0.018, 32), steel, 0, -0.185);
    add(king, new THREE.CylinderGeometry(0.075, 0.075, 0.07, 6), steel, 0, -0.23);
    // Barra: ancha en el centro y fina hacia las ruedas.
    const hanger = new THREE.LatheGeometry([[0, -0.66], [0.072, -0.66], [0.078, -0.6], [0.082, -0.42], [0.12, -0.2], [0.135, 0], [0.12, 0.2], [0.082, 0.42], [0.078, 0.6], [0.072, 0.66], [0, 0.66]].map(([x, y]) => new THREE.Vector2(x, y)), 36).rotateX(Math.PI / 2);
    add(truck, hanger, cast, 0, R, 0);
    const web = new THREE.Shape().moveTo(-0.4, 0).quadraticCurveTo(-0.16, 0.05, -0.13, 0.2).lineTo(0.13, 0.2).quadraticCurveTo(0.16, 0.05, 0.4, 0).lineTo(-0.4, 0);
    add(truck, new THREE.ExtrudeGeometry(web, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }).rotateY(Math.PI / 2), cast, -0.05, R + 0.03, 0);
    add(truck, new THREE.CylinderGeometry(0.04, 0.04, 2.14, 20).rotateX(Math.PI / 2), steel, 0, R, 0);
    for (const x of [-0.33, 0.33]) for (const z of [-0.17, 0.17]) {
      add(truck, new THREE.CylinderGeometry(0.045, 0.045, 0.02, 20), dark, x, BOTTOM + THICK + 0.004 + lift(0, z / W), z);
      add(truck, new THREE.CylinderGeometry(0.045, 0.045, 0.05, 6), steel, x, BOTTOM - 0.11, z);
    }
    for (const s of [1, -1]) {
      const wheel = new THREE.Group();
      wheel.position.set(0, R, s * 0.86);
      truck.add(wheel);
      add(wheel, wheelG, urethane);
      for (const f of [1, -1]) {
        for (const m of [crisp, spun]) {
          const p = add(wheel, face, m, 0, 0, f * 0.1665);
          p.castShadow = false;
          if (f < 0) p.rotation.y = Math.PI;
        }
        add(wheel, ring(0.092, 0.116, 0.035), steel, 0, 0, f * 0.118);
        add(wheel, ring(0.058, 0.092, 0.03), shield, 0, 0, f * 0.116);
        add(wheel, ring(0.036, 0.058, 0.036), steel, 0, 0, f * 0.118);
      }
      add(truck, new THREE.CylinderGeometry(0.07, 0.07, 0.06, 6).rotateX(Math.PI / 2), steel, 0, R, s * 1.04);
      add(truck, ring(0.036, 0.06, 0.006), steel, 0, R, s * 1.003);
      wheels.push(wheel);
    }
  }
  return {
    group,
    roll: (angle, blur) => {
      wheels.forEach((w, i) => (w.rotation.z = (i < 2 ? -1 : 1) * angle + i));
      crisp.opacity = 1 - blur;
      spun.opacity = blur;
    },
  };
}
