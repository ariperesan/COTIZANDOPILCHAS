import React, { useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Upload,
  RotateCcw,
  LogOut,
  Edit2,
  Trash2,
  Eye,
  Package,
  Printer,
  Sparkles,
  Layers,
  MessageCircle,
  ToggleLeft,
  ToggleRight,
  Flame,
} from 'lucide-react';
import { Product, ProductStatus } from '../../types/product';
import { OrderRecord } from '../../types/cart';
import { BannerSlide } from '../../types/promo';
import { useInventory } from '../../context/InventoryContext';
import { useAuth } from '../../context/AuthContext';
import { formatPriceArs, formatDateEs, getStatusBadgeConfig } from '../../utils/formatters';
import { ProductFormModal } from './ProductFormModal';
import { ShippingLabelModal } from '../cart/ShippingLabelModal';

interface InventoryDashboardProps {
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onShowToast: (msg: string) => void;
}

export const InventoryDashboard: React.FC<InventoryDashboardProps> = ({
  onClose,
  onSelectProduct,
  onShowToast,
}) => {
  const {
    products,
    banners,
    orders,
    updateStatus,
    deleteProduct,
    saveBanner,
    deleteBanner,
    deleteOrder,
    exportCatalog,
    importCatalog,
    resetCatalog,
  } = useInventory();

  const { logoutAdmin } = useAuth();

  // Navigation tab inside Admin: 'products' | 'orders' | 'banners'
  const [adminTab, setAdminTab] = useState<'products' | 'orders' | 'banners'>('products');

  // Filters for products
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('TODAS');
  const [selectedStatus, setSelectedStatus] = useState<string>('TODOS');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);

  // Selected order for printing ticket
  const [selectedOrderForTicket, setSelectedOrderForTicket] = useState<OrderRecord | null>(null);

  // New banner form state
  const [isNewBannerOpen, setIsNewBannerOpen] = useState(false);
  const [newBannerTag, setNewBannerTag] = useState('BLACK FRIDAY 2026');
  const [newBannerTitle, setNewBannerTitle] = useState('HASTA 30% OFF EN PILCHAS SELECCIONADAS');
  const [newBannerSubtitle, setNewBannerSubtitle] = useState('Descuentos exclusivos por tiempo limitado en piezas únicas bordadas.');
  const [newBannerButtonText, setNewBannerButtonText] = useState('Ver Promociones');
  const [newBannerCategory, setNewBannerCategory] = useState('BUZOS');
  const [newBannerImage, setNewBannerImage] = useState('/assets/flyrs/FLYERGENAI.jpeg');

  // Statistics counters
  const totalCount = products.length;
  const availableCount = products.filter((p) => p.status === 'disponible').length;
  const reservedCount = products.filter((p) => p.status === 'reservado').length;
  const soldCount = products.filter((p) => p.status === 'vendido').length;
  const totalValue = products
    .filter((p) => p.status !== 'vendido')
    .reduce((sum, p) => sum + p.priceArs, 0);

  // Filter products
  const filteredProducts = products.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.size.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'TODAS' || item.category === selectedCategory;
    const matchesStatus = selectedStatus === 'TODOS' || item.status === selectedStatus;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  /** Avisa si la base no tomó el cambio, en vez de dar por hecho que salió bien. */
  const attempt = async (change: Promise<unknown>, done: string) => {
    try {
      await change;
      onShowToast(done);
      return true;
    } catch (err) {
      console.error(err);
      onShowToast('No se guardó el cambio. Revisá la conexión y probá de nuevo.');
      return false;
    }
  };

  const handleStatusChange = async (id: string, newStatus: ProductStatus) => {
    await attempt(updateStatus(id, newStatus), `Estado actualizado a: ${newStatus.toUpperCase()}`);
  };

  const handleDeleteProduct = async (id: string, title: string) => {
    if (window.confirm(`¿Seguro que querés eliminar "${title}" del inventario?`)) {
      await attempt(deleteProduct(id), 'Prenda eliminada del catálogo.');
    }
  };

  const handleToggleBanner = async (banner: BannerSlide) => {
    await attempt(saveBanner({ ...banner, active: !banner.active }), `Banner "${banner.tag}" ${!banner.active ? 'activado' : 'desactivado'}.`);
  };

  const handleDeleteBanner = async (id: string) => {
    if (window.confirm('¿Deseás eliminar este banner del carrusel?')) {
      await attempt(deleteBanner(id), 'Banner eliminado.');
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const newSlide: BannerSlide = {
      id: `banner-${Date.now()}`,
      tag: newBannerTag.trim().toUpperCase(),
      title: newBannerTitle.trim().toUpperCase(),
      subtitle: newBannerSubtitle.trim(),
      buttonText: newBannerButtonText.trim(),
      targetCategory: newBannerCategory,
      imageUrl: newBannerImage,
      bgGradient: 'from-amber-950 via-cp-royal to-cp-dark',
      active: true,
      order: banners.length + 1,
    };
    if (await attempt(saveBanner(newSlide), '¡Nueva promo/banner añadida al carrusel!')) setIsNewBannerOpen(false);
  };

  const handleDeleteOrder = async (id: string) => {
    if (window.confirm('¿Deseás eliminar este registro de orden?')) {
      await attempt(deleteOrder(id), 'Orden eliminada.');
    }
  };

  const handleExport = async () => {
    try {
      const json = await exportCatalog();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cotizando_pilchas_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onShowToast('¡Backup descargado con éxito!');
    } catch (e) {
      onShowToast('Error al exportar.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!window.confirm('Importar reemplaza el inventario de TODOS los dispositivos por el del archivo. ¿Seguimos?')) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const count = await importCatalog(text);
        onShowToast(`¡Se restauraron ${count} prendas y configuraciones con éxito!`);
      } catch (err) {
        console.error(err);
        onShowToast(
          err instanceof SyntaxError ? 'El archivo JSON no tiene un formato válido.' : 'No se pudo completar la importación. Revisá la conexión y probá de nuevo.'
        );
      }
    };
    reader.readAsText(file);
  };

  const handleReset = async () => {
    if (window.confirm('Esto reemplaza las prendas y promos de TODOS los dispositivos por las de ejemplo. Los pedidos no se tocan. ¿Seguro? Conviene exportar un backup antes.')) {
      await attempt(resetCatalog(), 'Datos restaurados a valores iniciales.');
    }
  };

  return (
    <div className="min-h-screen bg-cp-dark text-white p-3 sm:p-6 lg:p-8 space-y-6">
      
      {/* Top Navbar */}
      <div className="bg-cp-dark-surface p-4 sm:p-6 rounded-3xl border border-cp-dark-border shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/assets/logos/ISOTIPO.jpeg"
            alt="Cotizando Pilchas Staff"
            className="w-12 h-12 rounded-xl object-cover border border-cp-gold"
          />
          <div>
            <h1 className="font-varsity text-2xl sm:text-3xl text-white tracking-wider">
              PANEL DE CONTROL STAFF & VENTAS
            </h1>
            <p className="text-xs text-cp-gold font-mono uppercase">
              Cotizando Pilchas • Inventario, Tickets de Despacho & Banners
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {adminTab === 'products' && (
            <button
              onClick={() => {
                setEditingProduct(null);
                setIsProductFormOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cp-gold to-cp-orange text-cp-dark font-heading font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-street-gold active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Prenda</span>
            </button>
          )}

          {adminTab === 'banners' && (
            <button
              onClick={() => setIsNewBannerOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cp-gold to-cp-orange text-cp-dark font-heading font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-street-gold active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Promo / Banner</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-cp-dark-card hover:bg-cp-royal border border-cp-dark-border text-cp-cream text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Ver Tienda
          </button>

          <button
            onClick={() => {
              logoutAdmin();
              onClose();
              onShowToast('Sesión de administración cerrada.');
            }}
            className="p-2.5 rounded-xl bg-rose-950/40 hover:bg-rose-900 border border-rose-500/40 text-rose-300 transition-colors"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Admin Module Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-cp-dark-border pb-3 overflow-x-auto">
        <button
          onClick={() => setAdminTab('products')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-heading font-bold uppercase tracking-wider transition-all ${
            adminTab === 'products'
              ? 'bg-cp-royal text-cp-gold border border-cp-gold shadow-glow-blue'
              : 'bg-cp-dark-surface text-gray-400 hover:text-white border border-transparent'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>📦 Inventario de Prendas ({totalCount})</span>
        </button>

        <button
          onClick={() => setAdminTab('orders')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-heading font-bold uppercase tracking-wider transition-all ${
            adminTab === 'orders'
              ? 'bg-cp-royal text-cp-gold border border-cp-gold shadow-glow-blue'
              : 'bg-cp-dark-surface text-gray-400 hover:text-white border border-transparent'
          }`}
        >
          <Printer className="w-4 h-4" />
          <span>🏷️ Envíos & Tickets para Despachar ({orders.length})</span>
        </button>

        <button
          onClick={() => setAdminTab('banners')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-heading font-bold uppercase tracking-wider transition-all ${
            adminTab === 'banners'
              ? 'bg-cp-royal text-cp-gold border border-cp-gold shadow-glow-blue'
              : 'bg-cp-dark-surface text-gray-400 hover:text-white border border-transparent'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>📢 Banners & Promos Black Friday ({banners.length})</span>
        </button>
      </div>

      {/* TAB 1: PRODUCTS INVENTORY */}
      {adminTab === 'products' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Metrics Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="bg-cp-dark-card p-4 rounded-2xl border border-cp-dark-border">
              <span className="text-xs text-gray-400 uppercase font-heading font-bold block">Total Prendas</span>
              <span className="font-varsity text-3xl text-white">{totalCount}</span>
            </div>
            <div className="bg-cp-dark-card p-4 rounded-2xl border border-emerald-500/30">
              <span className="text-xs text-emerald-400 uppercase font-heading font-bold block">Disponibles</span>
              <span className="font-varsity text-3xl text-emerald-400">{availableCount}</span>
            </div>
            <div className="bg-cp-dark-card p-4 rounded-2xl border border-amber-500/30">
              <span className="text-xs text-amber-400 uppercase font-heading font-bold block">Reservadas (Seña)</span>
              <span className="font-varsity text-3xl text-amber-400">{reservedCount}</span>
            </div>
            <div className="bg-cp-dark-card p-4 rounded-2xl border border-rose-500/30">
              <span className="text-xs text-rose-400 uppercase font-heading font-bold block">Vendidas (Sold Out)</span>
              <span className="font-varsity text-3xl text-rose-400">{soldCount}</span>
            </div>
            <div className="bg-cp-dark-card p-4 rounded-2xl border border-cp-gold/30 col-span-2 lg:col-span-1">
              <span className="text-xs text-cp-gold uppercase font-heading font-bold block">Valor Stock Activo</span>
              <span className="font-varsity text-2xl sm:text-3xl text-cp-gold">{formatPriceArs(totalValue)}</span>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-cp-dark-surface p-4 rounded-2xl border border-cp-dark-border flex flex-wrap items-center justify-between gap-4">
            <div className="relative flex-grow max-w-md">
              <Search className="w-4 h-4 text-cp-gold absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por prenda, marca, SKU, talle..."
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400 uppercase font-bold">Cat:</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cp-gold cursor-pointer"
              >
                <option value="TODAS">Todas las Categorías</option>
                <option value="CAMISETAS">CAMISETAS</option>
                <option value="BUZOS">BUZOS</option>
                <option value="CAMPERAS">CAMPERAS</option>
                <option value="MUSCULOSAS">MUSCULOSAS</option>
                <option value="REMERAS">REMERAS</option>
                <option value="VICERAS">VICERAS</option>
                <option value="ZAPATILLAS">ZAPATILLAS</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-cp-dark p-1 rounded-xl border border-cp-dark-border">
              {['TODOS', 'disponible', 'reservado', 'vendido'].map((st) => (
                <button
                  key={st}
                  onClick={() => setSelectedStatus(st)}
                  className={`px-3 py-1 rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition-all ${
                    selectedStatus === st
                      ? 'bg-cp-royal text-white border border-cp-gold/50'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {st === 'TODOS' ? 'Todos' : st}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="bg-cp-dark-surface rounded-3xl border border-cp-dark-border overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-cp-dark-card/90 text-gray-400 uppercase font-heading font-bold tracking-wider border-b border-cp-dark-border">
                  <tr>
                    <th className="px-4 py-3.5">Prenda / Foto</th>
                    <th className="px-4 py-3.5">Categoría & SKU</th>
                    <th className="px-4 py-3.5">Talle & Medidas</th>
                    <th className="px-4 py-3.5">Condición</th>
                    <th className="px-4 py-3.5">Precio ARS</th>
                    <th className="px-4 py-3.5">Estado (Acción Rápida)</th>
                    <th className="px-4 py-3.5 text-right">Acciones</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-cp-dark-border/60">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-gray-400">
                        No se encontraron prendas con los filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((item) => (
                      <tr key={item.id} className="hover:bg-cp-dark-card/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={item.images[0] || '/assets/logos/ISOTIPO.jpeg'}
                              alt={item.title}
                              className="w-12 h-14 object-cover rounded-lg bg-black/40 border border-cp-dark-border shrink-0 cursor-pointer"
                              onClick={() => onSelectProduct(item)}
                            />
                            <div className="min-w-0">
                              <span className="font-bold text-cp-gold uppercase text-[10px] block">
                                {item.brand}
                              </span>
                              <span
                                className="font-bold text-white text-xs hover:text-cp-gold cursor-pointer line-clamp-1"
                                onClick={() => onSelectProduct(item)}
                              >
                                {item.title}
                              </span>
                              <span className="text-[10px] text-gray-400 font-mono">
                                {item.images.length} fotos
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono font-bold text-cp-cream bg-cp-dark px-2 py-0.5 rounded border border-cp-dark-border block w-fit">
                            {item.category}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono mt-0.5 block">
                            {item.sku}
                          </span>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono font-bold text-white text-sm bg-cp-royal/30 px-2 py-0.5 rounded border border-cp-royal">
                            {item.size}
                          </span>
                          {item.measurements.chestWidthCm ? (
                            <span className="text-[10px] text-gray-400 block font-mono mt-0.5">
                              {item.measurements.chestWidthCm}x{item.measurements.totalLengthCm} cm
                            </span>
                          ) : null}
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-emerald-400 font-semibold text-[11px]">
                            {item.condition}
                          </span>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-varsity text-xl text-white">
                            {formatPriceArs(item.priceArs)}
                          </span>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleStatusChange(item.id, 'disponible')}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                                item.status === 'disponible'
                                  ? 'bg-emerald-500 text-cp-dark shadow-sm'
                                  : 'bg-cp-dark text-gray-400 hover:text-emerald-300'
                              }`}
                            >
                              Disponible
                            </button>
                            <button
                              onClick={() => handleStatusChange(item.id, 'reservado')}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                                item.status === 'reservado'
                                  ? 'bg-amber-500 text-cp-dark shadow-sm'
                                  : 'bg-cp-dark text-gray-400 hover:text-amber-300'
                              }`}
                            >
                              Reservado
                            </button>
                            <button
                              onClick={() => handleStatusChange(item.id, 'vendido')}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                                item.status === 'vendido'
                                  ? 'bg-rose-500 text-white shadow-sm'
                                  : 'bg-cp-dark text-gray-400 hover:text-rose-300'
                              }`}
                            >
                              Vendido
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => onSelectProduct(item)}
                              className="p-1.5 rounded-lg bg-cp-dark hover:bg-cp-royal text-gray-300 hover:text-cp-gold transition-colors"
                              title="Ver en tienda"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                setEditingProduct(item);
                                setIsProductFormOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-cp-dark hover:bg-cp-royal text-gray-300 hover:text-cp-gold transition-colors"
                              title="Editar prenda"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(item.id, item.title)}
                              className="p-1.5 rounded-lg bg-cp-dark hover:bg-rose-900/60 text-gray-400 hover:text-rose-400 transition-colors"
                              title="Eliminar prenda"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS & SHIPPING TICKETS */}
      {adminTab === 'orders' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="p-4 bg-cp-royal-dark/50 border border-cp-gold/40 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Printer className="w-6 h-6 text-cp-gold" />
              <div>
                <h3 className="font-heading font-bold text-sm text-white uppercase">
                  Gestor de Envíos & Tickets Térmicos
                </h3>
                <p className="text-xs text-gray-300">
                  Cada vez que un cliente reserva o compra, acá podés imprimir la etiqueta con código de barras para pegar directo al paquete.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold bg-cp-dark px-3 py-1 rounded-xl border border-cp-dark-border text-cp-gold">
              {orders.length} pedidos registrados
            </span>
          </div>

          <div className="bg-cp-dark-surface rounded-3xl border border-cp-dark-border overflow-hidden shadow-xl">
            {orders.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <Package className="w-12 h-12 text-gray-600 mx-auto" />
                <h4 className="font-heading font-bold text-base text-white">No hay pedidos registrados todavía</h4>
                <p className="text-xs text-gray-400 max-w-sm mx-auto">
                  Cuando los clientes hagan checkout en la tienda, aparecerán aquí con sus datos de despacho listos para imprimir.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-cp-dark-card/90 text-gray-400 uppercase font-heading font-bold tracking-wider border-b border-cp-dark-border">
                    <tr>
                      <th className="px-4 py-3.5">Orden #</th>
                      <th className="px-4 py-3.5">Cliente & Teléfono</th>
                      <th className="px-4 py-3.5">Localidad & Envío</th>
                      <th className="px-4 py-3.5">Prendas en Paquete</th>
                      <th className="px-4 py-3.5">Total ARS</th>
                      <th className="px-4 py-3.5">Fecha</th>
                      <th className="px-4 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cp-dark-border/60">
                    {orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-cp-dark-card/50 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono font-bold text-white bg-black px-2.5 py-1 rounded border border-cp-gold/60">
                            #{ord.orderNumber}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <strong className="text-white block">{ord.customer.fullName}</strong>
                          <span className="font-mono text-emerald-400 text-[11px]">{ord.customer.phoneWhatsapp}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-white block font-semibold">{ord.customer.city}, {ord.customer.province}</span>
                          <span className="text-[10px] text-gray-400 uppercase font-mono">{ord.customer.shippingMethod.replace('_', ' ')}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-cp-gold font-bold">{ord.items.length} prenda(s):</span>
                          <p className="text-[11px] text-gray-300 line-clamp-1">
                            {ord.items.map((i) => `${i.title} (${i.size})`).join(', ')}
                          </p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-varsity text-xl text-white">{formatPriceArs(ord.totalArs)}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-gray-400 font-mono text-[11px]">
                          {formatDateEs(ord.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setSelectedOrderForTicket(ord)}
                              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cp-gold to-cp-orange text-cp-dark font-heading font-black text-xs uppercase tracking-wider flex items-center gap-1 shadow-sm hover:scale-105 transition-all"
                              title="Imprimir ticket para pegar al paquete"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Imprimir Ticket</span>
                            </button>
                            <a
                              href={`https://wa.me/${ord.customer.phoneWhatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`¡Hola ${ord.customer.fullName}! Te escribimos de Cotizando Pilchas respecto a tu orden #${ord.orderNumber}.`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/40"
                              title="Contactar al cliente por WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                            <button
                              onClick={() => handleDeleteOrder(ord.id)}
                              className="p-1.5 rounded-lg bg-cp-dark hover:bg-rose-950 text-gray-400 hover:text-rose-400"
                              title="Eliminar registro de orden"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BANNERS & BLACK FRIDAY PROMOS */}
      {adminTab === 'banners' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="p-4 bg-amber-950/40 border border-amber-500/40 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Flame className="w-6 h-6 text-cp-orange" />
              <div>
                <h3 className="font-heading font-bold text-sm text-white uppercase">
                  Gestión del Carrusel de Ofertas & Black Friday
                </h3>
                <p className="text-xs text-gray-300">
                  Los banners activos rotan automáticamente en la cabecera de la tienda. Podés encenderlos, apagarlos o crear nuevos.
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsNewBannerOpen(true)}
              className="px-4 py-2 rounded-xl bg-cp-gold text-cp-dark font-heading font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Crear Nuevo Banner</span>
            </button>
          </div>

          {/* Banners Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {banners.map((b) => (
              <div
                key={b.id}
                className={`p-5 rounded-3xl border transition-all flex flex-col justify-between space-y-4 ${
                  b.active ? 'bg-cp-dark-card border-cp-gold/60 shadow-glow-gold' : 'bg-cp-dark-surface border-cp-dark-border opacity-60'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest bg-cp-royal text-cp-cream font-mono">
                      {b.tag}
                    </span>
                    <button
                      onClick={() => handleToggleBanner(b)}
                      className="text-xs flex items-center gap-1 font-bold"
                    >
                      {b.active ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <ToggleRight className="w-5 h-5 text-emerald-400" /> Activo
                        </span>
                      ) : (
                        <span className="text-gray-500 flex items-center gap-1">
                          <ToggleLeft className="w-5 h-5" /> Inactivo
                        </span>
                      )}
                    </button>
                  </div>

                  <img
                    src={b.imageUrl || '/assets/logos/IMAGOTIPO.jpeg'}
                    alt={b.title}
                    className="w-full h-36 object-cover rounded-xl border border-cp-dark-border"
                  />

                  <div>
                    <h4 className="font-varsity text-xl text-white tracking-wide">{b.title}</h4>
                    <p className="text-xs text-gray-300 mt-1 line-clamp-2">{b.subtitle}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-cp-dark-border/60 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-cp-gold">
                    Botón: "{b.buttonText}" → {b.targetCategory}
                  </span>
                  <button
                    onClick={() => handleDeleteBanner(b.id)}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-950/40"
                    title="Eliminar banner"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Modal to Create New Promo Banner */}
          {isNewBannerOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
              <div className="relative w-full max-w-lg bg-cp-dark-card border-2 border-cp-gold rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-cp-dark-border pb-3">
                  <h3 className="font-varsity text-2xl text-white">NUEVO BANNER DE OFERTAS</h3>
                  <button onClick={() => setIsNewBannerOpen(false)} className="text-gray-400 hover:text-white">
                    ✕
                  </button>
                </div>

                <form onSubmit={handleCreateBanner} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-gray-300 mb-1 font-semibold">Etiqueta Superior (Tag):</label>
                    <input
                      type="text"
                      required
                      value={newBannerTag}
                      onChange={(e) => setNewBannerTag(e.target.value)}
                      placeholder="Ej: BLACK FRIDAY 2026 / OFERTA RELÁMPAGO"
                      className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-1 font-semibold">Título Principal:</label>
                    <input
                      type="text"
                      required
                      value={newBannerTitle}
                      onChange={(e) => setNewBannerTitle(e.target.value)}
                      placeholder="Ej: HASTA 30% OFF EN PRENDAS SELECCIONADAS"
                      className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-1 font-semibold">Bajada / Subtítulo:</label>
                    <textarea
                      rows={2}
                      value={newBannerSubtitle}
                      onChange={(e) => setNewBannerSubtitle(e.target.value)}
                      className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-gray-300 mb-1 font-semibold">Texto del Botón:</label>
                      <input
                        type="text"
                        value={newBannerButtonText}
                        onChange={(e) => setNewBannerButtonText(e.target.value)}
                        placeholder="Ver Ofertas"
                        className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-300 mb-1 font-semibold">Categoría Destino:</label>
                      <select
                        value={newBannerCategory}
                        onChange={(e) => setNewBannerCategory(e.target.value)}
                        className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-white"
                      >
                        <option value="TODAS">Todas</option>
                        <option value="BUZOS">BUZOS</option>
                        <option value="CAMISETAS">CAMISETAS</option>
                        <option value="CAMPERAS">CAMPERAS</option>
                        <option value="MUSCULOSAS">MUSCULOSAS</option>
                        <option value="REMERAS">REMERAS</option>
                        <option value="VICERAS">VICERAS</option>
                        <option value="ZAPATILLAS">ZAPATILLAS</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-1 font-semibold">URL o Asset de Imagen:</label>
                    <input
                      type="text"
                      value={newBannerImage}
                      onChange={(e) => setNewBannerImage(e.target.value)}
                      placeholder="/assets/flyrs/FLYERGENAI.jpeg"
                      className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div className="pt-3 border-t border-cp-dark-border flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsNewBannerOpen(false)}
                      className="px-4 py-2 bg-cp-dark text-gray-400 rounded-xl"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-gradient-to-r from-cp-gold to-cp-orange text-cp-dark font-heading font-black uppercase rounded-xl shadow-street-gold"
                    >
                      Guardar Banner
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Backup & System Tools Bar */}
      <div className="bg-cp-dark-surface p-4 rounded-2xl border border-cp-dark-border flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 text-gray-400">
          <Sparkles className="w-4 h-4 text-cp-gold" />
          <span>Base de datos en línea. Los cambios se ven en todos los dispositivos.</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="px-3 py-1.5 rounded-xl bg-cp-dark hover:bg-cp-royal border border-cp-dark-border hover:border-cp-gold text-cp-cream flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-cp-gold" />
            <span>Exportar Backup JSON</span>
          </button>

          <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-cp-dark hover:bg-cp-royal border border-cp-dark-border hover:border-cp-gold text-cp-cream flex items-center gap-1.5 transition-colors">
            <Upload className="w-3.5 h-3.5 text-cp-gold" />
            <span>Importar Backup</span>
            <input type="file" accept=".json" onChange={handleImport} className="sr-only" />
          </label>

          <button
            onClick={handleReset}
            className="px-3 py-1.5 rounded-xl bg-cp-dark hover:bg-rose-950 border border-cp-dark-border hover:border-rose-500 text-gray-400 hover:text-rose-300 flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Predeterminado</span>
          </button>
        </div>
      </div>

      {/* Product Form Modal */}
      <ProductFormModal
        isOpen={isProductFormOpen}
        onClose={() => {
          setIsProductFormOpen(false);
          setEditingProduct(null);
        }}
        productToEdit={editingProduct}
        onShowToast={onShowToast}
      />

      {/* Shipping Label Print Modal */}
      <ShippingLabelModal
        order={selectedOrderForTicket}
        isOpen={!!selectedOrderForTicket}
        onClose={() => setSelectedOrderForTicket(null)}
      />

    </div>
  );
};
