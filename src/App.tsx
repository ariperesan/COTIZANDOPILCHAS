import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Navbar } from './components/layout/Navbar';
import { MenuDrawer } from './components/layout/MenuDrawer';
import { Footer } from './components/layout/Footer';
import { WorldSwitch } from './components/layout/WorldSwitch';
import { SkateHero } from './components/store/SkateHero';
import { PerfumesPage } from './components/store/PerfumesPage';
import { PerfumeBridge } from './components/store/PerfumeBridge';
import { FilmOverlay, type Playing } from './three/FilmOverlay';
import { Hero } from './components/store/Hero';
import { BrandWall } from './components/store/BrandWall';
import { TeamRafters } from './components/store/TeamRafters';
import { Catalog, type SortBy } from './components/store/Catalog';
import { Manifesto } from './components/store/Manifesto';
import { ProductModal } from './components/store/ProductModal';
import { CartDrawer } from './components/cart/CartDrawer';
import { CheckoutModal } from './components/cart/CheckoutModal';
import { StaffLogin } from './components/admin/StaffLogin';
import { Toast } from './components/ui/Toast';
import { useInventory } from './context/InventoryContext';
import { useCart } from './context/CartContext';
import { useAuth } from './context/AuthContext';
import { Product, ProductCategory, World } from './types/product';
import { CATEGORIES, matchesSearch } from './lib/catalog';
import { WORLDS, hashOf, sectionOf, worldFromHash } from './lib/worlds';
import { prefersReducedMotion, scrollToId, scrollToY, startSmoothScroll } from './lib/scroll';

/** Prenda que abre la portada: la que tiene el modelo 3D. */
const HERO_SKU = 'CP-MUSC-001';

const StaffPanel = lazy(() => import('./components/admin/StaffPanel').then((m) => ({ default: m.StaffPanel })));

/** Solo en local: botones para comparar la portada animé con la realista antes de elegir. */
const COMPARE = import.meta.env.DEV;

/** Cada película se ve entera una vez por visita; después, solo lo mejor. */
const seen = (name: string) => sessionStorage.getItem(`cp_vio_${name}`) === '1';
const markSeen = (name: string) => sessionStorage.setItem(`cp_vio_${name}`, '1');
/** Película de entrada: solo en la portada y sin enlace directo a una prenda. */
const opening = (): Playing | null =>
  worldFromHash() === 'basquet' && !new URLSearchParams(window.location.search).has('prenda') && !prefersReducedMotion()
    ? { name: 'volcada', short: seen('volcada') }
    : null;

