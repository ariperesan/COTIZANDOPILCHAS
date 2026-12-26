import type { Product } from '../types/product';
import { BottleStage, bottleRenderer } from './bottleStage';
import { BOTTLE_LOOK, type PerfumeModel } from './bottles';
import { ease, lerp, span } from './ease';
import { createFilm, filmRenderer } from './film';

const W = 1080;
const H = 1920;
const CUT = { spray: 2.4, product: 4.85, close: 7.9, end: 10 };
const HOOK: Record<PerfumeModel, [string[], string]> = {
  invictus: [['¿Salís de jugar', 'y tenés planes?'], 'Para después de la cancha'],
  sauvage: [['Bajaste de la tabla', '¿y ahora a dónde?'], 'Para salir a la calle'],
  fahad: [['¿Buscabas', 'un árabe?'], 'Ananá, lavanda y pachuli'],
  fearless: [['Dulce, especiado', 'y sin miedo'], 'Maracuyá, cacao y tabaco'],
  fuego: [['Esto', 'es fuego'], 'Ananá ahumado y maderas'],
  elite: [['Verde, fresco', 'y distinto'], 'Té verde, rosa y vetiver'],
  ruby: [['La edición roja', 'de Valentino'], 'Frambuesa, lavanda y maderas'],
  melancholia: [['El violeta', 'de Valentino'], 'Cardamomo, coco y lavanda'],
};

/** Reel vertical de 10 segundos: el frasco de cerca, dos disparos y el cierre con el contacto. */
export async function perfumeClip(kind: PerfumeModel, product: Product) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  const logo = new Image();
  logo.src = '/assets/cutouts/logotipo.webp';
  await logo.decode();
  const set = filmRenderer(false);
  set.setPixelRatio(1);
  set.setSize(W, H, false);
  const film = await createFilm(`spray-${kind}`, set);
  const glass = bottleRenderer();
  glass.setPixelRatio(1);
  glass.setSize(W, H, false);
  const stage = new BottleStage(glass, kind, true);
  const [hook, line] = HOOK[kind];

  /** Subtítulo con caja, dentro de la zona que Instagram no tapa. */
  const caption = (lines: string[], t: number, from: number) => {
    const k = 0.7 + 0.3 * Math.min(1, (t - from) / 0.14);
    c.save();
    c.translate(W / 2, H * 0.71);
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
  const mist = (a: number) => {
    if (a <= 0) return;
    c.fillStyle = `rgba(255,255,255,${a})`;
    c.fillRect(0, 0, W, H);
  };
  const bottle = (rotY: number, lift: number, y: number, size: number) => {
    Object.assign(stage.view, { rotY, lift, x: 0, y, size });
    stage.snap();
    stage.render(0, W, H);
    c.drawImage(glass.domElement, 0, 0);
  };

  const draw = (t: number) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (t < CUT.spray) {
      const k = t / CUT.spray;
      bottle(lerp(-1.1, 0.25, ease(k)), 0, 0.09, lerp(0.62, 0.5, k));
      caption(hook, t, 0);
      return;
    }
    if (t < CUT.product) {
      const at = 0.35 + (t - CUT.spray);
      const cue = film.update(at, W, H);
      set.render(film.scene, film.camera);
      c.drawImage(set.domElement, 0, 0);
      mist(cue.mist ?? 0);
      if (at < 2) caption(['Dos toques', 'y listo'], t, CUT.spray);
      return;
    }
    // Frasco entero: gira, se levanta la tapa y queda para el cierre.
    const k = span(t, CUT.product, CUT.end);
    const up = ease(span(t, CUT.product + 0.8, CUT.product + 1.6)) * (1 - ease(span(t, CUT.close - 0.7, CUT.close)));
    const out = ease(span(t, CUT.close, CUT.close + 0.45));
    bottle(-1.5 + ease(k) * 1.5, up, 0.05 + 0.07 * out, 0.44 - 0.09 * out);
    mist(1 - ease(span(t, CUT.product, CUT.product + 0.5)));
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = BOTTLE_LOOK[kind].dark ? '#ffffff' : '#000c33';
    c.font = '800 74px "Sofia Sans"';
    const nameY = H * (0.755 - 0.135 * out); // siempre debajo del frasco: la tapa sube y taparía el nombre
    c.fillText(product.title, W / 2, nameY, W * 0.88);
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
    seconds: CUT.end,
    draw,
    dispose: () => {
      film.dispose();
      stage.dispose();
      for (const r of [set, glass]) {
        r.dispose();
        r.forceContextLoss();
      }
    },
  };
}
