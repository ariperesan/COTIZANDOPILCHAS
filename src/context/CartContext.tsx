import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product } from '../types/product';
import { CartItem } from '../types/cart';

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
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      console.error('Error saving cart to storage:', e);
    }
  }, [cart]);

  const addToCart = (product: Product): { success: boolean; message: string } => {
    if (product.status === 'vendido') {
      return { success: false, message: 'Esta prenda ya fue vendida (SOLD OUT).' };
    }
    if (product.status === 'reservado') {
      return { success: false, message: 'Esta prenda se encuentra reservada temporalmente.' };
    }

    const alreadyInCart = cart.some((item) => item.product.id === product.id);
    if (alreadyInCart) {
      return {
        success: false,
        message: '¡Esta prenda ya está en tu carrito! Al ser una pieza única 1 de 1, solo existe un ejemplar.',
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