export const App: React.FC = () => {
  const { products, banners, loading, failed, refreshProducts } = useInventory();
  const { cart, addToCart } = useCart();
  const { isAdminLoggedIn } = useAuth();

  const [currentView, setCurrentView] = useState<'store' | 'admin'>('store');
  const [world, setWorld] = useState<World>(worldFromHash);
  const [cameFrom, setCameFrom] = useState<World>('basquet');
  const [film, setFilm] = useState<Playing | null>(opening);
  const [covered, setCovered] = useState(film?.name === 'volcada');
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
  const [real, setReal] = useState(COMPARE);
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
    window.history.replaceState(null, '', p ? `/?prenda=${encodeURIComponent(p.sku)}${window.location.hash}` : `/${window.location.hash}`);
  }, []);

  const counts = useMemo(() => {
    const available = products.filter((p) => p.status === 'disponible');
    const c: Record<string, number> = { TODAS: available.length };
    available.forEach((p) => (c[p.category] = (c[p.category] || 0) + 1));
    return c;
  }, [products]);
  const here = useMemo(() => products.filter((p) => sectionOf(p) === world), [products, world]);
  const categories = useMemo(() => CATEGORIES.filter((c) => c.id === 'TODAS' || here.some((p) => p.category === c.id)), [here]);
  const sizes = useMemo(() => Array.from(new Set(here.map((p) => p.size).filter(Boolean))), [here]);
  const activeBanners = useMemo(() => banners.filter((b) => b.active && world !== 'perfumes' && categories.some((c) => c.id === (b.targetCategory || 'TODAS'))), [banners, categories, world]);

  const items = useMemo(
    () =>
      here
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
    [here, category, size, onlyAvailable, query, sortBy]
  );

  const reset = () => {
    setCategory('TODAS');
    setSize('TODOS');
    setQuery('');
  };
  const enter = (w: World) => {
    reset();
    setWorld(w);
    window.history.pushState(null, '', `/${hashOf(w)}`);
    scrollToY(0, true);
  };
  /** Cambia de sección. De la ropa a los perfumes se pasa con la película. */
  const goWorld = (w: World) => {
    setMenuOpen(false);
    setSelectedProduct(null);
    if (w === world) return scrollToY(0);
    setCameFrom(world);
    if (prefersReducedMotion()) return enter(w);
    if (w === 'perfumes') {
      const name = world === 'skate' ? 'perfume-skate' : 'perfume-basquet';
      return setFilm({ name, short: seen(name) });
    }
    if (w === 'basquet') {
      setCovered(true);
      setFilm({ name: 'volcada', short: seen('volcada') });
    }
    enter(w);
  };
  const filmDone = () => {
    if (!film) return;
    markSeen(film.name);
    if (film.name !== 'volcada') enter('perfumes');
    setCovered(false);
    setFilm(null);
  };
  // Botones atrás y adelante del navegador.
  useEffect(() => {
    const back = () => {
      setFilm(null);
      setCovered(false);
      setWorld((old) => {
        const next = worldFromHash();
        if (next !== old) {
          setCameFrom(old);
          setCategory('TODAS');
          setSize('TODOS');
          setQuery('');
          scrollToY(0, true);
        }
        return next;
      });
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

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
    const inside = (w: World) => products.some((p) => p.category === c && p.status === 'disponible' && sectionOf(p) === w);
    const other = !inside(world) && WORLDS.find((w) => inside(w.id));
    if (other) enter(other.id);
    else reset();
    setCategory(c);
    go('catalogo-lista');
  };
  const add = (p: Product) => {
    const res = addToCart(p);
    if (res.success) openProduct(null); // el carrito se abre solo: no hace falta avisar
    else setToast(res.message);
  };
  const saw = useCallback(() => markSeen('flip'), []);
  const isInCart = (id: string) => cart.some((i) => i.product.id === id);
  const openAdmin = () => (isAdminLoggedIn ? setCurrentView('admin') : setAdminLoginOpen(true));

  const viewFromPanel = (p: Product) => {
    setWorld(sectionOf(p));
    window.history.replaceState(null, '', `/${hashOf(sectionOf(p))}`);
    openProduct(p);
    setCurrentView('store');
  };

  if (inAdmin) {
    return (
      <>
        <Suspense fallback={<p className="p-10 text-xl font-semibold">Abriendo el panel…</p>}>
          <StaffPanel onClose={() => setCurrentView('store')} onView={viewFromPanel} onToast={setToast} />
        </Suspense>
        <Toast message={toast} onClose={clearToast} />
      </>
    );
  }

  const heroProduct = products.find((p) => p.sku === HERO_SKU);

  return (
    <>
      <Navbar onOpenMenu={() => setMenuOpen(true)} onHome={() => goWorld('basquet')} />
      <main>
        {world === 'basquet' && (
          <>
            <Hero product={heroProduct} inCart={!!heroProduct && isInCart(heroProduct.id)} covered={covered} onOpenProduct={openProduct} onAdd={add} />
            <BrandWall products={here} title="Las marcas que se usan en la cancha." onPick={pickSearch} />
            <TeamRafters products={here} onPick={pickSearch} />
          </>
        )}
        {world === 'skate' && (
          <>
            <SkateHero key={String(real)} short={seen('flip') && !COMPARE} onSeen={saw} real={real} />
            {COMPARE && (
              <div role="group" aria-label="Versión de la portada" className="absolute left-1/2 top-24 z-30 flex -translate-x-1/2 border-2 border-white bg-night">
                {[false, true].map((v) => (
                  <button key={String(v)} type="button" aria-pressed={real === v} onClick={() => setReal(v)} className={`min-h-[2.75rem] whitespace-nowrap px-4 font-bold ${real === v ? 'bg-white text-night' : 'text-white hover:text-mango'}`}>
                    {v ? 'Realista' : 'Animé'}
                  </button>
                ))}
              </div>
            )}
            <BrandWall products={here} title="Las marcas que se usan en la vereda." onPick={pickSearch} />
          </>
        )}
        {world === 'perfumes' && !loading && <PerfumesPage products={here} from={cameFrom} isInCart={isInCart} onOpen={openProduct} onAdd={add} onWorld={goWorld} />}
        <Catalog
          title={WORLDS.find((w) => w.id === world)!.title}
          perfumes={world === 'perfumes'}
          categories={categories}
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
        {world !== 'perfumes' && <PerfumeBridge from={world} onGo={() => goWorld('perfumes')} />}
        <Manifesto />
      </main>
      <Footer onOpenAdmin={openAdmin} />
      <WorldSwitch world={world} onWorld={goWorld} />
      <FilmOverlay film={film} onReveal={() => setCovered(false)} onDone={filmDone} />

      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} counts={counts} world={world} onWorld={goWorld} onCategory={pickCategory} onGo={go} />
      <ProductModal product={selectedProduct} onClose={() => openProduct(null)} onAdd={add} onPerfumes={() => goWorld('perfumes')} onShowToast={setToast} />
      <CartDrawer onOpenCheckout={() => setCheckoutOpen(true)} onSelectProduct={openProduct} onBrowse={() => go('catalogo')} />
      <CheckoutModal isOpen={checkoutOpen} onClose={() => setCheckoutOpen(false)} onShowToast={setToast} />
      <StaffLogin
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onSuccess={() => {
          setAdminLoginOpen(false);
          setCurrentView('admin');
        }}
      />
      <Toast message={toast} onClose={clearToast} />
    </>
  );
};
