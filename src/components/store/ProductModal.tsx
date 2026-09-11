import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, ShoppingBag, MessageCircle, ShieldCheck, Sparkles, Flame, Check, BookmarkCheck, Share2, ZoomIn } from 'lucide-react';
import { Product } from '../../types/product';
import { formatPriceArs, getStatusBadgeConfig } from '../../utils/formatters';
import { useCart } from '../../context/CartContext';
import { generateSingleProductWhatsAppUrl } from '../../utils/whatsapp';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  onClose,
  onShowToast,
}) => {
  if (!product) return null;

  const { addToCart, cart } = useCart();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  const statusConfig = getStatusBadgeConfig(product.status);
  const isAvailable = product.status === 'disponible';
  const isSold = product.status === 'vendido';
  const isReserved = product.status === 'reservado';

  const inCart = cart.some((item) => item.product.id === product.id);

  const handleAddToCart = () => {
    const res = addToCart(product);
    onShowToast(res.message);
  };

  const handleWhatsAppBuy = () => {
    const url = generateSingleProductWhatsAppUrl(product, 'compra');
    window.open(url, '_blank');
  };

  const handleWhatsAppReserve = () => {
    const url = generateSingleProductWhatsAppUrl(product, 'reserva');
    window.open(url, '_blank');
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    onShowToast('¡Enlace de la prenda copiado al portapapeles!');
  };

  const nextImage = () => {
    setActiveImageIndex((prev) => (prev + 1) % product.images.length);
  };

  const prevImage = () => {
    setActiveImageIndex((prev) => (prev - 1 + product.images.length) % product.images.length);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto animate-fadeIn">
      
      {/* Modal Card */}
      <div className="relative w-full max-w-5xl bg-cp-dark-card border-2 border-cp-royal/80 rounded-3xl shadow-2xl overflow-hidden my-auto">
        
        {/* Top Header Bar */}
        <div className="bg-cp-dark-surface px-6 py-4 border-b border-cp-dark-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="bg-cp-gold text-cp-dark font-varsity px-2 py-0.5 rounded text-xs">
              1 DE 1
            </span>
            <span className="text-xs text-cp-gold font-mono font-bold uppercase tracking-wider">
              {product.category} • SKU: {product.sku}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="p-2 rounded-full hover:bg-cp-dark text-gray-400 hover:text-cp-gold transition-colors"
              title="Compartir link"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-cp-dark hover:bg-cp-royal text-gray-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: 2 Columns Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden">
          
          {/* Left Column: Multi-photo Gallery Carousel */}
          <div className="lg:col-span-7 bg-cp-dark p-4 sm:p-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-cp-dark-border">
            
            {/* Main Image Container */}
            <div className="relative aspect-[4/5] sm:aspect-square w-full rounded-2xl overflow-hidden bg-black/40 border border-cp-dark-border flex items-center justify-center group">
              <img
                src={product.images[activeImageIndex] || '/assets/logos/ISOTIPO.jpeg'}
                alt={`${product.title} vista ${activeImageIndex + 1}`}
                className={`w-full h-full object-contain transition-transform duration-300 ${
                  isZoomed ? 'scale-150 cursor-zoom-out' : 'cursor-zoom-in'
                }`}
                onClick={() => setIsZoomed(!isZoomed)}
              />

              {/* Navigation Arrows */}
              {product.images.length > 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      prevImage();
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-cp-dark/80 hover:bg-cp-royal text-white border border-cp-gold/40 backdrop-blur-md shadow-md transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      nextImage();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-cp-dark/80 hover:bg-cp-royal text-white border border-cp-gold/40 backdrop-blur-md shadow-md transition-all"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Zoom pill indicator */}
              <div className="absolute bottom-3 right-3 bg-cp-dark/80 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-mono text-cp-cream flex items-center gap-1 pointer-events-none border border-cp-dark-border">
                <ZoomIn className="w-3.5 h-3.5 text-cp-gold" />
                <span>{isZoomed ? 'Click para alejar' : 'Click para zoom'}</span>
              </div>

              {/* Photo counter */}
              <div className="absolute bottom-3 left-3 bg-cp-dark/80 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-mono text-gray-300 border border-cp-dark-border">
                {activeImageIndex + 1} / {product.images.length}
              </div>
            </div>

            {/* Thumbnails Row */}
            {product.images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pt-4 pb-1 scrollbar-thin">
                {product.images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveImageIndex(idx);
                      setIsZoomed(false);
                    }}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                      activeImageIndex === idx
                        ? 'border-cp-gold shadow-glow-gold scale-105'
                        : 'border-cp-dark-border opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={imgUrl} alt={`miniatura ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

          </div>

          {/* Right Column: Information & Actions */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6 overflow-y-auto max-h-[80vh] lg:max-h-[700px]">
            
            <div className="space-y-4">
              
              {/* Status & Era */}
              <div className="flex items-center justify-between">
                <div
                  className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase border flex items-center gap-2 ${statusConfig.bg}`}
                >
                  <span className={`w-2 h-2 rounded-full ${statusConfig.dot}`} />
                  <span>{statusConfig.label}</span>
                </div>

                {product.era && (
                  <span className="text-xs font-mono text-cp-gold bg-cp-dark px-2.5 py-1 rounded-md border border-cp-dark-border">
                    {product.era}
                  </span>
                )}
              </div>

              {/* Brand & Title */}
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-cp-gold">
                  {product.brand}
                </span>
                <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-white mt-1 leading-tight">
                  {product.title}
                </h2>
              </div>

              {/* Price Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-cp-royal/40 via-cp-dark-surface to-cp-royal-dark/30 border border-cp-royal/60 flex items-baseline justify-between">
                <div className="flex items-baseline gap-3">
                  <span className="font-varsity text-4xl sm:text-5xl text-white tracking-wider">
                    {formatPriceArs(product.priceArs)}
                  </span>
                  {product.originalPriceArs && (
                    <span className="text-sm text-gray-400 line-through font-mono">
                      {formatPriceArs(product.originalPriceArs)}
                    </span>
                  )}
                </div>
                <span className="text-xs font-semibold text-cp-cream bg-cp-dark px-2.5 py-1 rounded-lg border border-cp-gold/30">
                  ARS Final
                </span>
              </div>

              {/* Technical Specifications Grid */}
              <div className="bg-cp-dark-surface rounded-2xl p-4 border border-cp-dark-border space-y-3">
                <h4 className="text-xs font-bold text-cp-gold uppercase tracking-wider font-heading">
                  Ficha Técnica & Medidas Exactas
                </h4>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-cp-dark/60 p-2.5 rounded-xl border border-cp-dark-border/60">
                    <span className="text-gray-400 block text-[11px]">Talle de Prenda:</span>
                    <span className="text-white font-mono font-bold text-sm">{product.size}</span>
                  </div>

                  <div className="bg-cp-dark/60 p-2.5 rounded-xl border border-cp-dark-border/60">
                    <span className="text-gray-400 block text-[11px]">Estado / Condición:</span>
                    <span className="text-emerald-400 font-semibold">{product.condition}</span>
                  </div>

                  {product.measurements.chestWidthCm ? (
                    <div className="bg-cp-dark/60 p-2.5 rounded-xl border border-cp-dark-border/60">
                      <span className="text-gray-400 block text-[11px]">Ancho Pecho (Sisa a Sisa):</span>
                      <span className="text-white font-mono font-bold text-sm">
                        {product.measurements.chestWidthCm} cm
                      </span>
                    </div>
                  ) : null}

                  {product.measurements.totalLengthCm ? (
                    <div className="bg-cp-dark/60 p-2.5 rounded-xl border border-cp-dark-border/60">
                      <span className="text-gray-400 block text-[11px]">Largo Total (Hombro a Base):</span>
                      <span className="text-white font-mono font-bold text-sm">
                        {product.measurements.totalLengthCm} cm
                      </span>
                    </div>
                  ) : null}

                  {product.measurements.footwearAr ? (
                    <div className="bg-cp-dark/60 p-2.5 rounded-xl border border-cp-dark-border/60 col-span-2">
                      <span className="text-gray-400 block text-[11px]">Calzado Talle & Plantilla:</span>
                      <span className="text-white font-mono font-bold text-sm">
                        {product.measurements.footwearAr} • {product.measurements.footwearUs} • Plantilla {product.measurements.footwearCm} cm
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Highlights Chips */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-gray-300 uppercase tracking-wider block">
                  Detalles Exclusivos:
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.highlights.map((hl, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-lg bg-cp-royal/30 border border-cp-gold/40 text-cp-cream text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3 h-3 text-cp-gold" />
                      <span>{hl}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div className="text-xs sm:text-sm text-gray-300 leading-relaxed font-sans space-y-2">
                <p>{product.description}</p>
              </div>

              {/* 1 of 1 Warning Notice */}
              <div className="p-3 bg-amber-950/30 border border-amber-500/40 rounded-xl flex items-center gap-2 text-xs text-amber-200">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Ejemplar único 1 de 1.</strong> Una vez que alguien abona o seña esta prenda, se da de baja automáticamente del inventario.
                </span>
              </div>

            </div>

            {/* Action Buttons */}
            <div className="space-y-3 pt-4 border-t border-cp-dark-border">
              
              {isAvailable ? (
                <>
                  <button
                    onClick={handleAddToCart}
                    disabled={inCart}
                    className={`w-full py-3.5 px-6 rounded-xl font-heading font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-street-gold transition-all ${
                      inCart
                        ? 'bg-emerald-800 text-white cursor-default'
                        : 'bg-gradient-to-r from-cp-gold to-cp-orange hover:from-cp-orange hover:to-cp-gold text-cp-dark hover:scale-101 active:scale-98'
                    }`}
                  >
                    {inCart ? (
                      <>
                        <Check className="w-5 h-5" />
                        <span>Prenda en tu Carrito (Listo para Pedir)</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-5 h-5" />
                        <span>Agregar al Carrito de Pilchas</span>
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handleWhatsAppBuy}
                      className="py-3 px-4 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-sm"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-400" />
                      <span>Comprar por WhatsApp</span>
                    </button>

                    <button
                      onClick={handleWhatsAppReserve}
                      className="py-3 px-4 rounded-xl bg-cp-dark-surface hover:bg-cp-royal border border-cp-gold/40 text-cp-cream text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-sm"
                    >
                      <BookmarkCheck className="w-4 h-4 text-cp-gold" />
                      <span>Reservar 24h (Seña 50%)</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-4 bg-rose-950/40 border border-rose-500/50 rounded-2xl text-center space-y-2">
                  <span className="font-varsity text-2xl text-rose-400 tracking-wider block">
                    PRENDA SOLD OUT / NO DISPONIBLE
                  </span>
                  <p className="text-xs text-gray-300">
                    Esta prenda ya tiene dueño. Podés escribirnos por WhatsApp para encargos o avisos de drops similares.
                  </p>
                  <button
                    onClick={handleWhatsAppBuy}
                    className="mt-2 py-2 px-4 rounded-xl bg-cp-dark border border-gray-700 hover:border-cp-gold text-xs text-gray-200 inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Consultar por prendas similares</span>
                  </button>
                </div>
              )}

              {/* Guarantees */}
              <div className="pt-2 flex items-center justify-center gap-4 text-[11px] text-gray-400">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Originalidad 100%
                </span>
                <span>•</span>
                <span>Despacho Inmediato</span>
                <span>•</span>
                <span>Olavarría & Todo el País</span>
              </div>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
};
