import React, { useState } from 'react';
import { ShoppingBag, Eye, Sparkles, Flame, Check, MessageCircle } from 'lucide-react';
import { Product } from '../../types/product';
import { formatPriceArs, getStatusBadgeConfig } from '../../utils/formatters';
import { useCart } from '../../context/CartContext';
import { generateSingleProductWhatsAppUrl } from '../../utils/whatsapp';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  onShowToast: (msg: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
  onShowToast,
}) => {
  const { addToCart, cart } = useCart();
  const [isHovered, setIsHovered] = useState(false);

  const statusConfig = getStatusBadgeConfig(product.status);
  const isAvailable = product.status === 'disponible';
  const isSold = product.status === 'vendido';
  const isReserved = product.status === 'reservado';

  const inCart = cart.some((item) => item.product.id === product.id);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = addToCart(product);
    onShowToast(res.message);
  };

  const handleWhatsAppInquiry = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = generateSingleProductWhatsAppUrl(product, 'compra');
    window.open(url, '_blank');
  };

  const primaryImage = product.images[0] || '/assets/logos/ISOTIPO.jpeg';
  const secondaryImage = product.images[1] || primaryImage;

  return (
    <div
      onClick={() => onSelectProduct(product)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group relative bg-cp-dark-card rounded-2xl border transition-all duration-300 flex flex-col overflow-hidden cursor-pointer ${
        isSold
          ? 'border-rose-900/30 opacity-75'
          : 'border-cp-dark-border hover:border-cp-gold/70 hover:shadow-glow-gold'
      }`}
    >
      
      {/* Top Image Box */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-cp-dark">
        
        {/* Images with crossfade on hover */}
        <img
          src={isHovered && secondaryImage ? secondaryImage : primaryImage}
          alt={product.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {/* Dark gradient overlay for bottom text contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-cp-dark/90 via-transparent to-black/30 pointer-events-none" />

        {/* Top Badges Bar */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
          
          {/* 1 of 1 Sticker Tag */}
          <div className="bg-cp-gold text-cp-dark font-varsity px-2.5 py-0.5 rounded-md text-xs tracking-wider shadow-street sticker-slap">
            1 OF 1
          </div>

          {/* Status Badge */}
          <div
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border flex items-center gap-1.5 backdrop-blur-md shadow-sm ${statusConfig.bg}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
            <span>{statusConfig.label}</span>
          </div>

        </div>

        {/* Sold Out Watermark Overlay */}
        {isSold && (
          <div className="absolute inset-0 bg-cp-dark/80 backdrop-blur-[2px] flex items-center justify-center z-20">
            <div className="border-4 border-rose-500 text-rose-400 font-varsity text-4xl sm:text-5xl px-6 py-2 -rotate-12 tracking-widest uppercase shadow-2xl">
              SOLD OUT
            </div>
          </div>
        )}

        {/* Bottom Image Info: Size & Condition Pill */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
          <span className="px-2.5 py-1 rounded-lg bg-cp-dark/80 backdrop-blur-md text-[11px] font-mono font-bold text-cp-cream border border-cp-dark-border">
            Talle: {product.size}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-cp-royal-dark/90 text-[10px] font-semibold text-cp-gold-light border border-cp-gold/40">
            {product.condition.split(' ')[0]}
          </span>
        </div>

      </div>

      {/* Product Content Details */}
      <div className="p-4 sm:p-5 flex flex-col flex-grow justify-between space-y-3">
        
        <div className="space-y-1.5">
          
          {/* Brand & Category */}
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-cp-gold">
            <span>{product.brand}</span>
            <span className="text-gray-400 font-mono text-[10px]">{product.category}</span>
          </div>

          {/* Title */}
          <h3 className="font-heading font-bold text-sm sm:text-base text-white group-hover:text-cp-gold transition-colors line-clamp-2 leading-snug">
            {product.title}
          </h3>

          {/* Measurements Quick Tag if present */}
          {product.measurements.chestWidthCm ? (
            <div className="text-[11px] text-gray-400 font-mono">
              📐 {product.measurements.chestWidthCm}cm sisa x {product.measurements.totalLengthCm}cm largo
            </div>
          ) : product.measurements.footwearAr ? (
            <div className="text-[11px] text-gray-400 font-mono">
              👟 {product.measurements.footwearAr} • Plantilla {product.measurements.footwearCm}cm
            </div>
          ) : null}

        </div>

        {/* Price & Action Buttons */}
        <div className="pt-2 border-t border-cp-dark-border space-y-3">
          
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="font-varsity text-2xl sm:text-3xl text-white tracking-wider">
                {formatPriceArs(product.priceArs)}
              </span>
              {product.originalPriceArs && (
                <span className="text-xs text-gray-500 line-through font-mono">
                  {formatPriceArs(product.originalPriceArs)}
                </span>
              )}
            </div>

            {/* Total Photos Pill */}
            {product.images.length > 1 && (
              <span className="text-[10px] text-gray-400 font-mono">
                📸 {product.images.length} fotos
              </span>
            )}
          </div>

          {/* Action Buttons Row */}
          <div className="grid grid-cols-2 gap-2">
            
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectProduct(product);
              }}
              className="py-2.5 px-3 rounded-xl bg-cp-dark-surface hover:bg-cp-royal/60 border border-cp-dark-border hover:border-cp-gold/40 text-cp-cream text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
            >
              <Eye className="w-3.5 h-3.5 text-cp-gold" />
              <span>Ver Detalle</span>
            </button>

            {isAvailable ? (
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={inCart}
                className={`py-2.5 px-3 rounded-xl font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                  inCart
                    ? 'bg-emerald-900/60 border border-emerald-500 text-emerald-300'
                    : 'bg-gradient-to-r from-cp-royal to-cp-blue hover:from-cp-gold hover:to-cp-orange hover:text-cp-dark text-white border border-cp-gold/60 shadow-sm'
                }`}
              >
                {inCart ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>En Carrito</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Agregar</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleWhatsAppInquiry}
                className="py-2.5 px-3 rounded-xl bg-emerald-950/50 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-300 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1 transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Consultar</span>
              </button>
            )}

          </div>

        </div>

      </div>

    </div>
  );
};
