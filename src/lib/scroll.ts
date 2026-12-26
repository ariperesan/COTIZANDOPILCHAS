import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

let lenis: Lenis | null = null;
let locks = 0;

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scroll lento con inercia. Con "reducir movimiento" activo queda el scroll normal. */
export function startSmoothScroll() {
  if (prefersReducedMotion()) return () => undefined;
  lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.85, autoRaf: true, anchors: true });
  if (locks > 0) lenis.stop();
  return () => {
    lenis?.destroy();
    lenis = null;
  };
}

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.6, force: true });
  else el.scrollIntoView();
}

export function scrollToY(y: number, immediate = false) {
  if (lenis) lenis.scrollTo(y, { immediate, duration: 1.4, force: true });
  else window.scrollTo(0, y);
}

export function lockScroll() {
  locks += 1;
  lenis?.stop();
  document.documentElement.style.overflow = 'clip';
  document.body.style.overflow = 'hidden';
  return () => {
    locks -= 1;
    if (locks > 0) return;
    lenis?.start();
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  };
}
