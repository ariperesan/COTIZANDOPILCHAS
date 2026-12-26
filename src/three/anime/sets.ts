import * as THREE from 'three';
import { Ink, INK, rnd } from './ink';

/** Escenarios. Aro a 3,05 m reales con la misma escala que el jugador. */
export const RIM = new THREE.Vector3(0, 8.47, 0);

const shout = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string) => {
  c.font = `italic 900 ${size}px "Sofia Sans Extra Condensed", Impact, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, x, y);
};

/** Público: cabeza, torso y algunos brazos en alto. Salta en el sombreador, sin costo por persona. */
function crowd(ink: Ink, spots: THREE.Vector3[], time: { value: number }, hype: { value: number }, fine = false) {
  const g = new THREE.Group();
  const shirts = ['#02207a', '#f39a0b', '#f6dbaf', '#d4480a', '#1f47b8', '#ffffff', '#101a45'];
  const skins = ['#d9925f', '#efb98c', '#8a5433', '#c27c4c'];
  const parts: [THREE.BufferGeometry, string[]][] = [
    [new THREE.CapsuleGeometry(0.45, 0.7, fine ? 4 : 1, fine ? 14 : 6).translate(0, 0.55, 0), shirts],
    [new THREE.SphereGeometry(0.3, fine ? 14 : 6, fine ? 10 : 5).translate(0, 1.62, 0), skins],
    [new THREE.CapsuleGeometry(0.1, 1.05, 1, 4).rotateZ(0.32).translate(-0.6, 1.75, 0), skins],
  ];
  const d = new THREE.Object3D();
  parts.forEach(([geo, colors], k) => {
    const m = ink.toon('#ffffff', { dots: 0.3 });
    const base = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      base(s, r);
      s.uniforms.uT = time;
      s.uniforms.uHype = hype;
      s.vertexShader = s.vertexShader
        .replace('void main() {', 'uniform float uT;\nuniform float uHype;\nvoid main() {')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float seed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 43758.5);
          transformed.y += abs(sin(uT * (3.0 + seed * 3.0) + seed * 9.0)) * (0.08 + 0.45 * uHype * seed);`);
    };
    m.customProgramCacheKey = () => 'publico';
    const list = k === 2 ? spots.filter((_, i) => rnd(i * 3) > 0.62) : spots;
    const im = new THREE.InstancedMesh(ink.keep(geo), m, list.length);
    list.forEach((p, i) => {
      d.position.copy(p);
      d.rotation.y = Math.atan2(-p.x, -p.z);
      d.scale.setScalar(0.92 + rnd(i + 50) * 0.25);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
      im.setColorAt(i, new THREE.Color(colors[Math.floor(rnd(i * 7 + (k === 2 ? 1 : k)) * colors.length)]).multiplyScalar(0.62));
    });
    im.frustumCulled = false;
    ink.keep(im);
    g.add(im);
  });
  return g;
}

export function ball(ink: Ink) {
  const t = ink.canvas(1024, 512, (c) => {
    c.fillStyle = '#e4731c';
    c.fillRect(0, 0, 1024, 512);
    c.strokeStyle = INK;
    c.lineWidth = 13;
    for (const x of [0, 256, 512, 768, 1024]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 512); c.stroke(); }
    c.beginPath(); c.moveTo(0, 256); c.lineTo(1024, 256); c.stroke();
    for (const x of [128, 640]) { c.beginPath(); c.ellipse(x, 256, 72, 170, 0, 0, Math.PI * 2); c.stroke(); }
  });
  return ink.mesh(new THREE.SphereGeometry(0.335, 28, 20), ink.toon('#ffffff', { map: t, dots: 0.3 }), 0.018);
}

