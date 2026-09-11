import React from 'react';
import { ShoppingBag, Lock, ShieldCheck, Search, Menu, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatPriceArs } from '../../utils/formatters';

interface NavbarProps {
  onOpenAdmin: () => void;
  onOpenCategoriesDrawer: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onResetHome: () => void;
  selectedCategoryName: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAdmin,
  onOpenCategoriesDrawer,
  searchQuery,
  setSearchQuery,
  onResetHome,
  selectedCategoryName,
}) => {
  const { cartCount, cartTotal, setIsCartOpen } = useCart();
  const { isAdminLoggedIn } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-cp-dark/95 backdrop-blur-md border-b-2 border-cp-royal/60 shadow-xl">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-3">
          
          {/* LEFT: Button to open Left Categories Drawer */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCategoriesDrawer}
              className="flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl bg-cp-dark-card hover:bg-cp-royal/60 border border-cp-gold/60 text-cp-cream hover:text-cp-gold shadow-sm active:scale-95 transition-all group"
              title="Abrir menú de categorías"
            >
              <Menu className="w-5 h-5 text-cp-gold group-hover:rotate-90 transition-transform duration-200" />
              <div className="hidden sm:flex flex-col text-left leading-none">
                <span className="font-heading font-black text-xs uppercase tracking-wider text-white group-hover:text-cp-gold">
                  Categorías
                </span>
                <span className="text-[9px] font-mono text-gray-400 mt-0.5">
                  {selectedCategoryName || 'Todas'}
                </span>
              </div>
            </button>
          </div>

          {/* CENTER: ONLY THE DRAGON ISOTYPE (NO FONTS / NO TEXT) */}
          <div className="flex items-center justify-center">
            <button
              onClick={onResetHome}
              className="group focus:outline-none p-1 rounded-2xl transition-transform hover:scale-110 active:scale-95"
              title="Cotizando Pilchas - Inicio"
            >
              <img
                src="/assets/logos/ISOTIPO.jpeg"
                alt="Cotizando Pilchas Isotipo Dragón"
                className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-cp-gold shadow-glow-gold transition-all"
              />
            </button>
          </div>

          {/* RIGHT: Comfortable Search Input + Admin Lock + Cart */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Comfortable Visible Search Bar */}
            <div className="relative w-36 sm:w-56 md:w-72">
              <Search className="w-4 h-4 text-cp-gold absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar Jordan, buzo, talle..."
                className="w-full bg-cp-dark-card/90 hover:bg-cp-dark-card focus:bg-cp-dark border border-cp-dark-border focus:border-cp-gold rounded-xl pl-9 pr-8 py-2 sm:py-2.5 text-xs text-white placeholder-gray-400 focus:outline-none shadow-inner transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Admin Lock Button */}
            <button
              onClick={onOpenAdmin}
              className={`p-2 sm:p-2.5 rounded-xl border transition-all ${
                isAdminLoggedIn
                  ? 'bg-cp-gold/20 border-cp-gold text-cp-gold shadow-glow-gold'
                  : 'bg-cp-dark-card border-cp-dark-border text-cp-cream/70 hover:text-cp-gold hover:border-cp-gold/40'
              }`}
              title={isAdminLoggedIn ? 'Panel de Staff Activo' : 'Acceso Staff / Ventas'}
            >
              {isAdminLoggedIn ? <ShieldCheck className="w-4 h-4 text-cp-gold" /> : <Lock className="w-4 h-4" />}
            </button>

            {/* Cart Button */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-cp-royal to-cp-blue border border-cp-gold/60 text-white font-heading font-bold shadow-street-gold hover:shadow-glow-gold active:translate-y-0.5 transition-all group"
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-cp-gold group-hover:scale-110 transition-transform" />
              <div className="hidden sm:flex flex-col text-left leading-none">
                <span className="text-[9px] uppercase tracking-wider text-cp-cream font-medium">Carrito</span>
                <span className="text-xs sm:text-sm font-bold text-white">
                  {cartCount > 0 ? formatPriceArs(cartTotal) : 'Vacío'}
                </span>
              </div>
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-cp-orange text-white text-[10px] font-black rounded-full h-4 w-4 sm:h-5 sm:w-5 flex items-center justify-center border border-cp-dark shadow-md animate-bounce">
                  {cartCount}
                </span>
              )}
            </button>

          </div>

        </div>
      </div>
    </header>
  );
};
