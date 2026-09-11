import React, { useState, useEffect } from 'react';
import { Flame, ArrowRight, ShieldCheck, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useInventory } from '../../context/InventoryContext';

interface BannerHeroProps {
  onExploreDrop: () => void;
  onSelectCategory: (cat: string) => void;
  onOpenCategoriesDrawer: () => void;
}

export const BannerHero: React.FC<BannerHeroProps> = ({
  onExploreDrop,
  onSelectCategory,
  onOpenCategoriesDrawer,
}) => {
  const { banners } = useInventory();
  const activeBanners = banners.filter((b) => b.active);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const currentSlide = activeBanners[currentIndex] || activeBanners[0];

  useEffect(() => {
    if (activeBanners.length <= 1 || isPaused) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [activeBanners.length, isPaused]);

  if (!currentSlide) return null;

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  const handleButtonClick = () => {
    if (currentSlide.targetCategory && currentSlide.targetCategory !== 'TODAS') {
      onSelectCategory(currentSlide.targetCategory);
    } else {
      onExploreDrop();
    }
  };

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden bg-dragon-glow border-b-2 border-cp-royal/60 transition-colors duration-700"
    >
      {/* Background Basketball Court Lines Graphic */}
      <div className="absolute inset-0 opacity-15 pointer-events-none">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <circle cx="50%" cy="50%" r="200" stroke="#f6dbaf" strokeWidth="2" fill="none" />
          <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#f6dbaf" strokeWidth="2" strokeDasharray="6 6" />
          <circle cx="50%" cy="50%" r="40" stroke="#e88c09" strokeWidth="2" fill="none" />
        </svg>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
        
        {/* OFFICIAL BRAND LOGO WITH CHARACTERISTIC LETTERING */}
        <div className="flex flex-col items-center justify-center text-center pb-8 mb-6 border-b border-cp-royal/40">
          <div className="relative max-w-lg sm:max-w-xl mx-auto px-4">
            <img
              src="/assets/logos/LOGOTIPO.jpeg"
              alt="Cotizando Pilchas Logotipo Oficial"
              className="w-full h-auto object-contain max-h-36 sm:max-h-48 drop-shadow-[0_10px_25px_rgba(3,38,119,0.9)] hover:scale-102 transition-transform duration-300"
            />
          </div>
          <p className="font-graffiti text-lg sm:text-2xl text-cp-orange tracking-wide mt-2">
            Calidad que se ve, actitud que se siente.
          </p>
          <p className="text-xs sm:text-sm text-gray-300 font-sans mt-1">
            Venta de ropa seleccionada original y vintage • Prendas únicas 1 de 1 bordadas • Sin estampas
          </p>
        </div>

        {/* PROMO / CAROUSEL SLIDER ROW */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Text Column for active slide */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-5 animate-fadeIn">
            
            {/* Promo Tag */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cp-royal-dark/90 border border-cp-gold/60 text-cp-cream shadow-glow-gold">
              <Flame className="w-4 h-4 text-cp-orange animate-bounce" />
              <span className="font-heading text-xs uppercase tracking-widest font-bold text-cp-gold-light">
                {currentSlide.tag}
              </span>
            </div>

            {/* Slide Title */}
            <div className="space-y-1">
              <h2 className="font-varsity text-3xl sm:text-5xl xl:text-6xl tracking-wider text-white leading-none drop-shadow-md">
                {currentSlide.title}
              </h2>
            </div>

            <p className="text-sm sm:text-base text-gray-200 max-w-2xl font-sans leading-relaxed mx-auto lg:mx-0">
              {currentSlide.subtitle}
            </p>

            {/* Street Badges Grid */}
            <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto lg:mx-0 pt-1">
              <div className="p-2 sm:p-2.5 rounded-xl bg-cp-dark-surface/90 border border-cp-dark-border text-center">
                <span className="block font-varsity text-xl sm:text-2xl text-cp-gold">100%</span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-gray-300 uppercase tracking-tight">Bordado Real</span>
              </div>
              <div className="p-2 sm:p-2.5 rounded-xl bg-cp-dark-surface/90 border border-cp-dark-border text-center">
                <span className="block font-varsity text-xl sm:text-2xl text-cp-blue-electric">1 OF 1</span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-gray-300 uppercase tracking-tight">Pieza Única</span>
              </div>
              <div className="p-2 sm:p-2.5 rounded-xl bg-cp-dark-surface/90 border border-cp-dark-border text-center">
                <span className="block font-varsity text-xl sm:text-2xl text-emerald-400">0%</span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-gray-300 uppercase tracking-tight">Estampas</span>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
              <button
                onClick={handleButtonClick}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-cp-gold to-cp-orange text-cp-dark font-heading font-black text-sm uppercase tracking-wider flex items-center gap-2 shadow-street-gold hover:shadow-glow-gold hover:scale-105 active:scale-95 transition-all duration-200"
              >
                <span>{currentSlide.buttonText || 'Explorar Colección'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={onOpenCategoriesDrawer}
                className="px-5 py-3.5 rounded-xl bg-cp-dark-card hover:bg-cp-royal/60 border border-cp-dark-border hover:border-cp-gold text-cp-cream font-heading font-bold text-sm uppercase tracking-wider transition-all"
              >
                <span>Ver Todas las Categorías</span>
              </button>
            </div>

          </div>

          {/* Right Column: Slide Visual Showcase */}
          <div className="lg:col-span-5 flex justify-center relative">
            <div className="relative w-full max-w-sm sm:max-w-md">
              
              {/* Outer Glow Halo */}
              <div className="absolute inset-0 bg-gradient-to-tr from-cp-royal via-cp-blue-electric to-cp-gold rounded-3xl blur-2xl opacity-60 animate-pulse-glow" />

              {/* Main Card */}
              <div className="relative bg-gradient-to-b from-cp-royal-dark to-cp-dark p-3 rounded-2xl border-2 border-cp-gold/80 shadow-2xl overflow-hidden">
                <img
                  src={currentSlide.imageUrl || '/assets/logos/IMAGOTIPO.jpeg'}
                  alt={currentSlide.title}
                  className="w-full h-64 sm:h-80 object-cover object-center rounded-xl shadow-lg transition-transform duration-500 hover:scale-102"
                />

                {/* Floating Crown Tag Sticker */}
                <div className="absolute top-6 right-6 bg-cp-dark/90 border border-cp-gold p-1.5 sm:p-2 rounded-xl shadow-street sticker-slap">
                  <img
                    src="/assets/logos/LOGOGRAFFITY.jpg"
                    alt="CP Crown Graffiti Tag"
                    className="w-8 sm:w-10 h-12 sm:h-14 object-contain filter drop-shadow"
                  />
                </div>

                {/* Bottom Overlay Pill */}
                <div className="mt-3 p-2.5 sm:p-3 bg-cp-dark-surface/95 border border-cp-royal/60 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-cp-gold shrink-0" />
                    <span className="text-[11px] sm:text-xs font-semibold text-gray-200">
                      Prendas Originales Seleccionadas
                    </span>
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-mono font-bold bg-cp-royal px-2 py-0.5 rounded text-cp-cream">
                    100% LEGIT
                  </span>
                </div>

              </div>

            </div>
          </div>

        </div>

        {/* Carousel Navigation Arrows & Slide Dots */}
        {activeBanners.length > 1 && (
          <div className="mt-6 flex items-center justify-between pt-2 border-t border-cp-royal/40">
            {/* Slide Dots */}
            <div className="flex items-center gap-2">
              {activeBanners.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    currentIndex === idx ? 'w-8 bg-cp-gold' : 'w-2 bg-gray-600 hover:bg-gray-400'
                  }`}
                  title={`Ir a oferta ${idx + 1}`}
                />
              ))}
            </div>

            {/* Prev / Next Arrows */}
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrev}
                className="p-2 rounded-full bg-cp-dark-surface hover:bg-cp-royal border border-cp-dark-border hover:border-cp-gold text-cp-cream hover:text-white transition-colors"
                title="Oferta anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNext}
                className="p-2 rounded-full bg-cp-dark-surface hover:bg-cp-royal border border-cp-dark-border hover:border-cp-gold text-cp-cream hover:text-white transition-colors"
                title="Siguiente oferta"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>
    </section>
  );
};
