import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Product } from '../types/product';
import { CartItem } from '../types/cart';
import { useInventory } from './InventoryContext';

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product) => { success: boolean; message: string };
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  cartCount: number;
  cartTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'cp_cart_items_v1';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { products, loading } = useInventory();
  const [saved, setCart] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  // Precio y estado siempre salen del stock actual, no de lo guardado al agregar.
  const cart = useMemo(
    () => saved.map((i) => ({ ...i, product: products.find((p) => p.id === i.product.id) ?? i.product })),
    [saved, products]
  );

  // Lo que otra persona ya reservó, o se sacó de la tienda, sale solo del carrito.
  useEffect(() => {
    if (loading || products.length === 0) return;
    const free = new Set(products.filter((p) => p.status === 'disponible' && p.priceArs > 0).map((p) => p.id));
    setCart((prev) => (prev.every((i) => free.has(i.product.id)) ? prev : prev.filter((i) => free.has(i.product.id))));
  }, [products, loading]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(saved));
    } catch (e) {
      console.error('Error saving cart to storage:', e);
    }
  }, [saved]);

  const addToCart = (product: Product): { success: boolean; message: string } => {
    if (product.status === 'vendido') {
      return { success: false, message: 'Esto ya se vendió.' };
    }
    if (product.status === 'reservado') {
      return { success: false, message: 'Esto está reservado por ahora.' };
    }

    if (product.priceArs <= 0) {
      return { success: false, message: 'Este producto todavía no tiene precio. Consultalo por WhatsApp.' };
    }

    const alreadyInCart = cart.some((item) => item.product.id === product.id);
    if (alreadyInCart) {
      return {
        success: false,
        message: 'Ya está en tu carrito. Hay una sola unidad.',
      };
    }

    setCart((prev) => [...prev, { product, addedAt: new Date().toISOString() }]);
    setIsCartOpen(true);
    return { success: true, message: '¡Agregado al carrito!' };
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.length;
  const cartTotal = cart.reduce((acc, item) => acc + item.product.priceArs, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        cartCount,
        cartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
