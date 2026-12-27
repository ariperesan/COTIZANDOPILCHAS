import React from 'react';
import { motion } from 'motion/react';
import { WORLDS } from '../../lib/worlds';
import { World } from '../../types/product';

/** Cambia de sección; queda siempre a mano, abajo. */
export const WorldSwitch: React.FC<{ world: World; onWorld: (w: World) => void }> = ({ world, onWorld }) => (
  <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-40 flex justify-center md:bottom-4">
    <ul className="flex w-full bg-night md:w-auto">
      {WORLDS.map((w) => (
        <li key={w.id} className="flex-1">
          <button type="button" aria-current={w.id === world ? 'page' : undefined} onClick={() => onWorld(w.id)} className={`relative isolate flex h-14 w-full items-center justify-center px-1 text-[0.86rem] font-extrabold md:text-base outline-offset-[-3px] md:h-12 md:px-7 ${w.id === world ? 'text-night' : 'text-white hover:text-mango'}`}>
            {w.id === world && <motion.span layoutId="mundo" className="absolute inset-0 -z-10 bg-mango" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
            {w.label}
          </button>
        </li>
      ))}
    </ul>
  </nav>
);
