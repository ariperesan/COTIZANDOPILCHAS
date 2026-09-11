import React from 'react';
import { Sparkles, Flame, ShieldCheck, Truck } from 'lucide-react';

export const AnnouncementBar: React.FC = () => {
  return (
    <div className="bg-gradient-to-r from-cp-royal via-cp-royal-dark to-cp-royal text-cp-cream-light text-xs sm:text-sm py-2 px-4 border-b border-cp-gold/30 overflow-hidden relative shadow-md">
      <div className="flex whitespace-nowrap animate-marquee items-center gap-8 font-heading font-semibold tracking-wider uppercase">
        <span className="inline-flex items-center gap-1.5 text-cp-gold">
          <Flame className="w-3.5 h-3.5 text-cp-orange" />
          Prendas Únicas Seleccionadas 1 de 1
        </span>
        <span className="text-white/40">•</span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cp-gold" />
          100% Bordado • Cero Estampas • Primeras Marcas
        </span>
        <span className="text-white/40">•</span>
        <span className="inline-flex items-center gap-1.5 text-cp-cream">
          <Truck className="w-3.5 h-3.5 text-cp-gold" />
          Envíos a Todo el País • Retiro en Olavarría
        </span>
        <span className="text-white/40">•</span>
        <span className="inline-flex items-center gap-1.5 text-emerald-400">
          <ShieldCheck className="w-3.5 h-3.5" />
          Compra Segura & Atención Personalizada
        </span>
        <span className="text-white/40">•</span>
        <span className="text-cp-gold-light">
          WhatsApp Oficial: 2284 220135
        </span>
        <span className="text-white/40">•</span>
        <span className="text-cp-cream">
          Instagram: @cotizando.pilchas
        </span>
        <span className="text-white/40">•</span>
        {/* Duplicate for infinite marquee effect */}
        <span className="inline-flex items-center gap-1.5 text-cp-gold">
          <Flame className="w-3.5 h-3.5 text-cp-orange" />
          Prendas Únicas Seleccionadas 1 de 1
        </span>
        <span className="text-white/40">•</span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cp-gold" />
          100% Bordado • Cero Estampas • Primeras Marcas
        </span>
        <span className="text-white/40">•</span>
        <span className="inline-flex items-center gap-1.5 text-cp-cream">
          <Truck className="w-3.5 h-3.5 text-cp-gold" />
          Envíos a Todo el País • Retiro en Olavarría
        </span>
      </div>
    </div>
  );
};
