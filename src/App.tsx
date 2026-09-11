import React, { useState, useMemo } from 'react';
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Navbar } from './components/layout/Navbar';
import { CategorySidebarDrawer } from './components/layout/CategorySidebarDrawer';
import { BannerHero } from './components/store/BannerHero';
import { FilterBar } from './components/store/FilterBar';
import { ProductCard } from './components/store/ProductCard';
import { ProductModal } from './components/store/ProductModal';
import { CartDrawer } from './components/cart/CartDrawer';
import { CheckoutModal } from './components/cart/CheckoutModal';
import { ShippingLabelModal } from './components/cart/ShippingLabelModal';
import { AdminLoginModal } from './components/admin/AdminLoginModal';
import { InventoryDashboard } from './components/admin/InventoryDashboard';
import { Footer } from './components/layout/Footer';
import { Toast } from './components/ui/Toast';

import { useInventory } from './context/InventoryContext';
import { useAuth } from './context/AuthContext';
import { Product, ProductCategory } from './types/product';
import { OrderRecord } from './types/cart';
import { MessageCircle, AlertCircle } from 'lucide-react';
import { InstagramIcon } from './components/ui/Icons';
import { OFFICIAL_WHATSAPP_PHONE, OFFICIAL_INSTAGRAM } from './utils/whatsapp';

