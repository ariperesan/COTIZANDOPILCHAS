import React from 'react';
import { MessageCircle } from 'lucide-react';
import { InstagramIcon } from '../ui/Icons';
import { CloseButton, Overlay } from '../ui/Overlay';
import { WORLDS } from '../../lib/worlds';
import { CATEGORIES } from '../../lib/catalog';
import { ProductCategory, World } from '../../types/product';
import { OFFICIAL_INSTAGRAM, OFFICIAL_WHATSAPP_PHONE } from '../../utils/whatsapp';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  counts: Record<string, number>;
  world: World;
  onWorld: (w: World) => void;
  onCategory: (c: ProductCategory | 'TODAS') => void;
  onGo: (id: string) => void;
}

export const MenuDrawer: React.FC<MenuDrawerProps> = ({ open, onClose, counts, world, onWorld, onCategory, onGo }) => (
  <Overlay open={open} onClose={onClose} label="Menú" from="left" className="flex w-full max-w-md flex-col !bg-mango">
    <div className="flex justify-end p-3 md:p-4">
      <CloseButton onClick={onClose} />
    </div>
    <nav className="flex-1 px-6 pb-8 md:px-9">
      <ul>
        {WORLDS.map((w) => (
          <li key={w.id}>
            <button type="button" aria-current={w.id === world ? 'page' : undefined} onClick={() => onWorld(w.id)} className="group w-full py-1.5 text-left">
              <span className={`shout block text-[4.6rem] transition-transform duration-300 group-hover:translate-x-3 ${w.id === world ? 'text-court' : ''}`}>{w.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <ul className="mt-6 border-t-[3px] border-night pt-4">
        {CATEGORIES.filter((c) => c.id !== 'TODAS' && c.id !== 'PERFUMES' && counts[c.id]).map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onCategory(c.id)} className="group flex w-full items-baseline justify-between py-1 text-left">
              <span className="shout text-[2.5rem] transition-transform duration-300 group-hover:translate-x-3 group-hover:text-court">{c.label}</span>
              <span className="text-lg font-bold">{counts[c.id] ?? 0}</span>
            </button>
          </li>
        ))}
      </ul>
      <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-lg font-bold">
        {[...(world === 'perfumes' ? [] : [['marcas', 'Marcas']]), ...(world === 'basquet' ? [['equipos', 'Equipos NBA']] : []), ['como-comprar', 'Cómo comprar']].map(([id, t]) => (
          <li key={id}><button type="button" onClick={() => onGo(id)} className="py-1 underline decoration-2 underline-offset-4 hover:text-court">{t}</button></li>
        ))}
      </ul>
    </nav>
    <div className="flex flex-wrap gap-x-6 gap-y-2 bg-night px-6 py-5 font-bold text-white md:px-9">
      <a className="flex items-center gap-2 py-1 hover:text-mango" href={`https://wa.me/${OFFICIAL_WHATSAPP_PHONE}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-5 w-5" /> 2284 220135</a>
      <a className="flex items-center gap-2 py-1 hover:text-mango" href={`https://instagram.com/${OFFICIAL_INSTAGRAM.replace('@', '')}`} target="_blank" rel="noopener noreferrer"><InstagramIcon className="h-5 w-5" /> {OFFICIAL_INSTAGRAM}</a>
    </div>
  </Overlay>
);
