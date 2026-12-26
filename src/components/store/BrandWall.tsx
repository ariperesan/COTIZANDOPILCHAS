import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Product } from '../../types/product';
import { BRANDS, inStock, pieces } from '../../lib/catalog';

const Row: React.FC<{ brand: string; items: Product[]; index: number; onPick: (q: string) => void }> = ({ brand, items, index, onPick }) => {
  const ref = useRef<HTMLLIElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0, 1], index % 2 ? ['9%', '-3%'] : ['-3%', '9%']);
  return (
    <li ref={ref} className="border-t-[3px] border-night last:border-b-[3px]">
      <button type="button" onClick={() => onPick(brand)} className="group relative flex w-full items-center justify-between gap-4 overflow-hidden px-5 py-3 text-left transition-colors hover:bg-court hover:text-mango focus-visible:bg-court focus-visible:text-mango md:px-10">
        <motion.span style={{ x }} className="shout whitespace-nowrap text-[clamp(3.4rem,11.5vw,11rem)]">{brand}</motion.span>
        {items[0] && (
          <img src={items[0].images[0]} alt="" loading="lazy" className="absolute right-[17%] top-1/2 hidden h-[135%] w-52 -translate-y-1/2 rotate-6 scale-90 object-cover opacity-0 transition duration-500 group-hover:rotate-2 group-hover:scale-100 group-hover:opacity-100 md:block" />
        )}
        <span className="relative shrink-0 text-right text-base font-bold md:text-xl">{items.length ? pieces(items.length) : 'Por encargo'}</span>
      </button>
    </li>
  );
};

export const BrandWall: React.FC<{ products: Product[]; onPick: (q: string) => void }> = ({ products, onPick }) => (
  <section id="marcas" className="on-mango relative z-10 overflow-hidden bg-mango py-20 text-night md:py-28">
    <h2 className="mb-10 max-w-[24ch] px-5 text-3xl font-extrabold leading-tight md:mb-14 md:px-10 md:text-5xl">
      Las marcas que se usan en la cancha y en la vereda.
    </h2>
    <ul>
      {BRANDS.map((b, i) => (
        <Row key={b} brand={b} index={i} items={inStock(products, b)} onPick={onPick} />
      ))}
    </ul>
  </section>
);
