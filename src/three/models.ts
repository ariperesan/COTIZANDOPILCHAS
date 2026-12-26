import type { PerfumeModel } from './bottles';

/** Prendas con modelo 3D: SKU y carpeta generada con scripts/prenda3d. */
const MODELS: Record<string, string> = {
  'CP-MUSC-001': '/assets/3d/jordan-unc',
};

/** Perfumes con frasco modelado en 3D. */
const BOTTLES: Record<string, PerfumeModel> = {
  'CP-PERF-008': 'invictus',
  'CP-PERF-009': 'sauvage',
  'CP-PERF-010': 'fahad',
  'CP-PERF-011': 'fearless',
  'CP-PERF-012': 'fuego',
  'CP-PERF-013': 'elite',
  'CP-PERF-014': 'ruby',
  'CP-PERF-015': 'melancholia',
};

export const bottleFor = (sku: string): PerfumeModel | undefined => BOTTLES[sku];
export const modelFor = (sku: string): string | undefined => MODELS[sku];
