export interface BannerSlide {
  id: string;
  tag: string;           // Ej: 'BLACK FRIDAY', 'DROP EXCLUSIVO', 'OFERTA RELÁMPAGO'
  title: string;         // Ej: 'HASTA 30% OFF EN PRENDAS SELECCIONADAS'
  subtitle: string;      // Ej: 'Piezas únicas 1 de 1. Todo bordado, primeras marcas.'
  buttonText: string;    // Ej: 'Ver Ofertas', 'Explorar Drop'
  targetCategory: string;// 'TODAS', 'CAMISETAS', 'BUZOS', etc.
  imageUrl?: string;     // URL o asset local
  bgGradient: string;    // Clase Tailwind de degradé
  active: boolean;
  order: number;
}
