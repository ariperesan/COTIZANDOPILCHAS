import React from 'react';
import { InstagramIcon } from '../ui/Icons';
import { MessageCircle } from 'lucide-react';
import { OFFICIAL_INSTAGRAM, OFFICIAL_WHATSAPP_PHONE } from '../../utils/whatsapp';

export const Footer: React.FC<{ onOpenAdmin: () => void }> = ({ onOpenAdmin }) => (
  <footer className="bg-night px-5 pb-24 pt-20 text-white md:px-10 md:pt-28">
    <div className="mx-auto grid max-w-[1500px] gap-14 md:grid-cols-[1fr_auto] md:items-end">
      <img src="/assets/cutouts/logotipo.webp" alt="Cotizando Pilchas" loading="lazy" className="w-full max-w-[640px]" />
      <div className="flex flex-col gap-4 text-xl font-bold md:items-end">
        <a className="flex items-center gap-3 hover:text-mango" href={`https://wa.me/${OFFICIAL_WHATSAPP_PHONE}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-6 w-6 text-mango" /> 2284 220135</a>
        <a className="flex items-center gap-3 hover:text-mango" href={`https://instagram.com/${OFFICIAL_INSTAGRAM.replace('@', '')}`} target="_blank" rel="noopener noreferrer"><InstagramIcon className="h-6 w-6 text-mango" /> {OFFICIAL_INSTAGRAM}</a>
        <p className="font-medium text-cream">Olavarría, Buenos Aires. Envíos a todo el país.</p>
      </div>
    </div>
    <div className="mx-auto mt-16 flex max-w-[1500px] flex-col gap-4 border-t-2 border-court pt-6 text-sm text-cream md:flex-row md:items-start md:justify-between">
      <p className="max-w-[80ch]">
        © {new Date().getFullYear()} Cotizando Pilchas. Tienda independiente de ropa seleccionada. Las marcas y los nombres de equipos pertenecen a sus dueños y se usan solo para describir cada prenda.
      </p>
      <button type="button" onClick={onOpenAdmin} className="self-start underline underline-offset-4 hover:text-mango">Acceso del equipo</button>
    </div>
  </footer>
);
