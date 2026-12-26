import React from 'react';
import { Menu, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';

interface NavbarProps {
  onOpenMenu: () => void;
  onHome: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenMenu, onHome }) => {
  const { cartCount, setIsCartOpen } = useCart();
  const chip = 'flex h-12 items-center gap-2 bg-night px-4 font-bold text-white transition-colors hover:bg-mango hover:text-night';
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between p-3 md:p-4 [&>*]:pointer-events-auto">
      <button type="button" onClick={onOpenMenu} className={chip} aria-haspopup="dialog">
        <Menu className="h-5 w-5" /> Menú
      </button>
      <button type="button" onClick={onHome} aria-label="Cotizando Pilchas, volver al inicio" className="absolute left-1/2 top-1.5 -translate-x-1/2">
        <img src="/assets/cutouts/logotipo.webp" alt="" width={1000} height={619} className="h-14 w-auto md:h-[4.6rem]" />
      </button>
      <button type="button" onClick={() => setIsCartOpen(true)} className={chip} aria-haspopup="dialog" aria-label={`Carrito, ${cartCount} ${cartCount === 1 ? 'prenda' : 'prendas'}`}>
        <ShoppingBag className="h-5 w-5" />
        <span className="hidden sm:inline">Carrito</span>
        {cartCount > 0 && <span className="grid h-6 min-w-6 place-items-center bg-mango px-1.5 text-sm font-extrabold text-night">{cartCount}</span>}
      </button>
    </header>
  );
};
