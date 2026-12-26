import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity, type MotionValue } from 'motion/react';
import { Product } from '../../types/product';
import { TEAMS, inStock, pieces } from '../../lib/catalog';
import { scrollToY } from '../../lib/scroll';
import { Skyline } from './Skyline';

const Banner: React.FC<{ team: (typeof TEAMS)[number]; count: number; swing: MotionValue<number>; onPick: () => void; onFocus: (el: HTMLElement) => void }> = ({ team, count, swing, onPick, onFocus }) => (
  <motion.li style={{ rotate: swing, transformOrigin: '50% 0' }} className="relative shrink-0">
    <span className="absolute -top-8 left-8 h-8 w-[3px] bg-cream/50" />
    <span className="absolute -top-8 right-8 h-8 w-[3px] bg-cream/50" />
    <button
      type="button"
      onClick={onPick}
      onFocus={(e) => onFocus(e.currentTarget)}
      className="group relative block h-[min(56svh,520px)] w-[min(68vw,330px)] text-left outline-offset-8"
      style={{ color: team.fg }}
    >
      <span className="absolute inset-0 transition-[filter] duration-300 group-hover:brightness-110" style={{ background: team.bg, clipPath: 'polygon(0 0,100% 0,100% 84%,50% 100%,0 84%)' }} />
      <span className="absolute inset-x-4 top-4 h-1.5" style={{ background: team.fg }} />
      <span className="relative flex h-[80%] flex-col justify-between px-6 pt-9">
        <span className="text-xl font-bold">{team.city}</span>
        <span style={{ fontSize: `calc((min(68vw, 330px) - 48px) * ${Math.min(0.56, 2.2 / team.name.length)})` }} className="shout block origin-left transition-transform duration-500 group-hover:scale-105">{team.name}</span>
        <span className="text-lg font-bold">{count ? pieces(count) : 'Por encargo'}</span>
      </span>
    </button>
  </motion.li>
);

export const TeamRafters: React.FC<{ products: Product[]; onPick: (q: string) => void }> = ({ products, onPick }) => {
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  const [travel, setTravel] = useState(0);

  useEffect(() => {
    const measure = () => track.current && setTravel(Math.max(0, track.current.scrollWidth - window.innerWidth));
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const { scrollYProgress, scrollY } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -travel]);
  const sky = useTransform(scrollYProgress, [0, 1], ['0%', '-12%']);
  const swing = useSpring(useTransform(useVelocity(scrollY), [-2500, 0, 2500], [-7, 0, 7]), { stiffness: 60, damping: 7 });

  // Con teclado, llevar la página hasta la bandera enfocada.
  const reveal = (el: HTMLElement) => {
    if (reduced || !ref.current || !el.matches(':focus-visible')) return;
    const li = el.closest('li') as HTMLElement;
    const goal = Math.min(travel, Math.max(0, li.offsetLeft - window.innerWidth / 2 + li.offsetWidth / 2));
    requestAnimationFrame(() => {
      const box = track.current?.parentElement;
      if (box) box.scrollLeft = 0;
      scrollToY(ref.current!.offsetTop + goal);
    });
  };

  return (
    <section ref={ref} id="equipos" className="relative bg-night" style={reduced ? undefined : { height: `calc(100svh + ${travel}px)` }}>
      <div className={`flex flex-col overflow-hidden ${reduced ? 'py-16' : 'sticky top-0 h-[100svh]'}`}>
        <motion.div style={reduced ? undefined : { x: sky }} className="absolute bottom-0 left-0 h-[80svh] w-[114%]">
          <Skyline className="h-full w-full" />
        </motion.div>
        <div className="relative z-10 flex flex-col gap-3 px-5 pb-10 pt-24 md:flex-row md:items-end md:justify-between md:px-10 md:pt-28">
          <h2 className="shout text-[clamp(3.4rem,8vw,7.5rem)] text-mango">Elegí tu equipo</h2>
          <p className="max-w-[38ch] text-lg font-medium leading-snug text-cream">
            Tocá una bandera para ver lo que hay. Si no hay nada colgado de tu equipo, te lo buscamos.
          </p>
        </div>
        <div className={`relative ${reduced ? 'overflow-x-auto pt-6' : ''}`}>
          <motion.ul ref={track} style={reduced ? undefined : { x }} className="flex w-max gap-6 px-5 md:gap-9 md:px-10">
            {TEAMS.map((t) => (
              <Banner key={t.name} team={t} count={inStock(products, t.name).length} swing={swing} onPick={() => onPick(t.name)} onFocus={reveal} />
            ))}
          </motion.ul>
        </div>
      </div>
    </section>
  );
};
