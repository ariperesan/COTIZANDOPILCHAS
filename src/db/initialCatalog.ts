import { Product } from '../types/product';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'cp-001',
    sku: 'CP-MUSC-001',
    title: 'Musculosa Jordan Retro UNC Tar Heels Mesh Bicolor',
    category: 'MUSCULOSAS',
    subcategory: 'Básquetbol Retro / Streetwear',
    brand: 'Air Jordan',
    size: 'M',
    priceArs: 64900,
    originalPriceArs: 78000,
    status: 'disponible',
    condition: '9.9/10 Inmaculada',
    measurements: {
      chestWidthCm: 55,
      totalLengthCm: 74,
    },
    description: 'Pieza original de colección Air Jordan de los 2000s, tributo a la era University of North Carolina (UNC). Malla mesh gruesa y pesada de altísima calidad con cuello en V bicolor elástizado. Jumpman celeste 100% bordado al milímetro en el pecho izquierdo, con detalles laterales acanalados y vivos celestes de contraste. Etiqueta interna de autenticidad intacta. Pieza única en estado inmaculado.',
    highlights: [
      'Logo Jumpman 100% Bordado',
      'Pieza Única 1 de 1',
      'Sin Estampas - Todo Tejido & Bordado',
      'Malla Mesh Pesada Vintage',
      'Etiqueta Original Hecha en Tailandia'
    ],
    era: 'Vintage Y2K (2000s)',
    images: [
      '/assets/products/jordan_tank/IMG_0421.webp',
      '/assets/products/jordan_tank/IMG_0431.webp',
      '/assets/products/jordan_tank/IMG_0423.webp',
      '/assets/products/jordan_tank/IMG_0424.webp',
      '/assets/products/jordan_tank/IMG_0425.webp',
      '/assets/products/jordan_tank/IMG_0426.webp',
      '/assets/products/jordan_tank/IMG_0427.webp',
      '/assets/products/jordan_tank/IMG_0428.webp',
      '/assets/products/jordan_tank/IMG_0429.webp',
      '/assets/products/jordan_tank/IMG_0430.webp',
      '/assets/products/jordan_tank/IMG_0432.webp',
      '/assets/products/jordan_tank/IMG_0422.webp'
    ],
    featured: true,
    createdAt: '2026-03-01T12:00:00.000Z',
    updatedAt: '2026-03-10T12:00:00.000Z'
  },
  {
    id: 'cp-002',
    sku: 'CP-CAMI-002',
    title: 'Jersey Chicago Bulls #23 Michael Jordan Champion 90s Bordado',
    category: 'CAMISETAS',
    subcategory: 'NBA Classics',
    brand: 'Champion',
    size: 'L',
    priceArs: 98500,
    originalPriceArs: 115000,
    status: 'disponible',
    condition: '9.5/10 Excelente estado vintage',
    measurements: {
      chestWidthCm: 58,
      totalLengthCm: 78,
    },
    description: 'Jersey vintage de la era dorada de los Bulls de los 90s. Parche NBA bordado en hombro izquierdo, dorsal #23 y apellido JORDAN en tipografía clásica cosida al cuerpo de la tela. Sin detalles, conservando el rojo vibrante y el ribete rayado intacto.',
    highlights: [
      'Bordado Oficial Champion Vintage',
      'Pieza Única de Colección',
      'Parche NBA Bordado Original',
      'Sin Estampas Plásticas'
    ],
    era: '90s Original Champion',
    images: [
      'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=1200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=1200&auto=format&fit=crop&q=80'
    ],
    featured: true,
    createdAt: '2026-03-02T14:00:00.000Z',
    updatedAt: '2026-03-10T14:00:00.000Z'
  },
  {
    id: 'cp-003',
    sku: 'CP-BUZO-003',
    title: 'Hoodie Nike Skateboarding SB Big Chenille Bordado Pesado',
    category: 'BUZOS',
    subcategory: 'Street & Skate Core',
    brand: 'Nike SB',
    size: 'XL',
    priceArs: 89900,
    status: 'disponible',
    condition: '10/10 Nueva con etiquetas',
    measurements: {
      chestWidthCm: 64,
      totalLengthCm: 75,
      sleeveLengthCm: 67
    },
    description: 'Buzo con capucha de frisa ultra pesada (450 GSM). Logo Nike SB en chenille toallero bordado en relieve frontal, con bolsillo canguro reforzado y cordones de ajuste gruesos con punteras metálicas. El tono azul marino profundo y dorado remite a la estética clásica underground.',
    highlights: [
      'Chenille en Relieve 100% Bordado',
      'Frisa Pesada 450g Winter Ready',
      'Calce Oversize Boxy',
      'Pieza Única'
    ],
    era: 'Drop Exclusivo SB',
    images: [
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=1200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=1200&auto=format&fit=crop&q=80'
    ],
    featured: true,
    createdAt: '2026-03-03T10:00:00.000Z',
    updatedAt: '2026-03-10T10:00:00.000Z'
  },
  {
    id: 'cp-004',
    sku: 'CP-CAMP-004',
    title: 'Campera Varsity Starter Philadelphia 76ers Satin 90s',
    category: 'CAMPERAS',
    subcategory: 'Varsity & Satin Jackets',
    brand: 'Starter',
    size: 'XL',
    priceArs: 145000,
    originalPriceArs: 165000,
    status: 'disponible',
    condition: '9.9/10 Inmaculada',
    measurements: {
      chestWidthCm: 66,
      totalLengthCm: 72,
      sleeveLengthCm: 65
    },
    description: 'La auténtica joya de la corona del streetwear y básquet 90s: campera satén azul royal Starter con broches a presión esmaltados, bordado frontal de los Sixers y el inconfundible logo Starter bordado en la manga izquierda. Interior acolchado térmico capitoné.',
    highlights: [
      'Auténtico Satén Starter USA',
      'Bordados de Alta Densidad en Pecho y Manga',
      'Forro Acolchado Térmico',
      'Pieza de Coleccionista Inconseguible'
    ],
    era: 'Vintage 90s OG Starter',
    images: [
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=1200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1544441893-675973e31985?w=1200&auto=format&fit=crop&q=80'
    ],
    featured: true,
    createdAt: '2026-03-04T16:00:00.000Z',
    updatedAt: '2026-03-10T16:00:00.000Z'
  },
  {
    id: 'cp-005',
    sku: 'CP-REME-005',
    title: 'Remera Vintage Heavy Cotton Mini Swoosh Central Bordado',
    category: 'REMERAS',
    subcategory: 'Heavyweight Tees',
    brand: 'Nike',
    size: 'L',
    priceArs: 48500,
    status: 'disponible',
    condition: '9.9/10 Inmaculada',
    measurements: {
      chestWidthCm: 60,
      totalLengthCm: 73
    },
    description: 'Algodón grueso pesado 260g pre-lavado en color crudo / crema vintage. Cuello mock cerrado acanalado de 3cm y el legendario mini Swoosh bordado en el centro del pecho. Cero estampas, calce skater ancho y caída impecable.',
    highlights: [
      'Mini Swoosh Central 100% Bordado',
      'Algodón Heavyweight 260g',
      'Color Off-White / Crema Vintage',
      'Sin Estampas'
    ],
    era: 'Late 90s Center Swoosh',
    images: [
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=1200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=1200&auto=format&fit=crop&q=80'
    ],
    featured: false,
    createdAt: '2026-03-05T11:00:00.000Z',
    updatedAt: '2026-03-10T11:00:00.000Z'
  },
  {
    id: 'cp-006',
    sku: 'CP-VICE-006',
    title: 'Gorra Snapback Mitchell & Ness Chicago Bulls Hardwood Classics',
    category: 'VICERAS',
    subcategory: 'Headwear Retro',
    brand: 'Mitchell & Ness',
    size: 'Ajustable',
    priceArs: 42000,
    status: 'disponible',
    condition: '10/10 Nueva con etiquetas',
    measurements: {
      chestWidthCm: 0,
      totalLengthCm: 0
    },
    description: 'Gorra snapback de 6 paneles estructurada en lana y acrílico de primer nivel. Logo del toro de los Bulls bordado en 3D de altísimo relieve en el frente, caligrafía Mitchell & Ness bordada al dorso y visera inferior verde clásica retro.',
    highlights: [
      'Bordado 3D de Alto Relieve',
      'Fondo de Visera Verde Clásica',
      'Ajuste Snapback Retro',
      'Etiquetas y Holograma Oficial NBA'
    ],
    era: 'Hardwood Classics Colección',
    images: [
      'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=1200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=1200&auto=format&fit=crop&q=80'
    ],
    featured: false,
    createdAt: '2026-03-06T15:00:00.000Z',
    updatedAt: '2026-03-10T15:00:00.000Z'
  },
  {
    id: 'cp-007',
    sku: 'CP-ZAPA-007',
    title: 'Nike Dunk Low Retro SP "Kentucky" Royal Blue & White',
    category: 'ZAPATILLAS',
    subcategory: 'Bajas / Skate & Street',
    brand: 'Nike',
    size: '42 AR (9.5 US)',
    priceArs: 185000,
    status: 'disponible',
    condition: '10/10 Nueva con etiquetas',
    measurements: {
      footwearUs: '9.5 US',
      footwearAr: '42 AR',
      footwearCm: 27.5
    },
    description: 'El colorway original del pack Be True To Your School universitario en cuero vacuno prémium azul royal y blanco puro. Lengüeta de nylon vintage acolchada, suela de caucho bicolor con agarre para tabla y bordado NIKE tonal en el talón. Se entrega con caja original y cordones extra.',
    highlights: [
      'Cuero Genuino Prémium Suave',
      'Colorway Varsity Royal Kentucky',
      'Bordado NIKE Clásico en Talón',
      'Box Original + Stickers'
    ],
    era: 'Retro SP Quickstrike',
    images: [
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=1200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=1200&auto=format&fit=crop&q=80'
    ],
    featured: true,
    createdAt: '2026-03-07T18:00:00.000Z',
    updatedAt: '2026-03-10T18:00:00.000Z'
  },
  {
    id: 'cp-008',
    sku: 'CP-PERF-008',
    title: 'Invictus 200 ml',
    category: 'PERFUMES',
    section: 'perfumes',
    subcategory: 'Diseñador',
    brand: 'Paco Rabanne',
    size: '200 ml',
    priceArs: 0,
    status: 'disponible',
    measurements: {},
    description: 'Fresco y amaderado: pomelo, notas marinas y laurel. El frasco con forma de copa, para después del partido.',
    highlights: ['Frasco de 200 ml'],
    images: ['/assets/products/perfumes/invictus.webp'],
    featured: true,
    createdAt: '2026-12-26T12:00:00.000Z',
    updatedAt: '2026-12-26T12:00:00.000Z'
  },
  {
    id: 'cp-009',
    sku: 'CP-PERF-009',
    title: 'Dior Sauvage 100 ml',
    category: 'PERFUMES',
    section: 'perfumes',
    subcategory: 'Diseñador',
    brand: 'Dior',
    size: '100 ml',
    priceArs: 0,
    status: 'disponible',
    measurements: {},
    description: 'Bergamota, pimienta y un fondo amaderado que queda. Para salir a la calle sin pensarlo demasiado.',
    highlights: ['Frasco de 100 ml'],
    images: ['/assets/products/perfumes/sauvage.webp'],
    featured: true,
    createdAt: '2026-12-26T12:01:00.000Z',
    updatedAt: '2026-12-26T12:01:00.000Z'
  }
];