export const App: React.FC = () => {
  const { products, loading } = useInventory();
  const { isAdminLoggedIn } = useAuth();

  // Navigation & View states
  const [currentView, setCurrentView] = useState<'store' | 'admin'>('store');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'TODAS'>('TODAS');
  const [selectedSize, setSelectedSize] = useState<string>('TODOS');
  const [selectedBrand, setSelectedBrand] = useState<string>('TODAS');
  const [showOnlyAvailable, setShowOnlyAvailable] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'newest'>('featured');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals & Drawers
  const [isCategoriesDrawerOpen, setIsCategoriesDrawerOpen] = useState<boolean>(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [orderForShippingLabel, setOrderForShippingLabel] = useState<OrderRecord | null>(null);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  // Distinct brands from products
  const availableBrands = useMemo(() => {
    const brands = new Set(products.map((p) => p.brand).filter(Boolean));
    return Array.from(brands);
  }, [products]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { TODAS: products.length };
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    return products
      .filter((item) => {
        if (selectedCategory !== 'TODAS' && item.category !== selectedCategory) {
          return false;
        }
        if (selectedSize !== 'TODOS' && item.size !== selectedSize) {
          return false;
        }
        if (selectedBrand !== 'TODAS' && item.brand !== selectedBrand) {
          return false;
        }
        if (showOnlyAvailable && item.status !== 'disponible') {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchBrand = item.brand.toLowerCase().includes(q);
          const matchCategory = item.category.toLowerCase().includes(q);
          const matchSku = item.sku.toLowerCase().includes(q);
          const matchDesc = item.description.toLowerCase().includes(q);
          if (!matchTitle && !matchBrand && !matchCategory && !matchSku && !matchDesc) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.priceArs - b.priceArs;
        if (sortBy === 'price_desc') return b.priceArs - a.priceArs;
        if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return 0;
      });
  }, [products, selectedCategory, selectedSize, selectedBrand, showOnlyAvailable, searchQuery, sortBy]);

  const handleOpenAdmin = () => {
    if (isAdminLoggedIn) {
      setCurrentView('admin');
    } else {
      setIsAdminLoginOpen(true);
    }
  };

  const handleExploreDrop = () => {
    const el = document.getElementById('catalogo-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat as ProductCategory | 'TODAS');
    handleExploreDrop();
  };

  const handleResetHome = () => {
    setSelectedCategory('TODAS');
    setSelectedSize('TODOS');
    setSelectedBrand('TODAS');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentView === 'admin' && isAdminLoggedIn) {
    return (
      <InventoryDashboard
        onClose={() => setCurrentView('store')}
        onSelectProduct={(product) => {
          setSelectedProduct(product);
          setCurrentView('store');
        }}
        onShowToast={showToast}
      />
    );
  }

  return (
    <div className="min-h-screen bg-cp-dark text-white flex flex-col selection:bg-cp-gold selection:text-cp-dark">
      
      {/* Top Ticker Marquee */}
      <AnnouncementBar />

      {/* Main Sticky Navbar (Left Categories Button | Center Isotype Only | Right Comfortable Search & Cart) */}
      <Navbar
        onOpenAdmin={handleOpenAdmin}
        onOpenCategoriesDrawer={() => setIsCategoriesDrawerOpen(true)}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onResetHome={handleResetHome}
        selectedCategoryName={selectedCategory === 'TODAS' ? 'Todas las Pilchas' : selectedCategory}
      />

      {/* Flyout Left Sidebar Categories Drawer */}
      <CategorySidebarDrawer
        isOpen={isCategoriesDrawerOpen}
        onClose={() => setIsCategoriesDrawerOpen(false)}
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          handleExploreDrop();
        }}
        selectedSize={selectedSize}
        onSelectSize={(sz) => {
          setSelectedSize(sz);
          handleExploreDrop();
        }}
        showOnlyAvailable={showOnlyAvailable}
        onToggleOnlyAvailable={setShowOnlyAvailable}
        categoryCounts={categoryCounts}
      />

      {/* Hero Banner with Official Logotype Lettering & Promo Carousel */}
      <BannerHero
        onExploreDrop={handleExploreDrop}
        onSelectCategory={handleSelectCategory}
        onOpenCategoriesDrawer={() => setIsCategoriesDrawerOpen(true)}
      />

      {/* Secondary Fast Filter Bar */}
      <div id="catalogo-section">
        <FilterBar
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          selectedSize={selectedSize}
          onSelectSize={setSelectedSize}
          selectedBrand={selectedBrand}
          onSelectBrand={setSelectedBrand}
          showOnlyAvailable={showOnlyAvailable}
          onToggleOnlyAvailable={setShowOnlyAvailable}
          sortBy={sortBy}
          onSelectSortBy={setSortBy}
          availableBrands={availableBrands}
          totalResults={filteredProducts.length}
        />
      </div>

      {/* Store Product Grid Section */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full">
        
        {/* Active Filters Bar */}
        {(selectedCategory !== 'TODAS' || selectedSize !== 'TODOS' || selectedBrand !== 'TODAS' || searchQuery) && (
          <div className="mb-6 flex items-center justify-between bg-cp-dark-card px-4 py-2.5 rounded-2xl border border-cp-dark-border text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-gray-400">Filtros activos:</span>
              {selectedCategory !== 'TODAS' && (
                <span className="bg-cp-royal px-2.5 py-1 rounded-lg text-cp-cream font-bold">
                  {selectedCategory}
                </span>
              )}
              {selectedSize !== 'TODOS' && (
                <span className="bg-cp-royal px-2.5 py-1 rounded-lg text-cp-cream font-bold">
                  Talle: {selectedSize}
                </span>
              )}
              {selectedBrand !== 'TODAS' && (
                <span className="bg-cp-royal px-2.5 py-1 rounded-lg text-cp-cream font-bold">
                  {selectedBrand}
                </span>
              )}
              {searchQuery && (
                <span className="bg-cp-royal px-2.5 py-1 rounded-lg text-cp-cream font-bold">
                  "{searchQuery}"
                </span>
              )}
            </div>

            <button
              onClick={() => {
                setSelectedCategory('TODAS');
                setSelectedSize('TODOS');
                setSelectedBrand('TODAS');
                setSearchQuery('');
              }}
              className="text-cp-gold hover:text-white font-semibold transition-colors underline"
            >
              Limpiar filtros
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="py-24 text-center space-y-4">
            <div className="w-12 h-12 border-4 border-cp-gold border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-gray-400 font-mono">Cargando el pilchero exclusivo...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-cp-dark-card rounded-3xl border border-cp-dark-border p-8 max-w-lg mx-auto space-y-4">
            <AlertCircle className="w-12 h-12 text-cp-gold mx-auto" />
            <h3 className="font-heading font-bold text-xl text-white">
              No encontramos prendas con esos filtros
            </h3>
            <p className="text-xs text-gray-400">
              Probá seleccionando otra categoría desde el menú lateral, o quitá el filtro de "Solo Disponibles".
            </p>
            <button
              onClick={() => {
                setSelectedCategory('TODAS');
                setSelectedSize('TODOS');
                setSelectedBrand('TODAS');
                setSearchQuery('');
                setShowOnlyAvailable(false);
              }}
              className="px-5 py-2.5 rounded-xl bg-cp-royal hover:bg-cp-blue border border-cp-gold/50 text-cp-cream text-xs font-heading font-bold uppercase tracking-wider"
            >
              Restablecer Filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={setSelectedProduct}
                onShowToast={showToast}
              />
            ))}
          </div>
        )}

        {/* Brand Culture & Guarantee Banner (from Flyer) */}
        <section className="mt-14 sm:mt-20 p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-cp-royal-deep via-cp-royal-dark to-cp-dark border-2 border-cp-gold/60 relative overflow-hidden shadow-2xl">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none hidden md:block">
            <img
              src="/assets/logos/LOGOGRAFFITY.jpg"
              alt="Background Graffiti"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <span className="font-varsity text-cp-gold text-2xl tracking-wider block">
                NO ES SOLO ROPA, ES TU IDENTIDAD.
              </span>
              <h2 className="font-heading font-black text-2xl sm:text-4xl text-white leading-tight">
                Piezas originales y vintage seleccionadas con criterio de coleccionista.
              </h2>
              <p className="text-sm text-gray-300 leading-relaxed max-w-2xl font-sans">
                No vendemos imitaciones ni ropa genérica con estampados que se cuartean en el primer lavado. En <strong>Cotizando Pilchas</strong> cada ítem cuenta una historia: bordados de alta densidad, telas de gramaje superior, cortes auténticos y estado de conservación inmaculado.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={`https://wa.me/${OFFICIAL_WHATSAPP_PHONE}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-heading font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Consultar por WhatsApp</span>
                </a>

                <a
                  href={`https://instagram.com/${OFFICIAL_INSTAGRAM.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 rounded-xl bg-purple-950/80 hover:bg-purple-900 border border-purple-500/50 text-purple-200 font-heading font-bold text-xs uppercase tracking-wider flex items-center gap-2"
                >
                  <InstagramIcon className="w-4 h-4 text-pink-400" />
                  <span>Seguinos en Instagram</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-4 flex justify-center">
              <img
                src="/assets/flyrs/FLYERGENAI.jpeg"
                alt="Flyer Oficial Cotizando Pilchas"
                className="w-52 sm:w-64 rounded-2xl border-2 border-cp-gold shadow-glow-gold hover:scale-105 transition-transform duration-300"
              />
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <Footer
        onOpenAdmin={handleOpenAdmin}
        onSelectCategory={handleSelectCategory}
      />

      {/* Modals & Overlays */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onShowToast={showToast}
      />

      <CartDrawer
        onOpenCheckout={() => setIsCheckoutOpen(true)}
        onSelectProduct={setSelectedProduct}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onShowToast={showToast}
        onOpenShippingLabel={(order) => setOrderForShippingLabel(order)}
      />

      {/* Shipping Label Print Modal */}
      <ShippingLabelModal
        order={orderForShippingLabel}
        isOpen={!!orderForShippingLabel}
        onClose={() => setOrderForShippingLabel(null)}
      />

      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onSuccess={() => {
          setIsAdminLoginOpen(false);
          setCurrentView('admin');
        }}
        onShowToast={showToast}
      />

      <Toast
        message={toastMessage}
        onClose={() => setToastMessage(null)}
      />

    </div>
  );
};
