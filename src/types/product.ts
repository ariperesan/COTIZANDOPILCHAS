export type ProductCategory = 
  | 'CAMISETAS'
  | 'BUZOS'
  | 'CAMPERAS'
  | 'MUSCULOSAS'
  | 'REMERAS'
  | 'VICERAS'
  | 'ZAPATILLAS'
  | 'PERFUMES';

/** Sección de la tienda donde se muestra. */
export type World = 'basquet' | 'beisbol' | 'hockey' | 'skate' | 'perfumes';

export type ProductStatus = 'disponible' | 'reservado' | 'vendido';

export type ProductCondition = 
  | '10/10 Nueva con etiquetas'
  | '9.9/10 Inmaculada'
  | '9.5/10 Excelente estado vintage'
  | '9.0/10 Muy buen estado vintage';

export interface ProductMeasurements {
  chestWidthCm?: number;   // Sisa a sisa (ancho de pecho)
  totalLengthCm?: number;  // Largo total desde hombro
  sleeveLengthCm?: number; // Largo de manga
  waistCm?: number;        // Cintura (si aplica)
  footwearUs?: string;     // Talle US para calzado
  footwearAr?: string;     // Talle AR para calzado
  footwearCm?: number;     // Medida de plantilla en cm
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  category: ProductCategory;
  section?: World;
  subcategory?: string;
  brand: string;
  size: string;             // S, M, L, XL, XXL, 42 AR, etc.
  priceArs: number;         // 0 = precio a consultar
  originalPriceArs?: number; // Para mostrar tachado o promo
  status: ProductStatus;
  condition?: ProductCondition;
  measurements: ProductMeasurements;
  description: string;
  highlights: string[];     // Ej: ['100% Bordado', 'Pieza Única 1 of 1', 'Sin Estampas']
  era?: string;             // Ej: 'Vintage Y2K (2002)', '90s Retro', 'Drop Especial'
  images: string[];         // URLs o paths locales /assets/products/...
  featured?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryFilterItem {
  id: ProductCategory | 'TODAS';
  label: string;
  icon: string;
  count?: number;
}
