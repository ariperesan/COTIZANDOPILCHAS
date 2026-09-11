import React, { createContext, useContext, useEffect, useState } from 'react';
import { Product, ProductStatus } from '../types/product';
import { OrderRecord } from '../types/cart';
import { BannerSlide } from '../types/promo';
import {
  initializeDatabase,
  dbAddProduct,
  dbUpdateProduct,
  dbUpdateProductStatus,
  dbDeleteProduct,
  dbGetAllBanners,
  dbSaveBanner,
  dbDeleteBanner,
  dbGetAllOrders,
  dbDeleteOrder,
  exportCatalogAsJson,
  importCatalogFromJson,
  resetCatalogToDefault,
} from '../db/dexieDb';

interface InventoryContextType {
  products: Product[];
  banners: BannerSlide[];
  orders: OrderRecord[];
  loading: boolean;
  addProduct: (product: Product) => Promise<void>;
  updateProduct: (product: Product) => Promise<void>;
  updateStatus: (id: string, status: ProductStatus) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  refreshProducts: () => Promise<void>;
  saveBanner: (banner: BannerSlide) => Promise<void>;
  deleteBanner: (id: string) => Promise<void>;
  refreshBanners: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  exportCatalog: () => Promise<string>;
  importCatalog: (jsonStr: string) => Promise<number>;
  resetCatalog: () => Promise<void>;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<BannerSlide[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshProducts = async () => {
    try {
      const data = await initializeDatabase();
      setProducts(data.products);
      setBanners(data.banners);
      const dbOrders = await dbGetAllOrders();
      setOrders(dbOrders);
    } catch (err) {
      console.error('Error refreshing database:', err);
    } finally {
      setLoading(false);
    }
  };

  const refreshBanners = async () => {
    const list = await dbGetAllBanners();
    setBanners(list);
  };

  const refreshOrders = async () => {
    const list = await dbGetAllOrders();
    setOrders(list);
  };

  useEffect(() => {
    refreshProducts();
  }, []);

  const addProduct = async (product: Product) => {
    await dbAddProduct(product);
    await refreshProducts();
  };

  const updateProduct = async (product: Product) => {
    await dbUpdateProduct(product);
    await refreshProducts();
  };

  const updateStatus = async (id: string, status: ProductStatus) => {
    await dbUpdateProductStatus(id, status);
    setProducts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status, updatedAt: new Date().toISOString() } : item))
    );
  };

  const deleteProduct = async (id: string) => {
    await dbDeleteProduct(id);
    setProducts((prev) => prev.filter((item) => item.id !== id));
  };

  const saveBanner = async (banner: BannerSlide) => {
    await dbSaveBanner(banner);
    await refreshBanners();
  };

  const deleteBanner = async (id: string) => {
    await dbDeleteBanner(id);
    await refreshBanners();
  };

  const deleteOrder = async (id: string) => {
    await dbDeleteOrder(id);
    await refreshOrders();
  };

  const exportCatalog = async () => {
    return await exportCatalogAsJson();
  };

  const importCatalog = async (jsonStr: string) => {
    const count = await importCatalogFromJson(jsonStr);
    await refreshProducts();
    return count;
  };

  const resetCatalog = async () => {
    await resetCatalogToDefault();
    await refreshProducts();
  };

  return (
    <InventoryContext.Provider
      value={{
        products,
        banners,
        orders,
        loading,
        addProduct,
        updateProduct,
        updateStatus,
        deleteProduct,
        refreshProducts,
        saveBanner,
        deleteBanner,
        refreshBanners,
        refreshOrders,
        deleteOrder,
        exportCatalog,
        importCatalog,
        resetCatalog,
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
