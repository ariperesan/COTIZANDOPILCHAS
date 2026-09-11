import React from 'react';
import { Filter, Sparkles, Check, ArrowUpDown } from 'lucide-react';
import { ProductCategory } from '../../types/product';

interface FilterBarProps {
  selectedCategory: ProductCategory | 'TODAS';
  onSelectCategory: (cat: ProductCategory | 'TODAS') => void;
  selectedSize: string;
  onSelectSize: (size: string) => void;
  selectedBrand: string;
  onSelectBrand: (brand: string) => void;
  showOnlyAvailable: boolean;
  onToggleOnlyAvailable: (val: boolean) => void;
  sortBy: 'featured' | 'price_asc' | 'price_desc' | 'newest';
  onSelectSortBy: (sort: 'featured' | 'price_asc' | 'price_desc' | 'newest') => void;
  availableBrands: string[];
  totalResults: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  selectedCategory,
  onSelectCategory,
  selectedSize,
  onSelectSize,
  selectedBrand,
  onSelectBrand,
  showOnlyAvailable,
  onToggleOnlyAvailable,
  sortBy,
  onSelectSortBy,
  availableBrands,
  totalResults,
}) => {
  const categories: { id: ProductCategory | 'TODAS'; label: string; icon: string }[] = [
    { id: 'TODAS', label: 'Todas las Pilchas', icon: '🔥' },
    { id: 'MUSCULOSAS', label: 'Musculosas Retro', icon: '🎽' },
    { id: 'CAMISETAS', label: 'Camisetas NBA / Fútbol', icon: '🏀' },
    { id: 'BUZOS', label: 'Buzos Bordados', icon: '🛹' },
    { id: 'CAMPERAS', label: 'Camperas Varsity', icon: '🧥' },
    { id: 'REMERAS', label: 'Remeras Heavyweight', icon: '👕' },
    { id: 'VICERAS', label: 'Viseras & Snapbacks', icon: '🧢' },
    { id: 'ZAPATILLAS', label: 'Zapatillas', icon: '👟' },
  ];

  const sizes = ['TODOS', 'S', 'M', 'L', 'XL', 'XXL', '42 AR', '43 AR', 'Ajustable'];

  return (
    <div className="bg-cp-dark-surface/90 border-y border-cp-dark-border py-6 px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-heading text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-cp-royal to-cp-blue border-2 border-cp-gold text-cp-cream shadow-glow-blue scale-102'
                  : 'bg-cp-dark-card/90 border border-cp-dark-border text-gray-300 hover:text-white hover:border-cp-gold/40'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Secondary Controls: Size, Brand, Sort, Stock Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        
        {/* Left: Size and Brand Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Size Pills */}
          <div className="flex items-center gap-1.5 bg-cp-dark-card p-1 rounded-xl border border-cp-dark-border">
            <span className="text-[11px] font-bold text-cp-gold px-2 uppercase font-heading">Talle:</span>
            {sizes.slice(0, 6).map((sz) => (
              <button
                key={sz}
                onClick={() => onSelectSize(sz)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                  selectedSize === sz
                    ? 'bg-cp-gold text-cp-dark shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          {/* Brand Dropdown */}
          <div className="flex items-center gap-1.5 bg-cp-dark-card px-3 py-1.5 rounded-xl border border-cp-dark-border">
            <Filter className="w-3.5 h-3.5 text-cp-gold" />
            <select
              value={selectedBrand}
              onChange={(e) => onSelectBrand(e.target.value)}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
            >
              <option value="TODAS" className="bg-cp-dark-card text-white">Marca: Todas</option>
              {availableBrands.map((b) => (
                <option key={b} value={b} className="bg-cp-dark-card text-white">
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-1.5 bg-cp-dark-card px-3 py-1.5 rounded-xl border border-cp-dark-border">
            <ArrowUpDown className="w-3.5 h-3.5 text-cp-orange" />
            <select
              value={sortBy}
              onChange={(e) => onSelectSortBy(e.target.value as any)}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
            >
              <option value="featured" className="bg-cp-dark-card text-white">Destacados</option>
              <option value="newest" className="bg-cp-dark-card text-white">Más Recientes</option>
              <option value="price_asc" className="bg-cp-dark-card text-white">Precio: Menor a Mayor</option>
              <option value="price_desc" className="bg-cp-dark-card text-white">Precio: Mayor a Menor</option>
            </select>
          </div>

        </div>

        {/* Right: Availability Toggle and Results Counter */}
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showOnlyAvailable}
              onChange={(e) => onToggleOnlyAvailable(e.target.checked)}
              className="sr-only"
            />
            <div
              className={`w-9 h-5 rounded-full transition-colors relative flex items-center ${
                showOnlyAvailable ? 'bg-emerald-500' : 'bg-gray-700'
              }`}
            >
              <div
                className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                  showOnlyAvailable ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </div>
            <span className="text-xs font-semibold text-gray-300">
              Solo Disponibles
            </span>
          </label>

          <div className="text-xs text-cp-gold-light font-mono bg-cp-dark px-2.5 py-1 rounded-md border border-cp-dark-border">
            <span className="font-bold text-white">{totalResults}</span> piezas encontradas
          </div>
        </div>

      </div>

    </div>
  );
};
