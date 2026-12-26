import React from 'react';
import { useCart } from '../../context/CartContext';
import { Product } from '../../types/product';
import { formatPriceArs } from '../../utils/formatters';
import { CloseButton, Overlay } from '../ui/Overlay';

interface CartDrawerProps {
  onOpenCheckout: () => void;
  onSelectProduct: (product: Product) => void;
  onBrowse: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onOpenCheckout, onSelectProduct, onBrowse }) => {
  const { cart, removeFromCart, clearCart, isCartOpen, setIsCartOpen, cartTotal } = useCart();
  const close = () => setIsCartOpen(false);

  return (
    <Overlay open={isCartOpen} onClose={close} label="Carrito" from="right" className="flex w-full max-w-lg flex-col">
      <div className="flex items-center justify-between bg-court p-3 pl-6 text-white md:p-4 md:pl-8">
        <h2 className="shout text-5xl text-mango">Tu carrito</h2>
        <CloseButton onClick={close} />
      </div>

      {cart.length === 0 ? (
        <div className="flex flex-1 flex-col items-start justify-center gap-5 px-6 md:px-8">
          <p className="shout text-6xl text-court">Todavía está vacío</p>
          <p className="text-lg">Cada prenda es única: si te gusta una, no la dejes pasar.</p>
          <button type="button" className="btn" onClick={() => { close(); onBrowse(); }}>Ver las pilchas</button>
        </div>
      ) : (
        <>
          <ul className="flex-1 px-6 md:px-8">
            {cart.map(({ product }) => (
              <li key={product.id} className="flex gap-4 border-b-2 border-night/15 py-5">
                <button type="button" aria-label={`Ver ${product.title}`} onClick={() => { close(); onSelectProduct(product); }} className="shrink-0">
                  <img src={product.images[0] || '/assets/cutouts/isotipo.webp'} alt="" className="h-32 w-24 object-cover" />
                </button>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="font-bold leading-snug">{product.title}</p>
                  <p className="mt-1">{product.category === 'PERFUMES' ? product.size : `Talle ${product.size}`}</p>
                  <div className="mt-auto flex items-end justify-between">
                    <span className="shout text-3xl text-court">{formatPriceArs(product.priceArs)}</span>
                    <button type="button" onClick={() => removeFromCart(product.id)} aria-label={`Quitar ${product.title}`} className="py-1 font-semibold underline underline-offset-4 hover:text-flame">Quitar</button>
                  </div>
                </div>
              </li>
            ))}
            <li className="py-4"><button type="button" onClick={clearCart} className="py-1 font-semibold underline underline-offset-4 hover:text-flame">Vaciar carrito</button></li>
          </ul>
          <div className="sticky bottom-0 bg-cream px-6 py-5 md:px-8">
            <div className="flex items-baseline justify-between">
              <span className="text-lg font-bold">Total</span>
              <span className="shout text-5xl">{formatPriceArs(cartTotal)}</span>
            </div>
            <p className="mt-1">El envío se coordina por WhatsApp. Retirar en Olavarría es gratis.</p>
            <button type="button" className="btn mt-4 w-[calc(100%-1rem)] !mx-2 !min-h-[3.4rem]" onClick={() => { close(); onOpenCheckout(); }}>Hacer el pedido</button>
          </div>
        </>
      )}
    </Overlay>
  );
};
