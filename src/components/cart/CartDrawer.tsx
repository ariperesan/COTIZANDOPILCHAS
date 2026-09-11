import React from 'react';
import { X, Trash2, ShoppingBag, ArrowRight, ShieldCheck, Flame, MessageCircle } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatPriceArs } from '../../utils/formatters';

interface CartDrawerProps {
  onOpenCheckout: () => void;
  onSelectProduct: (product: any) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onOpenCheckout, onSelectProduct }) => {
  const { cart, removeFromCart, clearCart, isCartOpen, setIsCartOpen, cartTotal, cartCount } = useCart();

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fadeIn">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Slide Drawer Panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-cp-dark-card border-l-2 border-cp-royal shadow-2xl flex flex-col justify-between">
          
          {/* Drawer Header */}
          <div className="p-5 sm:p-6 bg-cp-dark-surface border-b border-cp-dark-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-cp-royal/50 border border-cp-gold/40 text-cp-gold">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-varsity text-2xl text-white tracking-wider">
                  TU PILCHERO ({cartCount})
                </h3>
                <p className="text-[11px] text-cp-gold-light uppercase font-semibold font-mono">
                  Piezas Únicas 1 de 1 Reservadas
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 rounded-xl bg-cp-dark hover:bg-cp-royal text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-grow overflow-y-auto p-5 sm:p-6 space-y-4">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-16">
                <div className="w-20 h-20 rounded-2xl bg-cp-dark-surface border border-cp-dark-border flex items-center justify-center text-gray-600">
                  <ShoppingBag className="w-10 h-10 text-cp-gold/40" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-heading font-bold text-lg text-white">Tu carrito está vacío</h4>
                  <p className="text-xs text-gray-400 max-w-xs">
                    Navegá por nuestra colección de musculosas, buzos y camisetas antes de que se agoten.
                  </p>
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="mt-2 px-5 py-2.5 rounded-xl bg-cp-royal hover:bg-cp-blue border border-cp-gold/40 text-cp-cream font-heading font-bold text-xs uppercase tracking-wider"
                >
                  Ver Catálogo Disponible
                </button>
              </div>
            ) : (
              <>
                {/* 1 of 1 Alert */}
                <div className="p-3 bg-cp-royal-dark/60 border border-cp-gold/40 rounded-xl flex items-center gap-2.5 text-xs text-cp-cream">
                  <Flame className="w-4 h-4 text-cp-orange shrink-0" />
                  <span>
                    <strong>Recordá:</strong> Cada prenda es única en talle y modelo. Al avanzar al pedido, se asegura tu reserva.
                  </span>
                </div>

                <div className="space-y-3">
                  {cart.map(({ product }) => (
                    <div
                      key={product.id}
                      className="p-3 bg-cp-dark-surface rounded-2xl border border-cp-dark-border hover:border-cp-gold/40 transition-all flex gap-3 group relative"
                    >
                      {/* Product Thumbnail */}
                      <img
                        src={product.images[0] || '/assets/logos/ISOTIPO.jpeg'}
                        alt={product.title}
                        onClick={() => {
                          onSelectProduct(product);
                          setIsCartOpen(false);
                        }}
                        className="w-20 h-24 object-cover rounded-xl bg-black/40 border border-cp-dark-border shrink-0 cursor-pointer group-hover:opacity-90"
                      />

                      {/* Product Info */}
                      <div className="flex flex-col justify-between flex-grow min-w-0">
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-bold text-cp-gold uppercase tracking-wider">
                              {product.brand}
                            </span>
                            <span className="text-[10px] font-mono text-gray-400">
                              Talle: <strong className="text-white">{product.size}</strong>
                            </span>
                          </div>

                          <h4
                            onClick={() => {
                              onSelectProduct(product);
                              setIsCartOpen(false);
                            }}
                            className="font-heading font-bold text-xs text-white hover:text-cp-gold transition-colors line-clamp-1 cursor-pointer mt-0.5"
                          >
                            {product.title}
                          </h4>

                          <p className="text-[10px] text-emerald-400 font-mono mt-0.5">
                            {product.condition}
                          </p>
                        </div>

                        {/* Price & Remove */}
                        <div className="flex items-center justify-between pt-2 border-t border-cp-dark-border/60">
                          <span className="font-varsity text-xl text-white tracking-wider">
                            {formatPriceArs(product.priceArs)}
                          </span>

                          <button
                            onClick={() => removeFromCart(product.id)}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                            title="Quitar prenda"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={clearCart}
                    className="text-[11px] text-gray-500 hover:text-rose-400 transition-colors"
                  >
                    Vaciar Carrito
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Drawer Footer / Checkout Actions */}
          {cart.length > 0 && (
            <div className="p-5 sm:p-6 bg-cp-dark-surface border-t border-cp-dark-border space-y-4">
              
              {/* Total Breakdown */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>Subtotal ({cartCount} {cartCount === 1 ? 'prenda' : 'prendas'}):</span>
                  <span className="font-mono text-white">{formatPriceArs(cartTotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>Envío:</span>
                  <span className="text-emerald-400 font-semibold">A convenir / Retiro en Olavarría</span>
                </div>
                <div className="pt-2 border-t border-cp-dark-border flex items-baseline justify-between">
                  <span className="font-heading font-bold text-sm text-white uppercase">Total Pedido:</span>
                  <span className="font-varsity text-3xl text-cp-gold tracking-wider">
                    {formatPriceArs(cartTotal)}
                  </span>
                </div>
              </div>

              {/* Checkout CTA */}
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  onOpenCheckout();
                }}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-cp-gold to-cp-orange hover:from-cp-orange hover:to-cp-gold text-cp-dark font-heading font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-street-gold hover:shadow-glow-gold active:scale-98 transition-all duration-200"
              >
                <span>Finalizar Pedido / Reservar</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-gray-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Coordinación directa por WhatsApp oficial</span>
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
};
