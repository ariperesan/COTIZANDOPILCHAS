import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navbar } from './components/layout/Navbar';
import { MenuDrawer } from './components/layout/MenuDrawer';
import { Footer } from './components/layout/Footer';
import { Hero } from './components/store/Hero';
import { BrandWall } from './components/store/BrandWall';
import { TeamRafters } from './components/store/TeamRafters';
import { Catalog, type SortBy } from './components/store/Catalog';
import { Manifesto } from './components/store/Manifesto';
import { ProductModal } from './components/store/ProductModal';
import { CartDrawer } from './components/cart/CartDrawer';
import { CheckoutModal } from './components/cart/CheckoutModal';
import { AdminLoginModal } from './components/admin/AdminLoginModal';
import { InventoryDashboard } from './components/admin/InventoryDashboard';
import { Toast } from './components/ui/Toast';
import { useInventory } from './context/InventoryContext';
import { useCart } from './context/CartContext';
import { useAuth } from './context/AuthContext';
import { Product, ProductCategory } from './types/product';
import { matchesSearch } from './lib/catalog';
import { scrollToId, scrollToY, startSmoothScroll } from './lib/scroll';

/** Prenda que abre la portada: la que tiene el modelo 3D. */
const HERO_SKU = 'CP-MUSC-001';

export const App: React.FC = () => {
  const { products, banners, loading, failed, refreshProducts } = useInventory();
  const { cart, addToCart } = useCart();
  const { isAdminLoggedIn } = useAuth();

  const [currentView, setCurrentView] = useState<'store' | 'admin'>('store');
  const [category, setCategory] = useState<ProductCategory | 'TODAS'>('TODAS');
  const [size, setSize] = useState('TODOS');
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [sortBy, setSortBy] = useState<SortBy>('featured');
  const [query, setQuery] = useState('');

  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const inAdmin = currentView === 'admin' && isAdminLoggedIn;

  useEffect(() => (inAdmin ? undefined : startSmoothScroll()), [inAdmin]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [inAdmin]);

  // Enlace directo a una prenda: /?prenda=SKU
  useEffect(() => {
    if (loading) return;
    const sku = new URLSearchParams(window.location.search).get('prenda');
    const found = sku && products.find((p) => p.sku === sku);
    if (found) setSelectedProduct(found);
    // Solo al terminar la primera carga.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);
  const openProduct = useCallback((p: Product | null) => {
    setSelectedProduct(p);
    window.history.replaceState(null, '', p ? `/?prenda=${encodeURIComponent(p.sku)}` : '/');
  }, []);

  const counts = useMemo(() => {
    const available = products.filter((p) => p.status === 'disponible');
    const c: Record<string, number> = { TODAS: available.length };
    available.forEach((p) => (c[p.category] = (c[p.category] || 0) + 1));
    return c;
  }, [products]);
  const sizes = useMemo(() => Array.from(new Set(products.map((p) => p.size).filter(Boolean))), [products]);
  const activeBanners = useMemo(() => banners.filter((b) => b.active), [banners]);

  const items = useMemo(
    () =>
      products
        .filter(
          (p) =>
            (category === 'TODAS' || p.category === category) &&
            (size === 'TODOS' || p.size === size) &&
            (!onlyAvailable || p.status === 'disponible') &&
            matchesSearch(p, query)
        )
        .sort((a, b) => {
          if (sortBy === 'price_asc') return a.priceArs - b.priceArs;
          if (sortBy === 'price_desc') return b.priceArs - a.priceArs;
          if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          return Number(!!b.featured) - Number(!!a.featured);
        }),
    [products, category, size, onlyAvailable, query, sortBy]
  );

  const reset = () => {
    setCategory('TODAS');
    setSize('TODOS');
    setQuery('');
  };
  const go = (id: string) => {
    setMenuOpen(false);
    requestAnimationFrame(() => scrollToId(id));
  };
  const pickSearch = (q: string) => {
    reset();
    setQuery(q);
    go('catalogo-lista');
  };
  const pickCategory = (c: ProductCategory | 'TODAS') => {
    reset();
    setCategory(c);
    go('catalogo-lista');
  };
  const add = (p: Product) => {
    const res = addToCart(p);
    if (res.success) openProduct(null);
    setToast(res.message);
  };
  const isInCart = (id: string) => cart.some((i) => i.product.id === id);
  const openAdmin = () => (isAdminLoggedIn ? setCurrentView('admin') : setAdminLoginOpen(true));

  if (inAdmin) {
    return (
      <>
        <InventoryDashboard
          onClose={() => setCurrentView('store')}
          onSelectProduct={(p) => {
            openProduct(p);
            setCurrentView('store');
          }}
          onShowToast={setToast}
        />
        <Toast message={toast} onClose={clearToast} />
      </>
    );
  }

  const heroProduct = products.find((p) => p.sku === HERO_SKU);

  return (
    <>
      <Navbar onOpenMenu={() => setMenuOpen(true)} onHome={() => { reset(); scrollToY(0); }} />
      <main>
        <Hero product={heroProduct} inCart={!!heroProduct && isInCart(heroProduct.id)} onOpenProduct={openProduct} onAdd={add} />
        <BrandWall products={products} onPick={pickSearch} />
        <TeamRafters products={products} onPick={pickSearch} />
        <Catalog
          loading={loading}
          failed={failed}
          onRetry={refreshProducts}
          items={items}
          sizes={sizes}
          banners={activeBanners}
          category={category}
          setCategory={setCategory}
          size={size}
          setSize={setSize}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onlyAvailable={onlyAvailable}
          setOnlyAvailable={setOnlyAvailable}
          query={query}
          setQuery={setQuery}
          onReset={reset}
          isInCart={isInCart}
          onOpen={openProduct}
          onAdd={add}
        />
        <Manifesto />
      </main>
      <Footer onOpenAdmin={openAdmin} />

      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} counts={counts} onCategory={pickCategory} onGo={go} />
      <ProductModal product={selectedProduct} onClose={() => openProduct(null)} onAdd={add} onShowToast={setToast} />
      <CartDrawer onOpenCheckout={() => setCheckoutOpen(true)} onSelectProduct={openProduct} onBrowse={() => go('catalogo')} />
      <CheckoutModal isOpen={checkoutOpen} onClose={() => setCheckoutOpen(false)} onShowToast={setToast} />
      <AdminLoginModal
        isOpen={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onSuccess={() => {
          setAdminLoginOpen(false);
          setCurrentView('admin');
        }}
        onShowToast={setToast}
      />
      <Toast message={toast} onClose={clearToast} />
    </>
  );
};
