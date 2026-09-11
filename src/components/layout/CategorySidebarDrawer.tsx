import { X, Flame, Sparkles, Filter, Layers, MessageCircle } from 'lucide-react';
import { InstagramIcon } from '../ui/Icons';
import { ProductCategory } from '../../types/product';
import { OFFICIAL_WHATSAPP_PHONE, OFFICIAL_INSTAGRAM } from '../../utils/whatsapp';

interface CategorySidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCategory: ProductCategory | 'TODAS';
  onSelectCategory: (cat: ProductCategory | 'TODAS') => void;
  selectedSize: string;
  onSelectSize: (size: string) => void;
  showOnlyAvailable: boolean;
  onToggleOnlyAvailable: (val: boolean) => void;
  categoryCounts: Record<string, number>;
}

export const CategorySidebarDrawer: React.FC<CategorySidebarDrawerProps> = ({
  isOpen,
  onClose,
  selectedCategory,
  onSelectCategory,
  selectedSize,
  onSelectSize,
  showOnlyAvailable,
  onToggleOnlyAvailable,
  categoryCounts,
}) => {
  if (!isOpen) return null;

  const categories: { id: ProductCategory | 'TODAS'; label: string; icon: string; desc: string }[] = [
    { id: 'TODAS', label: 'Todas las Pilchas', icon: '🔥', desc: 'Catálogo completo 1 de 1' },
    { id: 'MUSCULOSAS', label: 'Musculosas Retro', icon: '🎽', desc: 'Jordan UNC, NBA Vintage' },
    { id: 'CAMISETAS', label: 'Camisetas NBA & Clásicas', icon: '🏀', desc: 'Jerseys originales con parche' },
    { id: 'BUZOS', label: 'Buzos & Hoodies', icon: '🛹', desc: 'Chenille bordado ultra pesado' },
    { id: 'CAMPERAS', label: 'Camperas Varsity & Satén', icon: '🧥', desc: 'Starter OG, forro térmico' },
    { id: 'REMERAS', label: 'Remeras Heavyweight', icon: '👕', desc: 'Mini swoosh bordado central' },
    { id: 'VICERAS', label: 'Viseras & Snapbacks', icon: '🧢', desc: 'Bordado 3D, bajo visera verde' },
    { id: 'ZAPATILLAS', label: 'Zapatillas & Sneakers', icon: '👟', desc: 'Dunk Low, Jordan Retro' },
  ];

  const sizes = ['TODOS', 'S', 'M', 'L', 'XL', 'XXL', '42 AR', '43 AR', 'Ajustable'];

  const handleCategoryClick = (catId: ProductCategory | 'TODAS') => {
    onSelectCategory(catId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fadeIn">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Slide Drawer from Left */}
      <div className="fixed inset-y-0 left-0 max-w-full flex pr-10">
        <div className="w-screen max-w-sm sm:max-w-md bg-cp-dark-card border-r-2 border-cp-royal shadow-2xl flex flex-col justify-between overflow-hidden">
          
          {/* Drawer Header */}
          <div className="p-5 sm:p-6 bg-cp-dark-surface border-b border-cp-dark-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/assets/logos/ISOTIPO.jpeg"
                alt="Dragón"
                className="w-10 h-10 rounded-xl object-cover border border-cp-gold shadow-glow-gold"
              />
              <div>
                <h3 className="font-varsity text-2xl text-white tracking-wider leading-none">
                  CATEGORÍAS DE PILCHAS
                </h3>
                <p className="text-[10px] text-cp-gold font-mono uppercase tracking-widest mt-0.5">
                  Prendas Seleccionadas 1 de 1
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-cp-dark hover:bg-cp-royal text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Scrollable Content */}
          <div className="flex-grow overflow-y-auto p-5 sm:p-6 space-y-6">
            
            {/* Quick Availability Switch */}
            <div className="p-3 bg-cp-dark rounded-2xl border border-cp-dark-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cp-gold" />
                <span className="text-xs font-semibold text-white">Filtrar solo disponibles</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={showOnlyAvailable}
                  onChange={(e) => onToggleOnlyAvailable(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            </div>

            {/* Categories List */}
            <div className="space-y-1.5">
              <span className="text-xs font-heading font-bold uppercase tracking-wider text-cp-gold block border-l-2 border-cp-gold pl-2 mb-2">
                Explorar por Categoría
              </span>

              <div className="space-y-2">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  const count = categoryCounts[cat.id] ?? 0;

                  return (
                    <button
                      key={cat.id}
                      onClick={() => handleCategoryClick(cat.id)}
                      className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center justify-between group ${
                        isActive
                          ? 'bg-gradient-to-r from-cp-royal to-cp-blue border-cp-gold text-white shadow-glow-blue scale-[1.01]'
                          : 'bg-cp-dark-surface/90 border-cp-dark-border hover:border-cp-gold/40 text-gray-300 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl shrink-0 p-1.5 rounded-xl bg-cp-dark/60 border border-cp-dark-border">
                          {cat.icon}
                        </span>
                        <div>
                          <span className="font-heading font-bold text-xs uppercase tracking-wider block group-hover:text-cp-gold transition-colors">
                            {cat.label}
                          </span>
                          <span className="text-[10px] text-gray-400 block font-sans">
                            {cat.desc}
                          </span>
                        </div>
                      </div>

                      {count > 0 && (
                        <span
                          className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                            isActive
                              ? 'bg-cp-gold text-cp-dark border-cp-gold'
                              : 'bg-cp-dark text-gray-400 border-cp-dark-border'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Size Filter */}
            <div className="space-y-2 pt-2 border-t border-cp-dark-border">
              <span className="text-xs font-heading font-bold uppercase tracking-wider text-cp-gold block border-l-2 border-cp-gold pl-2">
                Filtrar por Talle
              </span>
              <div className="flex flex-wrap gap-1.5">
                {sizes.map((sz) => (
                  <button
                    key={sz}
                    onClick={() => {
                      onSelectSize(sz);
                      onClose();
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all ${
                      selectedSize === sz
                        ? 'bg-cp-gold text-cp-dark shadow-sm'
                        : 'bg-cp-dark border border-cp-dark-border text-gray-300 hover:text-white hover:border-cp-gold/50'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Drawer Footer with Official Links */}
          <div className="p-5 bg-cp-dark-surface border-t border-cp-dark-border space-y-3">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Olavarría & Envíos a todo el país</span>
              <img
                src="/assets/logos/LOGOGRAFFITY.jpg"
                alt="CP Crown"
                className="w-5 h-7 object-contain opacity-80"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/${OFFICIAL_WHATSAPP_PHONE}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold uppercase flex items-center justify-center gap-1.5 transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>WhatsApp</span>
              </a>

              <a
                href={`https://instagram.com/${OFFICIAL_INSTAGRAM.replace('@', '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl bg-purple-950/60 hover:bg-purple-900 border border-purple-500/40 text-purple-200 text-[11px] font-bold uppercase flex items-center justify-center gap-1.5 transition-all"
              >
                <InstagramIcon className="w-3.5 h-3.5 text-pink-400" />
                <span>Instagram</span>
              </a>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
