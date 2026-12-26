import type { Product } from '../../types/product';
import { BottleStage, bottleRenderer } from '../bottleStage';
import type { PerfumeModel } from './bottles';
import { CLIP, createFilm, filmRenderer } from './films';
import { ease, span } from './ink';

const W = 1080;
const H = 1920;
const COPY: Record<PerfumeModel, [string[], string[], string]> = {
  invictus: [['¿Salís de jugar', 'y tenés planes?'], ['Dos toques', 'y estás listo'], 'Para después de la cancha'],
  sauvage: [['Bajaste de la tabla', '¿y ahora a dónde?'], ['Dos toques', 'y a la calle'], 'Para salir a la calle'],
};

/** Clip vertical de 10 segundos: el personaje habla, se perfuma y muestra el frasco. */
export async function perfumeClip(kind: PerfumeModel, product: Product) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  const logo = new Image();
  logo.src = '/assets/cutouts/logotipo.webp';
  await logo.decode();
  const toon = filmRenderer(false);
  toon.setPixelRatio(1);
  toon.setSize(W, H, false);
  const film = await createFilm(kind === 'invictus' ? 'clip-invictus' : 'clip-sauvage', toon, '', () => ({ rotX: 0, rotY: 0, x: 0, y: 0, scale: 1 }));
  const glass = bottleRenderer();
  glass.setPixelRatio(1);
  glass.setSize(W, H, false);
  const stage = new BottleStage(glass, kind, true);
  const [hook, spray, line] = COPY[kind];

  /** Subtítulo con caja, dentro de la zona que Instagram no tapa. */
  const caption = (lines: string[], t: number, from: number) => {
    const k = 0.7 + 0.3 * Math.min(1, (t - from) / 0.14);
    c.save();
    c.translate(W / 2, H * 0.69);
    c.scale(k, k);
    c.rotate(-0.025);
    c.font = 'italic 900 132px "Sofia Sans Extra Condensed"';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((text, i) => {
      const w = c.measureText(text).width + 64;
      const y = (i - (lines.length - 1) / 2) * 146;
      c.fillStyle = i % 2 ? '#f39a0b' : '#000c33';
      c.fillRect(-w / 2, y - 73, w, 146);
      c.fillStyle = i % 2 ? '#000c33' : '#ffffff';
      c.fillText(text, 0, y + 6);
    });
    c.restore();
  };

  const draw = (t: number) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (t < CLIP.spray) {
      const cue = film.update(t, W, H);
      toon.render(film.scene, film.camera);
      c.drawImage(toon.domElement, 0, 0);
      if (cue.sfx?.k) {
        c.save();
        c.translate((cue.sfx.x / 100) * W, (cue.sfx.y / 100) * H - 330);
        c.rotate((cue.sfx.rot * Math.PI) / 180);
        c.scale(cue.sfx.k, cue.sfx.k);
        c.font = 'italic 900 230px "Sofia Sans Extra Condensed"';
        c.textAlign = 'center';
        c.lineJoin = 'round';
        c.lineWidth = 34;
        c.strokeStyle = '#000c33';
        c.strokeText(cue.sfx.text, 0, 0);
        c.fillStyle = '#f39a0b';
        c.fillText(cue.sfx.text, 0, 0);
        c.restore();
      }
      if (t < CLIP.hook - 0.15) caption(hook, t, 0);
      else if (t > CLIP.hook + 0.4) caption(spray, t, CLIP.hook + 0.4);
      return;
    }
    // Frasco en primer plano: gira, se levanta la tapa y queda para el cierre.
    const k = span(t, CLIP.spray, CLIP.end);
    const up = ease(span(t, CLIP.spray + 0.9, CLIP.spray + 1.7)) * (1 - ease(span(t, CLIP.product - 0.7, CLIP.product)));
    const out = ease(span(t, CLIP.product, CLIP.product + 0.45));
    Object.assign(stage.view, { rotY: -1.5 + ease(k) * 1.5, lift: up, x: 0, y: 0.05 + 0.07 * out, size: 0.44 - 0.09 * out });
    stage.snap();
    stage.render(0, W, H);
    c.drawImage(glass.domElement, 0, 0);
    const flash = 1 - span(t, CLIP.spray, CLIP.spray + 0.3);
    if (flash > 0) {
      c.fillStyle = `rgba(255,255,255,${flash})`;
      c.fillRect(0, 0, W, H);
    }
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = kind === 'invictus' ? '#000c33' : '#ffffff';
    c.font = '800 74px "Sofia Sans"';
    const nameY = H * (0.755 - 0.135 * out); // siempre debajo del frasco: la tapa sube y taparía el nombre
    c.fillText(product.title, W / 2, nameY);
    c.font = '600 50px "Sofia Sans"';
    c.fillText(line, W / 2, nameY + 74);
    if (out > 0) {
      const y = H * 0.71 + (1 - out) * 700;
      c.fillStyle = '#f39a0b';
      c.beginPath();
      c.moveTo(0, y + 70);
      c.lineTo(W, y);
      c.lineTo(W, H);
      c.lineTo(0, H);
      c.fill();
      c.fillStyle = '#000c33';
      c.font = 'italic 900 128px "Sofia Sans Extra Condensed"';
      c.fillText('PEDILO POR WHATSAPP', W / 2, y + 215);
      c.font = '800 84px "Sofia Sans"';
      c.fillText('2284 220135', W / 2, y + 318);
      c.drawImage(logo, W * 0.36, H * 0.055 - 40, W * 0.28, W * 0.28 * 0.619);
    }
  };
  return {
    canvas,
    seconds: CLIP.end,
    draw,
    dispose: () => {
      film.dispose();
      stage.dispose();
      for (const r of [toon, glass]) {
        r.dispose();
        r.forceContextLoss();
      }
    },
  };
}