export function hoop(ink: Ink) {
  const g = new THREE.Group();
  const ring = new THREE.Group();
  ring.position.copy(RIM);
  const rim = ink.toon('#f0560f', { dots: 0 });
  ring.add(ink.mesh(new THREE.TorusGeometry(0.64, 0.035, 10, 44).rotateX(Math.PI / 2), rim, 0.012));
  const arm = ink.mesh(new THREE.BoxGeometry(0.32, 0.12, 0.5), rim, 0.012);
  arm.position.set(0, -0.03, 0.86);
  ring.add(arm);
  // Red: rombos que se angostan; se estira en la volcada.
  const pts: number[] = [];
  const at = (i: number, r: number) => {
    const a = ((i + (r % 2) / 2) / 12) * Math.PI * 2;
    const rad = 0.62 - 0.27 * Math.sqrt(r / 6);
    return [Math.cos(a) * rad, (-r / 6) * 1.15, Math.sin(a) * rad];
  };
  for (let r = 0; r < 6; r++) for (let i = 0; i < 12; i++) pts.push(...at(i, r), ...at(r % 2 ? i + 1 : i, r + 1), ...at(i, r), ...at(r % 2 ? i : i - 1, r + 1));
  const cord = ink.keep(new THREE.CylinderGeometry(0.017, 0.017, 1, 5));
  const net = new THREE.InstancedMesh(cord, ink.toon('#ffffff', { dots: 0 }), pts.length / 6);
  const o = new THREE.Object3D();
  for (let i = 0; i < pts.length / 6; i++) {
    const [a, b] = [new THREE.Vector3().fromArray(pts, i * 6), new THREE.Vector3().fromArray(pts, i * 6 + 3)];
    o.position.copy(a).lerp(b, 0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    o.scale.set(1, a.distanceTo(b), 1);
    o.updateMatrix();
    net.setMatrixAt(i, o.matrix);
  }
  ink.keep(net);
  ring.add(net);
  const board = new THREE.Group();
  board.position.set(0, RIM.y + 1.1, 1.12);
  const face = ink.canvas(1024, 600, (c) => {
    c.fillStyle = 'rgba(196,218,255,.5)';
    c.fillRect(0, 0, 1024, 600);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 26;
    c.strokeRect(13, 13, 998, 574);
    c.strokeStyle = '#f39a0b';
    c.lineWidth = 20;
    c.strokeRect(382, 250, 260, 230);
  });
  board.add(new THREE.Mesh(ink.keep(new THREE.PlaneGeometry(5.1, 3)), ink.flat('#ffffff', { map: face, transparent: true, side: THREE.DoubleSide })));
  const pad = ink.mesh(new THREE.BoxGeometry(5.3, 0.22, 0.22), ink.toon('#02207a'), 0.015);
  pad.position.y = -1.52;
  const pole = ink.mesh(new THREE.BoxGeometry(0.5, 0.5, 5), ink.toon('#02207a'), 0.02);
  pole.position.set(0, -0.6, 2.6);
  board.add(pad, pole);
  g.add(ring, board);
  return { group: g, ring, net, board };
}

function floor(ink: Ink) {
  const t = ink.canvas(2048, 2048, (c) => {
    for (let x = 0; x < 64; x++) {
      for (let y = 0; y < 9; y++) {
        const k = rnd(x * 13 + y * 7);
        c.fillStyle = `hsl(${31 + k * 5} ${58 + k * 10}% ${50 + k * 9}%)`;
        c.fillRect(x * 32, y * 256 - (x % 3) * 85, 31.2, 255);
      }
    }
    c.lineWidth = 11;
    c.strokeStyle = '#ffffff';
    // 2048 px = 44 unidades; aro en (1024, 190).
    const u = 2048 / 44;
    c.fillStyle = '#02207a';
    c.fillRect(1024 - 6.8 * u, 0, 13.6 * u, 190 + 11.8 * u);
    c.strokeRect(1024 - 6.8 * u, 0, 13.6 * u, 190 + 11.8 * u);
    c.beginPath(); c.arc(1024, 190 + 11.8 * u, 5 * u, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(1024, 190, 18.7 * u, 0, Math.PI); c.stroke();
    shout(c, 'COTIZANDO', 1024, 190 + 5 * u, 200, '#f39a0b');
    shout(c, 'PILCHAS', 1024, 190 + 8.6 * u, 200, '#f39a0b');
    c.lineWidth = 34;
    c.strokeStyle = '#02207a';
    c.strokeRect(17, 17, 2014, 2014);
  });
  const m = new THREE.Mesh(ink.keep(new THREE.PlaneGeometry(44, 44)), ink.toon('#ffffff', { map: t, dots: 0.2 }));
  m.rotation.set(-Math.PI / 2, 0, Math.PI);
  m.position.set(0, 0, -(22 - 190 * (44 / 2048)));
  m.receiveShadow = true;
  return m;
}

const sign = (ink: Ink, w: number, h: number, text: string, bg: string, fg: string, size = 0.72) => {
  const k = 1024 / w;
  const t = ink.canvas(1024, Math.round(h * k), (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, 1024, h * k);
    shout(c, text, 512, (h * k) / 2 + 4, h * k * size, fg);
  });
  return new THREE.Mesh(ink.keep(new THREE.PlaneGeometry(w, h)), ink.flat('#ffffff', { map: t }));
};

export interface SetPiece { group: THREE.Group; update: (t: number, hype: number) => void }

export function arena(ink: Ink): SetPiece & { hoop: ReturnType<typeof hoop> } {
  const group = new THREE.Group();
  const time = { value: 0 };
  const hype = { value: 0 };
  const h = hoop(ink);
  group.add(floor(ink), h.group);
  // Tribunas en los cuatro lados, con el centro de la cancha en z = -18.
  const spots: THREE.Vector3[] = [];
  const steps = ink.toon('#0a1748', { dots: 0.3 });
  const C = -18;
  for (let row = 0; row < 9; row++) {
    const y = 0.9 + row * 1.25;
    const out = 26 + row * 1.9;
    for (const [side, len] of [[0, 27], [1, 27], [2, 25], [3, 25]] as [number, number][]) {
      const box = new THREE.Mesh(ink.keep(new THREE.BoxGeometry(len * 2 + row * 3.8, 1.25, 1.95)), steps);
      const a = (side * Math.PI) / 2;
      box.position.set(Math.sin(a) * out, y - 0.62, C + Math.cos(a) * out);
      box.rotation.y = a;
      group.add(box);
      const n = Math.floor((len * 2 + row * 3.4) / 1.75);
      for (let i = 0; i < n; i++) {
        if (rnd(row * 97 + i * 3 + side * 11) < 0.1) continue;
        const u = (i - (n - 1) / 2) * 1.75;
        spots.push(new THREE.Vector3(Math.sin(a) * out + Math.cos(a) * u, y, C + Math.cos(a) * out - Math.sin(a) * u));
      }
    }
  }
  group.add(crowd(ink, spots, time, hype));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const s = sign(ink, 46, 1.5, i % 2 ? 'BÁSQUET   ROPA ORIGINAL   BÁSQUET' : 'COTIZANDO PILCHAS   OLAVARRÍA', '#02207a', '#f39a0b');
    s.position.set(Math.sin(a) * 24.4, 0.75, C + Math.cos(a) * 24.4);
    s.rotation.y = a + Math.PI;
    group.add(s);
  }
  // Techo oscuro con reflectores y haces de luz.
  const dome = new THREE.Mesh(ink.keep(new THREE.SphereGeometry(62, 24, 12)), ink.flat('#030b33', { side: THREE.BackSide }));
  dome.position.z = C;
  group.add(dome);
  const lamp = ink.flat('#fff6d8');
  const beam = ink.flat('#8fb2ff', { transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 10; i++) {
    const x = (i % 2 ? 1 : -1) * 15;
    const z = C - 20 + Math.floor(i / 2) * 10;
    const l = new THREE.Mesh(ink.keep(new THREE.BoxGeometry(3, 0.3, 1.6)), lamp);
    l.position.set(x, 23, z);
    const b = new THREE.Mesh(ink.keep(new THREE.ConeGeometry(6, 23, 20, 1, true)), beam);
    b.position.set(x * 0.72, 11.5, z);
    b.rotation.z = x > 0 ? -0.26 : 0.26;
    group.add(l, b);
  }
  // Flashes de cámara en la tribuna.
  const flashes = Array.from({ length: 26 }, (_, i) => {
    const f = new THREE.Mesh(ink.keep(new THREE.OctahedronGeometry(0.42, 0)), lamp);
    f.position.copy(spots[Math.floor(rnd(i * 5 + 2) * spots.length)]).add(new THREE.Vector3(0, 1.8, 0));
    group.add(f);
    return f;
  });
  return {
    group,
    hoop: h,
    update: (t, k) => {
      time.value = t;
      hype.value = k;
      flashes.forEach((f, i) => f.scale.setScalar(rnd(Math.floor(t * 9) * 31 + i * 17) > 0.93 - k * 0.12 ? 1 + rnd(i) : 0.001));
    },
  };
}

/** Afuera del estadio, de noche: portón iluminado con el público detrás. */
export function gate(ink: Ink): SetPiece {
  const group = new THREE.Group();
  const time = { value: 0 };
  const hype = { value: 0.5 };
  const wall = ink.toon('#02207a', { dots: 0.3 });
  const trim = ink.toon('#f39a0b', { dots: 0.2 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, line = 0.03) => {
    const b = ink.mesh(new THREE.BoxGeometry(w, h, d), m, line);
    b.position.set(x, y, z);
    group.add(b);
  };
  const ground = new THREE.Mesh(ink.keep(new THREE.PlaneGeometry(120, 90)), ink.toon('#16245f', { dots: 0.25 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 12;
  ground.receiveShadow = true;
  group.add(ground);
  for (const s of [1, -1]) {
    box(22, 17, 2, s * 15.2, 8.5, -7, wall);
    box(0.7, 11.5, 2.5, s * 4.3, 5.75, -7, trim);
    for (let i = 0; i < 4; i++) box(0.9, 17.5, 2.6, s * (8 + i * 5), 8.75, -7, ink.toon('#0b2f9c', { dots: 0.3 }));
  }
  box(9.4, 6, 2, 0, 14.4, -7, wall);
  box(54, 1.2, 3.2, 0, 17.6, -7, trim);
  const s1 = sign(ink, 17, 2.7, 'COTIZANDO PILCHAS', '#010b3a', '#ffb02e', 0.82);
  s1.position.set(0, 13.9, -5.9);
  group.add(s1);
  // Por el portón se ve la cancha encendida y la tribuna.
  const glow = new THREE.Mesh(ink.keep(new THREE.PlaneGeometry(26, 16)), ink.flat('#ffcf7a'));
  glow.position.set(0, 7, -30);
  const inner = new THREE.Mesh(ink.keep(new THREE.PlaneGeometry(9, 26)), ink.toon('#e0a052', { dots: 0 }));
  inner.rotation.x = -Math.PI / 2;
  inner.position.set(0, 0.02, -20);
  group.add(glow, inner);
  const spots: THREE.Vector3[] = [];
  for (let r = 0; r < 7; r++) for (let i = 0; i < 13; i++) spots.push(new THREE.Vector3((i - 6) * 1.35 + (r % 2) * 0.6, 0.6 + r * 1.35, -22 - r * 0.95));
  group.add(crowd(ink, spots, time, hype, true));
  const sky = new THREE.Mesh(ink.keep(new THREE.SphereGeometry(80, 24, 12)), ink.flat('#020a30', { side: THREE.BackSide }));
  group.add(sky);
  const star = ink.flat('#f6dbaf');
  const sg = ink.keep(new THREE.OctahedronGeometry(0.16, 0));
  for (let i = 0; i < 60; i++) {
    const m = new THREE.Mesh(sg, star);
    const a = (rnd(i) - 0.5) * 2.6;
    m.position.set(Math.sin(a) * 60, 20 + rnd(i + 90) * 34, -Math.cos(a) * 60);
    m.scale.setScalar(0.6 + rnd(i + 7) * 1.4);
    group.add(m);
  }
  return { group, update: (t) => (time.value = t) };
}

/** Calle de New York al atardecer: pared pintada, edificios y un cajón para patinar. */
export function street(ink: Ink): SetPiece {
  const group = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, line = 0.03) => {
    const o = ink.mesh(g, m, line);
    o.position.set(x, y, z);
    group.add(o);
    return o;
  };
  const sky = new THREE.Mesh(ink.keep(new THREE.SphereGeometry(90, 24, 16)), ink.flat('#ffffff', {
    side: THREE.BackSide,
    map: ink.canvas(16, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512);
      [[0, '#02207a'], [0.3, '#d4480a'], [0.42, '#f39a0b'], [0.52, '#ffd98a'], [1, '#ffd98a']].forEach(([o, k]) => g.addColorStop(o as number, k as string));
      c.fillStyle = g;
      c.fillRect(0, 0, 16, 512);
    }),
  }));
  group.add(sky);
  const sun = new THREE.Mesh(ink.keep(new THREE.CircleGeometry(9, 48)), ink.flat('#fff0c2'));
  sun.position.set(-12, 15, -70);
  group.add(sun);
  const asphalt = ink.toon('#ffffff', {
    dots: 0.2,
    map: ink.canvas(1024, 1024, (c) => {
      c.fillStyle = '#5a5f86';
      c.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 2600; i++) { c.fillStyle = rnd(i) > 0.5 ? '#666c95' : '#4e5378'; c.fillRect(rnd(i + 0.3) * 1024, rnd(i + 0.7) * 1024, 4, 3); }
      c.fillStyle = '#f39a0b';
      c.fillRect(0, 700, 1024, 10);
      c.fillRect(0, 722, 1024, 10);
    }),
  });
  const road = new THREE.Mesh(ink.keep(new THREE.PlaneGeometry(110, 60)), asphalt);
  road.rotation.x = -Math.PI / 2;
  road.position.z = 6;
  road.receiveShadow = true;
  group.add(road);
  add(new THREE.BoxGeometry(110, 0.4, 5), ink.toon('#a8a3b5'), 0, 0.2, -9.5);
  const brick = ink.toon('#ffffff', {
    dots: 0.3,
    map: ink.canvas(2048, 700, (c) => {
      c.fillStyle = '#7d2b16';
      c.fillRect(0, 0, 2048, 700);
      for (let y = 0; y < 22; y++) for (let x = -1; x < 34; x++) { c.fillStyle = `hsl(${13 + rnd(x + y * 40) * 6} 66% ${34 + rnd(x * 3 + y) * 8}%)`; c.fillRect(x * 62 + (y % 2) * 31 + 2, y * 32 + 2, 58, 28); }
      c.save();
      c.translate(1024, 350);
      c.transform(1, -0.05, 0, 1, 0, 0);
      c.lineJoin = 'round';
      c.font = 'italic 900 440px "Sofia Sans Extra Condensed", Impact, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      [[70, INK], [44, '#f6dbaf'], [20, '#02207a']].forEach(([w, k]) => { c.lineWidth = w as number; c.strokeStyle = k as string; c.strokeText('COTIZANDO', 0, 0); });
      c.fillStyle = '#f39a0b';
      c.fillText('COTIZANDO', 0, 0);
      c.restore();
    }),
  });
  add(new THREE.BoxGeometry(38, 13, 1), brick, 0, 6.8, -12.5);
  const tones = ['#0a1a5c', '#142a86', '#3a1a4e', '#0b1444'];
  const win = ink.flat('#ffcf5c');
  const wg = ink.keep(new THREE.PlaneGeometry(0.7, 1.1));
  for (let i = 0; i < 18; i++) {
    const w = 6 + rnd(i) * 6;
    const h = 16 + rnd(i + 30) * 30;
    const x = (i - 8.5) * 7;
    const z = -26 - rnd(i + 60) * 16;
    add(new THREE.BoxGeometry(w, h, 6), ink.toon(tones[i % 4], { dots: 0.3 }), x, h / 2, z, 0.05);
    for (let k = 0; k < 16; k++) {
      if (rnd(i * 20 + k) < 0.45) continue;
      const m = new THREE.Mesh(wg, win);
      m.position.set(x + ((k % 4) - 1.5) * (w / 4.6), h - 3 - Math.floor(k / 4) * 3, z + 3.06);
      group.add(m);
    }
    if (i % 5 === 2) {
      add(new THREE.CylinderGeometry(1.6, 1.6, 2.8, 12), ink.toon('#6a3417'), x, h + 2.6, z);
      add(new THREE.ConeGeometry(1.9, 1.4, 12), ink.toon('#0b1444'), x, h + 4.6, z);
    }
  }
  // Cajón con filo de metal, boca de incendio y conos.
  add(new THREE.BoxGeometry(9, 1.1, 2.4), ink.toon('#c9bfae'), 9.5, 0.55, -4.5);
  add(new THREE.BoxGeometry(9.1, 0.12, 0.14), ink.toon('#e9edf5', { dots: 0 }), 9.5, 1.08, -3.28, 0.015);
  const hyd = ink.toon('#d4480a');
  add(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 14), hyd, -9, 1.15, -8.4);
  add(new THREE.SphereGeometry(0.45, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hyd, -9, 1.9, -8.4);
  add(new THREE.CylinderGeometry(0.2, 0.2, 1.4, 10).rotateZ(Math.PI / 2), hyd, -9, 1.45, -8.4);
  for (const [x, z] of [[-6.4, -3.6], [-7.7, -5.2]]) {
    add(new THREE.ConeGeometry(0.45, 1.5, 18), ink.toon('#f0560f'), x, 0.8, z);
    add(new THREE.CylinderGeometry(0.27, 0.35, 0.3, 18), ink.toon('#ffffff'), x, 0.72, z, 0.01);
    add(new THREE.BoxGeometry(1.1, 0.12, 1.1), ink.toon('#f0560f'), x, 0.06, z);
  }
  return { group, update: () => undefined };
}

/** Tabla con lija, ejes y ruedas. El largo es el eje X. */
export function board(ink: Ink) {
  const g = new THREE.Group();
  const deck = new THREE.Shape();
  const [L, W] = [1.13, 0.285];
  deck.moveTo(-L + W, -W);
  deck.lineTo(L - W, -W);
  deck.absarc(L - W, 0, W, -Math.PI / 2, Math.PI / 2, false);
  deck.lineTo(-L + W, W);
  deck.absarc(-L + W, 0, W, Math.PI / 2, Math.PI * 1.5, false);
  const slab = (d: number) => {
    const e = new THREE.ExtrudeGeometry(deck, { depth: d, bevelEnabled: false, curveSegments: 14, steps: 1 });
    // Subdividir a lo largo no hace falta: solo las puntas se levantan.
    const p = e.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = Math.max(0, Math.abs(p.getX(i)) - (L - W - 0.02));
      p.setZ(i, p.getZ(i) + k * 0.62);
    }
    e.rotateX(-Math.PI / 2);
    e.computeVertexNormals();
    return e;
  };
  const wood = ink.mesh(slab(0.04), ink.toon('#f39a0b'), 0.012);
  const grip = ink.mesh(slab(0.012), ink.toon('#0b1030', { dots: 0 }), 0);
  grip.position.y = 0.042;
  g.add(wood, grip);
  const art = new THREE.Mesh(ink.keep(new THREE.PlaneGeometry(1.45, 0.42)), ink.flat('#ffffff', {
    map: ink.canvas(1024, 300, (c) => {
      c.fillStyle = '#02207a';
      c.fillRect(0, 0, 1024, 300);
      shout(c, 'PILCHAS', 512, 158, 270, '#f39a0b');
    }),
  }));
  art.rotation.x = Math.PI / 2;
  art.position.y = -0.006;
  g.add(art);
  for (const x of [0.66, -0.66]) {
    const t = ink.mesh(new THREE.BoxGeometry(0.1, 0.1, 0.4), ink.toon('#cfd6e4', { dots: 0 }), 0.01);
    t.position.set(x, -0.07, 0);
    g.add(t);
    for (const z of [0.21, -0.21]) {
      const w = ink.mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 16).rotateX(Math.PI / 2), ink.toon('#fff6e0'), 0.01);
      w.position.set(x, -0.125, z);
      g.add(w);
    }
  }
  return g;
}
/** Altura de la lija sobre el piso con las ruedas apoyadas. */
export const DECK = 0.255;
