import { Product, World } from '../types/product';

/** Las secciones de la tienda. El básquet es la entrada. */
export const WORLDS: { id: World; label: string; hash: string; title: string }[] = [
  { id: 'basquet', label: 'Básquet', hash: '', title: 'La cancha' },
  { id: 'beisbol', label: 'Béisbol', hash: '#beisbol', title: 'El diamante' },
  { id: 'hockey', label: 'Hockey', hash: '#hockey', title: 'El hielo' },
  { id: 'skate', label: 'Skate', hash: '#skate', title: 'La calle' },
  { id: 'perfumes', label: 'Perfumes', hash: '#perfumes', title: 'Los perfumes' },
];

export const worldFromHash = (): World => WORLDS.find((w) => w.hash && w.hash === window.location.hash)?.id ?? 'basquet';
export const hashOf = (w: World) => WORLDS.find((x) => x.id === w)!.hash;

/** Sección elegida en el panel o, si no se eligió, la que corresponde por la prenda. */
export function sectionOf(p: Product): World {
  if (p.category === 'PERFUMES') return 'perfumes';
  if (p.section) return p.section;
  const text = `${p.title} ${p.subcategory ?? ''} ${p.brand}`.toLowerCase();
  if (/b[eé]isbol|baseball|\bmlb\b|yankees|dodgers|red sox|white sox|\bmets\b|\bcubs\b/.test(text)) return 'beisbol';
  if (/hockey|\bnhl\b|bruins|penguins|blackhawks|maple leafs|red wings|mighty ducks|canadiens/.test(text)) return 'hockey';
  if (p.category === 'MUSCULOSAS' || p.category === 'CAMISETAS') return 'basquet';
  if (/skate|\bsb\b|new york/.test(text)) return 'skate';
  if (/nba|b[aá]squet|jordan|knicks|lakers|celtics|bulls|nets|76ers|sixers|warriors|heat/.test(text)) return 'basquet';
  return ['ZAPATILLAS', 'REMERAS', 'BUZOS'].includes(p.category) ? 'skate' : 'basquet';
}
