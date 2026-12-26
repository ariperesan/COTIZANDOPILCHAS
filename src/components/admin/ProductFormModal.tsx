import React, { useState } from 'react';
import { X, Plus, Trash2, Upload, Sparkles, Check, Image as ImageIcon } from 'lucide-react';
import { Product, ProductCategory, ProductCondition, ProductStatus } from '../../types/product';
import { useInventory } from '../../context/InventoryContext';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit?: Product | null;
  onShowToast: (msg: string) => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  productToEdit,
  onShowToast,
}) => {
  const { addProduct, updateProduct } = useInventory();

  const [title, setTitle] = useState(productToEdit?.title || '');
  const [category, setCategory] = useState<ProductCategory>(productToEdit?.category || 'CAMISETAS');
  const [subcategory, setSubcategory] = useState(productToEdit?.subcategory || '');
  const [brand, setBrand] = useState(productToEdit?.brand || '');
  const [size, setSize] = useState(productToEdit?.size || 'L');
  const [condition, setCondition] = useState<ProductCondition>(
    productToEdit?.condition || '9.9/10 Inmaculada'
  );
  const [status, setStatus] = useState<ProductStatus>(productToEdit?.status || 'disponible');
  const [priceArs, setPriceArs] = useState<number>(productToEdit?.priceArs || 45000);
  const [originalPriceArs, setOriginalPriceArs] = useState<number | undefined>(
    productToEdit?.originalPriceArs
  );
  const [chestWidthCm, setChestWidthCm] = useState<number | undefined>(
    productToEdit?.measurements.chestWidthCm || 55
  );
  const [totalLengthCm, setTotalLengthCm] = useState<number | undefined>(
    productToEdit?.measurements.totalLengthCm || 74
  );
  const [footwearAr, setFootwearAr] = useState<string | undefined>(
    productToEdit?.measurements.footwearAr || ''
  );
  const [description, setDescription] = useState(productToEdit?.description || '');
  const [highlightsInput, setHighlightsInput] = useState(
    productToEdit?.highlights ? productToEdit.highlights.join(', ') : '100% Bordado, Pieza Única, Sin Estampas'
  );
  const [era, setEra] = useState(productToEdit?.era || 'Vintage Retro');
  const [images, setImages] = useState<string[]>(
    productToEdit?.images && productToEdit.images.length > 0
      ? productToEdit.images
      : ['/assets/logos/ISOTIPO.jpeg']
  );
  const [newImageUrl, setNewImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAddImageUrl = () => {
    if (newImageUrl.trim()) {
      setImages((prev) => [...prev, newImageUrl.trim()]);
      setNewImageUrl('');
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !brand.trim()) {
      onShowToast('Por favor completá el título y la marca.');
      return;
    }

    const highlights = highlightsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const productPayload: Product = {
      id: productToEdit?.id || `cp-${Date.now()}`,
      sku: productToEdit?.sku || `CP-${category.slice(0, 4)}-${Math.floor(100 + Math.random() * 900)}`,
      title: title.trim(),
      category,
      subcategory: subcategory.trim() || undefined,
      brand: brand.trim(),
      size: size.trim(),
      priceArs: Number(priceArs),
      originalPriceArs: originalPriceArs ? Number(originalPriceArs) : undefined,
      status,
      condition,
      measurements: {
        chestWidthCm: chestWidthCm ? Number(chestWidthCm) : undefined,
        totalLengthCm: totalLengthCm ? Number(totalLengthCm) : undefined,
        footwearAr: footwearAr?.trim() || undefined,
      },
      description: description.trim(),
      highlights: highlights.length > 0 ? highlights : ['100% Bordado', 'Pieza Única 1 de 1'],
      era: era.trim() || undefined,
      images: images.length > 0 ? images : ['/assets/logos/ISOTIPO.jpeg'],
      featured: productToEdit?.featured ?? true,
      createdAt: productToEdit?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setSaving(true);
    try {
      if (productToEdit) {
        await updateProduct(productPayload, status !== productToEdit.status);
        onShowToast('¡Prenda actualizada correctamente!');
      } else {
        await addProduct(productPayload);
        onShowToast('¡Prenda única agregada al inventario!');
      }
      onClose();
    } catch (err) {
      console.error('Error guardando producto:', err);
      onShowToast('No se pudo guardar la prenda. Revisá la conexión y probá de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-3xl bg-cp-dark-card border-2 border-cp-royal rounded-3xl shadow-2xl overflow-hidden my-auto">
        
        {/* Header */}
        <div className="bg-cp-dark-surface px-6 py-4 border-b border-cp-dark-border flex items-center justify-between">
          <div>
            <h3 className="font-varsity text-2xl text-white tracking-wider">
              {productToEdit ? 'EDITAR PRENDA' : 'INCORPORAR NUEVA PRENDA AL INVENTARIO'}
            </h3>
            <p className="text-[11px] text-cp-gold font-mono uppercase">
              Cotizando Pilchas • Catálogo Exclusivo 1 de 1
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-cp-dark hover:bg-cp-royal text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto">
          
          {/* Main info row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="text-xs text-gray-300 block mb-1 font-semibold">
                Título de la Prenda *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Buzo Hoodie Nike SB Big Swoosh Chenille Bordado"
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold"
              />
            </div>

            <div>
              <label className="text-xs text-gray-300 block mb-1 font-semibold">
                Categoría *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cp-gold cursor-pointer"
              >
                <option value="CAMISETAS">CAMISETAS (Básquet, Fútbol, Vintage)</option>
                <option value="BUZOS">BUZOS (Crewnecks & Hoodies)</option>
                <option value="CAMPERAS">CAMPERAS (Varsity, Satin, Windbreaker)</option>
                <option value="MUSCULOSAS">MUSCULOSAS (Retro Tank Tops)</option>
                <option value="REMERAS">REMERAS (Heavyweight bordadas)</option>
                <option value="VICERAS">VICERAS (Gorras & Snapbacks)</option>
                <option value="ZAPATILLAS">ZAPATILLAS (Dunk, Retro, Altas/Bajas)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-300 block mb-1 font-semibold">
                Marca *
              </label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ej: Air Jordan, Nike, Champion, Starter"
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold"
              />
            </div>

            <div>
              <label className="text-xs text-gray-300 block mb-1 font-semibold">
                Talle *
              </label>
              <input
                type="text"
                required
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="Ej: M, L, XL, 42 AR"
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold font-mono"
              />
            </div>

            <div>
              <label className="text-xs text-gray-300 block mb-1 font-semibold">
                Estado / Disponibilidad *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cp-gold cursor-pointer"
              >
                <option value="disponible">🟢 DISPONIBLE (En Tienda)</option>
                <option value="reservado">🟡 RESERVADO (Seña 24hs)</option>
                <option value="vendido">🔴 VENDIDO (SOLD OUT)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-300 block mb-1 font-semibold">
                Condición / Grado *
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ProductCondition)}
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cp-gold cursor-pointer"
              >
                <option value="10/10 Nueva con etiquetas">10/10 Nueva con etiquetas</option>
                <option value="9.9/10 Inmaculada">9.9/10 Inmaculada</option>
                <option value="9.5/10 Excelente estado vintage">9.5/10 Excelente estado vintage</option>
                <option value="9.0/10 Muy buen estado vintage">9.0/10 Muy buen estado vintage</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-300 block mb-1 font-semibold">
                Precio de Venta ($ ARS) *
              </label>
              <input
                type="number"
                required
                value={priceArs}
                onChange={(e) => setPriceArs(Number(e.target.value))}
                placeholder="64900"
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold font-mono"
              />
            </div>
          </div>

          {/* Measurements */}
          <div className="p-4 bg-cp-dark rounded-2xl border border-cp-dark-border space-y-3">
            <h4 className="text-xs font-bold text-cp-gold uppercase tracking-wider font-heading">
              Medidas Exactas en Centímetros
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-gray-400 block mb-1">Ancho Pecho / Sisa (cm)</label>
                <input
                  type="number"
                  value={chestWidthCm || ''}
                  onChange={(e) => setChestWidthCm(e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="55"
                  className="w-full bg-cp-dark-surface border border-cp-dark-border rounded-xl px-3 py-2 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-400 block mb-1">Largo Total (cm)</label>
                <input
                  type="number"
                  value={totalLengthCm || ''}
                  onChange={(e) => setTotalLengthCm(e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="74"
                  className="w-full bg-cp-dark-surface border border-cp-dark-border rounded-xl px-3 py-2 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-400 block mb-1">Calzado AR / Plantilla cm</label>
                <input
                  type="text"
                  value={footwearAr || ''}
                  onChange={(e) => setFootwearAr(e.target.value)}
                  placeholder="42 AR (27.5 cm)"
                  className="w-full bg-cp-dark-surface border border-cp-dark-border rounded-xl px-3 py-2 text-xs text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Highlights & Era */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-300 block mb-1 font-semibold">
                Detalles / Bordados (separados por coma)
              </label>
              <input
                type="text"
                value={highlightsInput}
                onChange={(e) => setHighlightsInput(e.target.value)}
                placeholder="100% Bordado, Pieza Única, Malla Mesh"
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold"
              />
            </div>

            <div>
              <label className="text-xs text-gray-300 block mb-1 font-semibold">
                Era / Temporada Vintage
              </label>
              <input
                type="text"
                value={era}
                onChange={(e) => setEra(e.target.value)}
                placeholder="Ej: Vintage Y2K (2000s), 90s Original"
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-gray-300 block mb-1 font-semibold">
              Descripción & Historia de la Prenda
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describí las características de la prenda, calidad de la tela, bordados especiales y procedencia..."
              className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold"
            />
          </div>

          {/* Photo Management */}
          <div className="p-4 bg-cp-dark rounded-2xl border border-cp-dark-border space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-cp-gold uppercase tracking-wider font-heading flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4" /> Fotos de la Prenda ({images.length})
              </h4>
              <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-cp-royal hover:bg-cp-blue text-white text-xs font-bold uppercase flex items-center gap-1.5 transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Subir Fotos de mi PC</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {/* URL input fallback */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="O pegá la URL de una foto..."
                className="flex-grow bg-cp-dark-surface border border-cp-dark-border rounded-xl px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3 py-2 rounded-xl bg-cp-dark-surface hover:bg-cp-dark border border-cp-gold text-cp-gold text-xs font-bold"
              >
                Agregar URL
              </button>
            </div>

            {/* Thumbnails preview */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-2">
              {images.map((img, idx) => (
                <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-cp-dark-border group bg-black/40">
                  <img src={img} alt={`preview ${idx}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-1 right-1 p-1 rounded-md bg-rose-600/90 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Eliminar foto"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="pt-4 border-t border-cp-dark-border flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-cp-dark border border-cp-dark-border text-gray-300 hover:text-white text-xs font-bold uppercase"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cp-gold to-cp-orange hover:from-cp-orange hover:to-cp-gold text-cp-dark font-heading font-black text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 shadow-street-gold"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Guardando…' : productToEdit ? 'Guardar Cambios' : 'Incorporar Prenda al Catálogo'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
