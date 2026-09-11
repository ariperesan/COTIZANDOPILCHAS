import { MessageCircle, MapPin, ShieldCheck, Sparkles, Flame, Heart, Lock } from 'lucide-react';
import { InstagramIcon } from '../ui/Icons';
import { OFFICIAL_WHATSAPP_PHONE, OFFICIAL_INSTAGRAM } from '../../utils/whatsapp';

interface FooterProps {
  onOpenAdmin: () => void;
  onSelectCategory: (cat: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenAdmin, onSelectCategory }) => {
  return (
    <footer className="bg-cp-dark border-t-2 border-cp-royal/60 relative overflow-hidden text-gray-300">
      
      {/* Background Court Mesh & Radial Aura */}
      <div className="absolute inset-0 bg-court-mesh opacity-30 pointer-events-none" />
      <div className="absolute -bottom-40 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-cp-royal/30 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        
        {/* Top Guarantee Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 pb-12 mb-12 border-b border-cp-dark-border">
          <div className="bg-cp-dark-surface/80 p-4 rounded-xl border border-cp-dark-border hover:border-cp-gold/40 transition-colors">
            <Sparkles className="w-6 h-6 text-cp-gold mb-2" />
            <h4 className="font-heading font-bold text-white text-sm uppercase">100% Bordado</h4>
            <p className="text-xs text-gray-400 mt-1">Cero estampas plásticas. Hilos y parches de máxima durabilidad.</p>
          </div>

          <div className="bg-cp-dark-surface/80 p-4 rounded-xl border border-cp-dark-border hover:border-cp-gold/40 transition-colors">
            <Flame className="w-6 h-6 text-cp-orange mb-2" />
            <h4 className="font-heading font-bold text-white text-sm uppercase">Piezas Únicas 1 de 1</h4>
            <p className="text-xs text-gray-400 mt-1">Prendas seleccionadas a mano, nuevas y vintage sin repetición.</p>
          </div>

          <div className="bg-cp-dark-surface/80 p-4 rounded-xl border border-cp-dark-border hover:border-cp-gold/40 transition-colors">
            <MapPin className="w-6 h-6 text-cp-blue-electric mb-2" />
            <h4 className="font-heading font-bold text-white text-sm uppercase">Envíos a Todo el País</h4>
            <p className="text-xs text-gray-400 mt-1">Desde Olavarría a toda la Argentina por Correo y Andreani.</p>
          </div>

          <div className="bg-cp-dark-surface/80 p-4 rounded-xl border border-cp-dark-border hover:border-cp-gold/40 transition-colors">
            <ShieldCheck className="w-6 h-6 text-emerald-400 mb-2" />
            <h4 className="font-heading font-bold text-white text-sm uppercase">Compra 100% Segura</h4>
            <p className="text-xs text-gray-400 mt-1">Atención directa por WhatsApp y confirmación antes de despachar.</p>
          </div>
        </div>

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
          
          {/* Brand Presentation & Dragon */}
          <div className="md:col-span-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/assets/logos/IMAGOTIPO.jpeg"
                alt="Cotizando Pilchas Logo"
                className="w-16 h-16 rounded-xl object-cover border-2 border-cp-gold/60 shadow-glow-gold"
              />
              <div>
                <span className="font-varsity text-3xl text-cp-cream-light tracking-wider">
                  COTIZANDO<span className="text-cp-gold">.PILCHAS</span>
                </span>
                <p className="font-graffiti text-sm text-cp-orange tracking-wide">
                  Calidad que se ve, actitud que se siente.
                </p>
              </div>
            </div>

            <p className="text-sm text-gray-300 leading-relaxed font-sans mt-1">
              E-commerce independiente nacido de la pasión por el básquetbol retro de los 90s y la cultura urbana del skate. Seleccionamos cuidadosamente prendas únicas originales, con bordados auténticos de primeras marcas mundiales.
            </p>

            <div className="bg-cp-royal-dark/40 border border-cp-gold/30 rounded-xl p-3 flex items-center gap-3 mt-2">
              <img
                src="/assets/merch/BOLSA.jpeg"
                alt="Packaging Oficial Cotizando Pilchas"
                className="w-12 h-16 object-cover rounded-md border border-cp-cream/30"
              />
              <div className="text-xs">
                <span className="text-cp-gold font-bold uppercase tracking-wider block">Packaging Oficial</span>
                <span className="text-gray-300">Cada prenda se entrega en bolsa ecológica exclusiva serigrafiada con nuestro dragón.</span>
              </div>
            </div>
          </div>

          {/* Categories Links */}
          <div className="md:col-span-3">
            <h4 className="font-heading font-bold text-white uppercase text-sm tracking-wider mb-4 border-l-2 border-cp-gold pl-2">
              Categorías de Pilchas
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  onClick={() => onSelectCategory('MUSCULOSAS')}
                  className="hover:text-cp-gold transition-colors flex items-center gap-2"
                >
                  <span className="text-cp-orange">🏀</span> Musculosas Retro (Jordan, Mitchell & Ness)
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectCategory('CAMISETAS')}
                  className="hover:text-cp-gold transition-colors flex items-center gap-2"
                >
                  <span className="text-cp-orange">🎽</span> Camisetas NBA & Vintage
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectCategory('BUZOS')}
                  className="hover:text-cp-gold transition-colors flex items-center gap-2"
                >
                  <span className="text-cp-orange">🛹</span> Buzos & Crewnecks Bordados
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectCategory('CAMPERAS')}
                  className="hover:text-cp-gold transition-colors flex items-center gap-2"
                >
                  <span className="text-cp-orange">🧥</span> Camperas Varsity & Satin
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectCategory('REMERAS')}
                  className="hover:text-cp-gold transition-colors flex items-center gap-2"
                >
                  <span className="text-cp-orange">👕</span> Remeras Heavy Cotton
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectCategory('VICERAS')}
                  className="hover:text-cp-gold transition-colors flex items-center gap-2"
                >
                  <span className="text-cp-orange">🧢</span> Gorras & Viseras Snapback
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectCategory('ZAPATILLAS')}
                  className="hover:text-cp-gold transition-colors flex items-center gap-2"
                >
                  <span className="text-cp-orange">👟</span> Zapatillas (Dunk, Retro)
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Location Info */}
          <div className="md:col-span-4 flex flex-col gap-4">
            <h4 className="font-heading font-bold text-white uppercase text-sm tracking-wider border-l-2 border-cp-gold pl-2">
              Contacto & Redes Oficiales
            </h4>

            <div className="space-y-3 text-sm">
              <a
                href={`https://wa.me/${OFFICIAL_WHATSAPP_PHONE}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 transition-all group"
              >
                <MessageCircle className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
                <div>
                  <span className="block text-xs font-semibold text-emerald-400 uppercase">WhatsApp Oficial</span>
                  <span className="font-bold tracking-wide">+54 9 2284 220135</span>
                </div>
              </a>

              <a
                href={`https://instagram.com/${OFFICIAL_INSTAGRAM.replace('@', '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-purple-950/40 hover:bg-purple-900/60 border border-purple-500/30 text-purple-200 transition-all group"
              >
                <InstagramIcon className="w-5 h-5 text-pink-400 group-hover:scale-110 transition-transform" />
                <div>
                  <span className="block text-xs font-semibold text-pink-400 uppercase">Instagram Oficial</span>
                  <span className="font-bold tracking-wide">{OFFICIAL_INSTAGRAM}</span>
                </div>
              </a>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-cp-dark-surface border border-cp-dark-border text-gray-300">
                <MapPin className="w-5 h-5 text-cp-gold shrink-0" />
                <div className="text-xs">
                  <span className="font-bold text-white block">Olavarría, Buenos Aires, Argentina</span>
                  <span>Punto de entrega local & Despachos a todo el país</span>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar & Staff Link */}
        <div className="mt-12 pt-8 border-t border-cp-dark-border/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p className="flex items-center gap-1">
            © {new Date().getFullYear()} Cotizando Pilchas. Todos los derechos reservados. Hecho con{' '}
            <Heart className="w-3 h-3 text-red-500 fill-red-500 inline" /> para la cultura urbana.
          </p>

          <div className="flex items-center gap-4">
            <span className="text-cp-gold font-mono">NO ES SOLO ROPA, ES TU IDENTIDAD.</span>
            <button
              onClick={onOpenAdmin}
              className="flex items-center gap-1 text-gray-400 hover:text-cp-gold transition-colors text-[11px]"
            >
              <Lock className="w-3 h-3" />
              <span>Acceso Staff</span>
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
