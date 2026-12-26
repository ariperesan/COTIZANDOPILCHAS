import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Product, ProductStatus } from '../types/product';
import { OrderRecord } from '../types/cart';
import { BannerSlide } from '../types/promo';
import * as store from '../db/store';
import { useAuth } from './AuthContext';

interface InventoryContextType {
  products: Product[];
  banners: BannerSlide[];
  orders: OrderRecord[];
  loading: boolean;
  /** No se pudo leer el stock y no hay nada para mostrar. */
  failed: boolean;
  addProduct: (product: Product) => Promise<void>;
  updateProduct: (product: Product, statusChanged: boolean) => Promise<void>;
  updateStatus: (id: string, status: ProductStatus) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  refreshProducts: () => Promise<void>;
  saveBanner: (banner: BannerSlide) => Promise<void>;
  deleteBanner: (id: string) => Promise<void>;
  updateOrderStatus: (id: string, status: OrderRecord['status']) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  exportCatalog: () => Promise<string>;
  importCatalog: (jsonStr: string) => Promise<number>;
  resetCatalog: () => Promise<void>;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdminLoggedIn } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<BannerSlide[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const refreshProducts = useCallback(async () => {
    try {
      setProducts(await store.getProducts());
      setFailed(false);
    } catch (err) {
      console.error('No se pudo leer el stock:', err);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);
  const refreshBanners = useCallback(() => store.getBanners().then(setBanners).catch((e) => console.error('No se pudieron leer las promos:', e)), []);
  const refreshOrders = useCallback(() => store.getOrders().then(setOrders).catch((e) => console.error('No se pudieron leer los pedidos:', e)), []);

  // Stock en vivo, y una relectura al volver a la pestaña por si se cortó la conexión.
  useEffect(() => {
    refreshProducts();
    const stop = store.watch('stock', 'products', refreshProducts);
    const onVisible = () => document.visibilityState === 'visible' && refreshProducts();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshProducts]);

  // Con sesión del equipo también se ven las promos apagadas y los pedidos.
  useEffect(() => {
    refreshBanners();
    if (!isAdminLoggedIn) {
      setOrders([]);
      return;
    }
    refreshOrders();
    return store.watch('pedidos', 'orders', refreshOrders);
  }, [isAdminLoggedIn, refreshBanners, refreshOrders]);

  const then = async (change: Promise<unknown>, ...refresh: (() => Promise<void>)[]) => {
    await change;
    await Promise.all(refresh.map((r) => r()));
  };

  const importCatalog = async (json: string) => {
    try {
      return await store.importCatalogFromJson(json);
    } finally {
      await Promise.all([refreshProducts(), refreshBanners(), refreshOrders()]);
    }
  };

  return (
    <InventoryContext.Provider
      value={{
        products,
        banners,
        orders,
        loading,
        failed: failed && products.length === 0,
        addProduct: (p) => then(store.addProduct(p), refreshProducts),
        updateProduct: (p, statusChanged) => then(store.updateProduct(p, statusChanged), refreshProducts),
        updateStatus: (id, status) => then(store.updateProductStatus(id, status), refreshProducts),
        deleteProduct: (id) => then(store.deleteProduct(id), refreshProducts),
        refreshProducts,
        saveBanner: (b) => then(store.saveBanner(b), refreshBanners),
        deleteBanner: (id) => then(store.deleteBanner(id), refreshBanners),
        updateOrderStatus: (id, status) => then(store.updateOrderStatus(id, status), refreshOrders),
        deleteOrder: (id) => then(store.deleteOrder(id), refreshOrders),
        exportCatalog: store.exportCatalogAsJson,
        importCatalog,
        resetCatalog: () => then(store.resetCatalogToDefault(), refreshProducts, refreshBanners),
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
};

export function useInventory() {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
}
