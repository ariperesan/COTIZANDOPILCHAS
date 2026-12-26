import * as THREE from 'three';

/** Tinta de manga: sombra en tres planos, trama de puntos en la sombra y contorno negro. */
export const INK = '#060a22';

export class Ink {
  /** 0 = todo dibujado, 1 = disuelto en trama de puntos. */
  readonly fade = { value: 0 };
  cell = { value: 9 };
  private trash = new Set<{ dispose(): void }>();
  private ramp: THREE.DataTexture;
  private outlines = new Map<string, THREE.Material>();

  constructor() {
    this.ramp = new THREE.DataTexture(new Uint8Array([70, 70, 150, 255, 255]), 5, 1, THREE.RedFormat);
    this.ramp.minFilter = this.ramp.magFilter = THREE.NearestFilter;
    this.ramp.needsUpdate = true;
    this.keep(this.ramp);
  }

  keep<T extends { dispose(): void }>(x: T): T {
    this.trash.add(x);
    return x;
  }

  private patch(m: THREE.Material, dots: number, width = 0) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uFade = this.fade;
      s.uniforms.uCell = this.cell;
      if (width) {
        s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${width.toFixed(4)};`);
      }
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', `uniform float uFade;\nuniform float uCell;\nvoid main() {
          vec2 hp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uCell;
          float dotD = length(fract(hp) - 0.5);
          if (uFade > 0.0 && dotD < uFade * 0.75) discard;`)
        .replace('#include <opaque_fragment>', dots
          ? `#include <opaque_fragment>
          float lit = dot(outgoingLight, vec3(0.333)) / max(0.02, dot(diffuseColor.rgb, vec3(0.333)));
          if (dotD < smoothstep(0.95, 0.3, lit) * ${dots.toFixed(3)}) gl_FragColor.rgb *= 0.66;`
          : '#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => `tinta-${dots}-${width}`;
    return this.keep(m);
  }

  toon(color: THREE.ColorRepresentation, p: THREE.MeshToonMaterialParameters & { dots?: number } = {}) {
    const { dots = 0.34, ...rest } = p;
    return this.patch(new THREE.MeshToonMaterial({ color, gradientMap: this.ramp, ...rest }), dots) as THREE.MeshToonMaterial;
  }

  flat(color: THREE.ColorRepresentation, p: THREE.MeshBasicMaterialParameters = {}) {
    return this.patch(new THREE.MeshBasicMaterial({ color, ...p }), 0) as THREE.MeshBasicMaterial;
  }

  line(width: number) {
    const k = String(width);
    if (!this.outlines.has(k)) this.outlines.set(k, this.patch(new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), 0, width));
    return this.outlines.get(k)!;
  }

  /** Malla con su contorno. */
  mesh(g: THREE.BufferGeometry, m: THREE.Material, width = 0.016): THREE.Group {
    this.keep(g);
    const o = new THREE.Group();
    const a = new THREE.Mesh(g, m);
    a.castShadow = a.receiveShadow = true;
    o.add(a);
    if (width) o.add(new THREE.Mesh(g, this.line(width)));
    return o;
  }

  canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    draw(el.getContext('2d')!);
    const t = new THREE.CanvasTexture(el);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return this.keep(t);
  }

  dispose() {
    this.trash.forEach((x) => x.dispose());
    this.trash.clear();
  }
}

export interface Ring {
  y: number;
  rx: number;
  /** Radio hacia adelante. */
  rf: number;
  /** Radio hacia atrás; si falta, igual al de adelante. */
  rb?: number;
  x?: number;
  z?: number;
  /** Media abertura al frente, en radianes (campera abierta). */
  gap?: number;
}

const cat = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** Volumen a partir de cortes ovalados, de arriba hacia abajo. `p` mayor a 2 lo hace más cuadrado. */
export function loft(rings: Ring[], o: { seg?: number; sub?: number; p?: number; open?: boolean } = {}): THREE.BufferGeometry {
  const { seg = 28, sub = 4, p = 2.2, open = false } = o;
  const full = rings.map((r) => [r.y, r.rx, r.rf, r.rb ?? r.rf, r.x ?? 0, r.z ?? 0, r.gap ?? 0]);
  const rows: number[][] = [];
  for (let i = 0; i < full.length - 1; i++) {
    const [a, b, c, d] = [full[Math.max(0, i - 1)], full[i], full[i + 1], full[Math.min(full.length - 1, i + 2)]];
    for (let s = 0; s < sub; s++) rows.push(b.map((_, k) => cat(a[k], b[k], c[k], d[k], s / sub)));
  }
  rows.push(full[full.length - 1]);
  const split = rings.some((r) => r.gap);
  const cols = split ? seg + 1 : seg;
  const pos: number[] = [];
  const idx: number[] = [];
  const e = 2 / p;
  for (const [y, rx, rf, rb, cx, cz, gap] of rows) {
    for (let i = 0; i < cols; i++) {
      const a = Math.PI / 2 + gap + (i / seg) * (Math.PI * 2 - gap * 2);
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const x = Math.sign(c) * Math.abs(c) ** e * Math.max(0, rx);
      const z = Math.sign(s) * Math.abs(s) ** e * Math.max(0, s > 0 ? rf : rb);
      pos.push(cx + x, y, cz + z);
    }
  }
  const down = rows[0][0] > rows[rows.length - 1][0];
  for (let r = 0; r < rows.length - 1; r++) {
    for (let i = 0; i < seg; i++) {
      const a = r * cols + i;
      const b = r * cols + ((i + 1) % cols);
      const [c, d] = [a + cols, b + cols];
      if (down) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
  }
  if (!split && !open) {
    for (const [r, flip] of [[0, down], [rows.length - 1, !down]] as [number, boolean][]) {
      const k = pos.length / 3;
      pos.push(rows[r][4], rows[r][0], rows[r][5]);
      for (let i = 0; i < seg; i++) {
        const a = r * cols + i;
        const b = r * cols + ((i + 1) % cols);
        if (flip) idx.push(k, b, a);
        else idx.push(k, a, b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Proyección plana de la textura desde el frente. */
export function frontUv(g: THREE.BufferGeometry, x0: number, y0: number, w: number, h: number) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    // Detrás de la oreja va a una esquina lisa de la textura.
    const front = n.getZ(i) > -0.25;
    uv[i * 2] = front ? (p.getX(i) - x0) / w : 0.01;
    uv[i * 2 + 1] = front ? (p.getY(i) - y0) / h : 0.01;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Azar repetible: el mismo segundo siempre da el mismo cuadro. */
export const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const ease = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
