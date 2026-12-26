/** Prendas con modelo 3D: SKU y carpeta generada con scripts/prenda3d. */
const MODELS: Record<string, string> = {
  'CP-MUSC-001': '/assets/3d/jordan-unc',
};

export const modelFor = (sku: string): string | undefined => MODELS[sku];
