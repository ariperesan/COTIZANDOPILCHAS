import { Product, World } from '../types/product';

/** Las tres secciones de la tienda. El básquet es la entrada. */
export const WORLDS: { id: World; label: string; hash: string; title: string }[] = [
  { id: 'basquet', label: 'Básquet', hash: '', title: 'La cancha' },
  { id: 'skate', label: 'Skate', hash: '#skate', title: 'La calle' },
  { id: 'perfumes', label: 'Perfumes', hash: '#perfumes', title: 'Los perfumes' },
];

export const worldFromHash = (): World => WORLDS.find((w) => w.hash && w.hash === window.location.hash)?.id ?? 'basquet';
export const hashOf = (w: World) => WORLDS.find((x) => x.id === w)!.hash;

/** Sección elegida en el panel o, si no se eligió, la que corresponde por la prenda. */
export function sectionOf(p: Product): World {
  if (p.category === 'PERFUMES') return 'perfumes';
  if (p.section) return p.section;
  if (p.category === 'MUSCULOSAS' || p.category === 'CAMISETAS') return 'basquet';
  const text = `${p.title} ${p.subcategory ?? ''} ${p.brand}`.toLowerCase();
  if (/skate|\bsb\b|new york|yankees/.test(text)) return 'skate';
  if (/nba|b[aá]squet|jordan|knicks|lakers|celtics|bulls|nets|76ers|sixers|warriors|heat/.test(text)) return 'basquet';
  return ['ZAPATILLAS', 'REMERAS', 'BUZOS'].includes(p.category) ? 'skate' : 'basquet';
}
