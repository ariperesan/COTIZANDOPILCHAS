import * as THREE from 'three';
import { canvasTexture, rnd } from './skateboard';

export const SUN = new THREE.Vector3(-34, 11, -70).normalize();

/** Asfalto calculado piedra por piedra: color, relieve y altura en una textura que repite. */
function asphalt() {
  const [n, cells] = [1024, 72];
  const h = new Float32Array(n * n);
  const col = new Uint8Array(n * n * 4);
  const step = n / cells;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const [cx, cy] = [Math.floor(x / step), Math.floor(y / step)];
    let [d1, d2, id] = [9, 9, 0];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const k = ((cx + i + cells) % cells) + ((cy + j + cells) % cells) * cells;
      const dx = cx + i + 0.1 + rnd(k) * 0.8 - x / step;
      const dy = cy + j + 0.1 + rnd(k + 0.37) * 0.8 - y / step;
      const d = Math.sqrt(dx * dx + dy * dy) * (0.8 + rnd(k + 0.71) * 0.5);
      if (d < d1) [d2, d1, id] = [d1, d, k];
      else if (d < d2) d2 = d;
    }
    const stone = Math.min(1, Math.max(0, (d2 - d1) * 3.2));
    const top = 0.35 + 0.65 * rnd(id + 0.13);
    const grain = Math.random() * 0.09;
    const v = stone * top + grain;
    const i = y * n + x;
    h[i] = v;
    const tone = 0.018 + stone * (0.03 + 0.1 * rnd(id + 0.55) ** 2) + grain * 0.12;
    const warm = 0.94 + rnd(id + 0.9) * 0.14;
    col[i * 4] = Math.min(255, tone * warm * 1.06 * 255);
    col[i * 4 + 1] = Math.min(255, tone * 255);
    col[i * 4 + 2] = Math.min(255, (tone / warm) * 1.02 * 255);
    col[i * 4 + 3] = Math.min(255, v * 230);
  }
  const nor = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    const dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x - 1 + n) % n)];
    const dy = h[((y + 1) % n) * n + x] - h[((y - 1 + n) % n) * n + x];
    const l = Math.hypot(dx * 1.5, dy * 1.5, 1);
    nor[i * 4] = ((-dx * 1.5) / l * 0.5 + 0.5) * 255;
    nor[i * 4 + 1] = ((-dy * 1.5) / l * 0.5 + 0.5) * 255;
    nor[i * 4 + 2] = (0.5 / l + 0.5) * 255;
    nor[i * 4 + 3] = 255;
  }
  return [col, nor].map((d) => {
    const t = new THREE.DataTexture(d, n, n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });
}

export function road() {
  const [col, nor] = asphalt();
  const u = { uCol: { value: col }, uNor: { value: nor }, uOff: { value: 0 }, uBlur: { value: 0 }, uFocus: { value: new THREE.Vector3() }, uSoft: { value: 1 } };
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vW; uniform sampler2D uCol,uNor; uniform float uOff,uBlur,uSoft; uniform vec3 uFocus; float gWet; vec3 gN;
        float vh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <map_fragment>', `
        vec2 g=vec2(vW.x+uOff,vW.z);
        // Desenfoque barato: lejos del foco se leen versiones más chicas de la textura.
        float b=clamp(distance(vW,uFocus)*.32-.5,0.,6.)*uSoft;
        vec4 c=vec4(0.); vec3 nn=vec3(0.);
        for(int i=0;i<5;i++){ vec2 q=g+vec2((float(i)/4.-.5)*uBlur,0.); c+=texture2D(uCol,q*.24,b); nn+=texture2D(uNor,q*.24,b).xyz*2.-1.; }
        c/=5.; nn/=5.;
        float big=vn(g*vec2(.16,.3))*.6+vn(g*.75)*.28+vn(g*2.4)*.12;
        gWet=smoothstep(.55,.63,big-c.a*.1);
        float damp=smoothstep(.36,.6,big);
        vec3 alb=c.rgb*vec3(.86,.93,1.06)*mix(1.25,.55,damp)*(.8+.45*vn(g*.35+7.));
        float worn=smoothstep(.2,.62,c.a+vn(g*3.)*.35);
        float line=smoothstep(.62,.58,abs(vW.z+5.2))*worn;
        alb=mix(alb,vec3(.62,.33,.03),line*.85);
        diffuseColor.rgb=mix(alb,alb*.35,gWet);
        gN=normalize(vec3(nn.xy*.55,max(.3,nn.z)));
        gN=normalize(mix(gN,vec3(0.,0.,1.),gWet*.985));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.95,.5,damp),.035,gWet);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN.x,gN.z,gN.y,0.)).xyz);');
  };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), m);
  o.receiveShadow = true;
  return { object: o, uniforms: u, textures: [col, nor] };
}

