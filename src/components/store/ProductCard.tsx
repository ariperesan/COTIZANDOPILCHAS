import React from 'react';
import { motion } from 'motion/react';
import { Product } from '../../types/product';
import { formatPriceArs, priceLabel } from '../../utils/formatters';
import { generateSingleProductWhatsAppUrl } from '../../utils/whatsapp';
import { bottleFor, modelFor } from '../../three/models';

interface ProductCardProps {
  product: Product;
  large?: boolean;
  inCart: boolean;
  onOpen: (product: Product) => void;
  onAdd: (product: Product) => void;
}

const STATUS = { disponible: '', reservado: 'Reservada', vendido: 'Vendida' } as const;

export const ProductCard: React.FC<ProductCardProps> = ({ product, large, inCart, onOpen, onAdd }) => {
  const model = modelFor(product.sku);
  const [first, second] = model ? [`${model}/frente.webp`, product.images[0]] : product.images;
  const perfume = product.category === 'PERFUMES';
  const is3d = model || bottleFor(product.sku);
  const off = product.originalPriceArs && product.originalPriceArs > product.priceArs;
  return (
    <motion.li layout="position" className={`group flex flex-col ${large ? 'sm:col-span-2 sm:row-span-2' : ''}`}>
      <button type="button" onClick={() => onOpen(product)} aria-label={`Ver ${product.title}`} className={`relative block w-full overflow-hidden ${model ? 'bg-court' : 'bg-cream'} ${large ? 'aspect-[4/5] sm:aspect-auto sm:min-h-[420px] sm:flex-1' : 'aspect-[4/5]'}`}>
        <img src={first || '/assets/cutouts/isotipo.webp'} alt={product.title} loading="lazy" className={`absolute inset-0 h-full w-full ${model ? 'object-contain p-7 md:p-10' : 'object-cover'} transition duration-700 group-hover:scale-[1.04] ${product.status !== 'disponible' ? 'grayscale' : ''}`} />
        {second && <img src={second} alt="" loading="lazy" className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:block" />}
        <span className="absolute left-0 top-0 bg-night px-3 py-1.5 text-sm font-bold text-white">{STATUS[product.status] || (perfume ? product.size : `Talle ${product.size}`)}</span>
        {is3d && <span className="absolute bottom-0 right-0 bg-mango px-3 py-1.5 text-sm font-extrabold text-night">{perfume ? 'Giralo' : 'Girala'} en 3D</span>}
      </button>
      <div className="flex items-start justify-between gap-4 pt-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-court">{product.brand}</p>
          <h3 className={`font-bold leading-snug ${large ? 'text-xl md:text-2xl' : 'text-lg'}`}>{product.title}</h3>
        </div>
        <p className="shrink-0 text-right">
          <span className={product.priceArs > 0 ? 'shout block text-3xl' : 'block max-w-[7rem] font-bold leading-tight'}>{priceLabel(product)}</span>
          {off && <s className="text-sm text-night/70">{formatPriceArs(product.originalPriceArs!)}</s>}
        </p>
      </div>
      {product.status === 'disponible' && product.priceArs <= 0 && (
        <a href={generateSingleProductWhatsAppUrl(product)} target="_blank" rel="noopener noreferrer" className="mt-3 self-start py-2 font-bold text-court underline decoration-mango decoration-[3px] underline-offset-4 hover:text-flame">Preguntar por WhatsApp</a>
      )}
      {product.status === 'disponible' && product.priceArs > 0 && (
        <button type="button" disabled={inCart} onClick={() => onAdd(product)} className="mt-3 self-start py-2 font-bold text-court underline decoration-mango decoration-[3px] underline-offset-4 hover:text-flame disabled:no-underline disabled:opacity-70">
          {inCart ? 'En tu carrito' : 'Agregar al carrito'}
        </button>
      )}
    </motion.li>
  );
};
