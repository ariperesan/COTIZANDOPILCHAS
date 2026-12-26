import type { GarmentPose } from '../garment';
import { createFilm, filmRenderer, type FilmName } from './films';

export interface PlayOptions {
  name: FilmName;
  base: string;
  heroPose: () => GarmentPose;
  /** Arranca en la parte importante. */
  short?: boolean;
  /** Sin movimiento: muestra solo el último cuadro. */
  still?: boolean;
  /** Al terminar sigue respirando en lugar de cortar. */
  hold?: boolean;
  onReady?: () => void;
  onReveal?: () => void;
  onEnd?: () => void;
  onError?: (e: unknown) => void;
}

/** Pone una película dentro de `host` y devuelve cómo sacarla. */
export function playFilm(host: HTMLElement, o: PlayOptions): () => void {
  const renderer = filmRenderer(true);
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  const mist = document.createElement('div');
  mist.style.cssText = 'position:absolute;inset:0;opacity:0;pointer-events:none;background:radial-gradient(circle at 50% 55%,#fff 0%,#eef5fa 45%,#c9dbe8 100%)';
  const sfx = document.createElement('span');
  sfx.className = 'sfx';
  host.append(canvas, mist, sfx);

  let dead = false;
  let film: Awaited<ReturnType<typeof createFilm>> | null = null;
  let ratio = Math.min(window.devicePixelRatio, window.innerWidth < 768 ? 1.5 : 1.75);
  let [w, h] = [1, 1];
  const resize = () => {
    w = host.clientWidth || 1;
    h = host.clientHeight || 1;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    if (o.still) film && draw(film.duration);
  };
  const ro = new ResizeObserver(resize);

  const draw = (t: number) => {
    const cue = film!.update(t, w * ratio, h * ratio);
    renderer.render(film!.scene, film!.camera);
    canvas.style.filter = cue.invert ? 'invert(1) grayscale(1) contrast(1.6)' : '';
    mist.style.opacity = String(cue.mist ?? 0);
    const s = cue.sfx;
    sfx.style.opacity = s?.k ? '1' : '0';
    if (s?.k) {
      if (sfx.textContent !== s.text) sfx.textContent = s.text;
      const half = sfx.offsetWidth / 2 + 10; // en pantallas angostas la palabra no se corta
      sfx.style.left = `${Math.min(host.clientWidth - half, Math.max(half, (s.x / 100) * host.clientWidth))}px`;
      sfx.style.top = `${s.y}%`;
      sfx.style.transform = `translate(-50%,-50%) rotate(${s.rot}deg) scale(${0.55 + 0.45 * s.k})`;
    }
  };

  let visible = true;
  let [last, time, revealed, ended] = [0, 0, false, false];
  let [frames, spent] = [0, 0];
  const tick = (now: number) => {
    if (dead || !film) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    // En equipos lentos baja la definición antes que la fluidez.
    if (dt && ++frames <= 24) spent += dt;
    if (frames === 24) {
      if (spent / 24 > 0.036 && ratio > 0.7) {
        ratio = Math.max(0.65, ratio * 0.68);
        resize();
        frames = spent = 0;
      } else frames = 25;
    }
    if (!revealed && time >= film.reveal) {
      revealed = true;
      o.onReveal?.();
    }
    draw(o.hold ? time : Math.min(time, film.duration));
    if (!ended && time >= film.duration) {
      ended = true;
      o.onEnd?.();
      if (!o.hold) renderer.setAnimationLoop(null);
    }
  };
  const loop = () => {
    last = 0;
    renderer.setAnimationLoop(visible && film && !o.still ? tick : null);
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    loop();
  });

  createFilm(o.name, renderer, o.base, o.heroPose)
    .then(async (f) => {
      if (dead) return f.dispose();
      film = f;
      resize();
      time = o.still ? f.duration : o.short ? f.short : 0;
      // Primeros cuadros a ciegas: compila y sube todo antes de empezar, así no se traba en el salto.
      f.update(time, w, h);
      await renderer.compileAsync(f.scene, f.camera);
      if (dead) return;
      for (const t of o.still ? [] : [f.duration * 0.4, f.duration * 0.6]) draw(t);
      draw(time);
      ro.observe(host);
      io.observe(host);
      o.onReady?.();
    })
    .catch((e) => !dead && o.onError?.(e));

  return () => {
    dead = true;
    renderer.setAnimationLoop(null);
    ro.disconnect();
    io.disconnect();
    film?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    mist.remove();
    sfx.remove();
  };
}