/** Calle de Nueva York al atardecer, fuera de foco: solo manchas y luces, como la da un lente cerca del piso. */
export function skyline() {
  const [w, h] = [4096, 1024];
  return canvasTexture(w, h, (c) => {
    // Los edificios se dibujan chicos y se agrandan: así quedan borrosos en cualquier navegador.
    const s = document.createElement('canvas');
    [s.width, s.height] = [256, 64];
    const k = s.getContext('2d')!;
    const g = k.createLinearGradient(0, 0, 0, 64);
    [[0, '#16203f'], [0.35, '#54465f'], [0.6, '#a8604a'], [0.78, '#d98a5c'], [1, '#d99a72']].forEach(([o, v]) => g.addColorStop(o as number, v as string));
    k.fillStyle = g;
    k.fillRect(0, 0, 256, 64);
    const sunX = 128;
    for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 44; i++) {
      const x = i * 6 + rnd(i + layer * 50) * 4;
      const near = Math.abs(x - sunX) / 128;
      const tall = Math.min(17, (10 + rnd(i * 3 + layer) * 22) * (0.4 + near) * (0.7 + layer * 0.18));
      k.fillStyle = [`rgba(120,74,74,.5)`, `rgba(84,58,78,.75)`, `rgba(34,28,48,.92)`][layer];
      k.fillRect(x, 64 - tall, 4 + rnd(i + 9) * 5, tall);
    }
    c.imageSmoothingQuality = 'high';
    c.drawImage(s, 0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    const glow = c.createRadialGradient(w / 2, h * 0.7, 0, w / 2, h * 0.7, 620);
    glow.addColorStop(0, 'rgba(255,214,160,.9)');
    glow.addColorStop(0.12, 'rgba(240,140,76,.42)');
    glow.addColorStop(1, 'rgba(220,90,50,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    const tints = ['255,190,96', '255,214,150', '255,96,48', '255,236,206', '120,170,255', '255,70,40'];
    for (let i = 0; i < 230; i++) {
      const x = rnd(i + 0.1) * w;
      const y = h * (0.58 + rnd(i + 0.2) ** 0.7 * 0.4);
      const r = 10 + rnd(i + 0.3) * 34;
      const a = (0.05 + rnd(i + 0.4) * 0.3) * Math.min(1, Math.abs(x / w - 0.5) * 5 + 0.25);
      const d = c.createRadialGradient(x, y, r * 0.2, x, y, r);
      const t = tints[Math.floor(rnd(i + 0.5) * tints.length)];
      d.addColorStop(0, `rgba(${t},${a * 0.72})`);
      d.addColorStop(0.86, `rgba(${t},${a})`);
      d.addColorStop(1, `rgba(${t},0)`);
      c.fillStyle = d;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
  });
}

/** Reflejos de la misma calle, con el sol mucho más fuerte que el resto. */
export function cityLight(renderer: THREE.WebGLRenderer, map: THREE.Texture) {
  const scene = new THREE.Scene();
  const keep: { dispose: () => void }[] = [];
  const mesh = (g: THREE.BufferGeometry, color: string, power: number, extra: THREE.MeshBasicMaterialParameters = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide, ...extra });
    keep.push(g, m);
    const o = new THREE.Mesh(g, m);
    scene.add(o);
    return o;
  };
  mesh(new THREE.SphereGeometry(60, 32, 16), '#4a4f78', 0.8);
  mesh(new THREE.CylinderGeometry(50, 50, 44, 48, 1, true), '#ffffff', 1, { map }).position.y = 18;
  mesh(new THREE.CircleGeometry(60, 32).rotateX(-Math.PI / 2), '#2a2320', 0.7).position.y = -3.5;
  mesh(new THREE.SphereGeometry(2.6, 16, 12), '#ffd6a0', 60).position.copy(SUN).multiplyScalar(44);
  const soft = mesh(new THREE.PlaneGeometry(26, 12), '#cfe0ff', 3.2);
  soft.position.set(14, 24, 30);
  soft.lookAt(0, 0, 0);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.01);
  pmrem.dispose();
  keep.forEach((k) => k.dispose());
  return target;
}
