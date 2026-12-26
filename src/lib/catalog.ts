import { Product, ProductCategory } from '../types/product';

export const CATEGORIES: { id: ProductCategory | 'TODAS'; label: string }[] = [
  { id: 'TODAS', label: 'Todo' },
  { id: 'MUSCULOSAS', label: 'Musculosas' },
  { id: 'CAMISETAS', label: 'Camisetas' },
  { id: 'BUZOS', label: 'Buzos' },
  { id: 'CAMPERAS', label: 'Camperas' },
  { id: 'REMERAS', label: 'Remeras' },
  { id: 'VICERAS', label: 'Gorras' },
  { id: 'ZAPATILLAS', label: 'Zapatillas' },
  { id: 'PERFUMES', label: 'Perfumes' },
];

export const BRANDS = ['Nike', 'Jordan', 'Adidas', 'Champion', 'Starter', 'Mitchell & Ness'];

/** Colores de cada equipo; los nombres se usan solo para describir la prenda. */
export const TEAMS = [
  { city: 'New York', name: 'Knicks', bg: '#f58426', fg: '#04357a' },
  { city: 'Los Angeles', name: 'Lakers', bg: '#552583', fg: '#fdb927' },
  { city: 'Boston', name: 'Celtics', bg: '#007a33', fg: '#ffffff' },
  { city: 'Chicago', name: 'Bulls', bg: '#ce1141', fg: '#0a0a0a' },
  { city: 'Brooklyn', name: 'Nets', bg: '#f4f4f4', fg: '#0a0a0a' },
  { city: 'Philadelphia', name: '76ers', bg: '#006bb6', fg: '#ffffff' },
  { city: 'Golden State', name: 'Warriors', bg: '#ffc72c', fg: '#1d428a' },
  { city: 'Miami', name: 'Heat', bg: '#98002e', fg: '#f9a01b' },
];

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function matchesSearch(p: Product, query: string): boolean {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = plain([p.title, p.brand, p.category, p.subcategory ?? '', p.sku, p.size, p.era ?? '', p.description].join(' '));
  return words.every((w) => text.includes(w));
}

export const inStock = (products: Product[], query: string) =>
  products.filter((p) => p.status === 'disponible' && matchesSearch(p, query));

export const pieces = (n: number, one = 'prenda') => `${n} ${one}${n === 1 ? '' : 's'}`;
