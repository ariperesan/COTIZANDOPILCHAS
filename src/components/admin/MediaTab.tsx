import React from 'react';
import { useInventory } from '../../context/InventoryContext';
import { PerfumeClip } from '../../three/PerfumeClip';
import { bottleFor, modelFor } from '../../three/models';
import { Product } from '../../types/product';
import { Head } from './parts';

export const MediaTab: React.FC<{ onView: (p: Product) => void; onToast: (m: string) => void }> = ({ onView, onToast }) => {
  const { products } = useInventory();
  const items = products.filter((p) => modelFor(p.sku) || bottleFor(p.sku));
  return (
    <>
      <Head title="Redes" />
      <p className="mt-5 max-w-[56ch] text-xl leading-snug">Videos y fotos listos para Instagram, hechos con los modelos 3D. Se arman en esta computadora: conviene Chrome.</p>
      <ul className="mt-8 grid gap-8 lg:grid-cols-2">
        {items.map((p) => {
          const bottle = bottleFor(p.sku);
          return (
            <li key={p.id} className="flex flex-col">
              <h2 className="mb-3 text-2xl font-extrabold">{p.title}</h2>
              {bottle ? <PerfumeClip kind={bottle} product={p} onShowToast={onToast} /> : (
                <section className="bg-cream p-5">
                  <h3 className="text-lg font-extrabold">Prenda girando en 3D</h3>
                  <p className="mt-1">Video de 8 segundos o foto, vertical o 4:5. Se baja desde la ficha de la prenda.</p>
                  <button type="button" className="btn btn-blue mt-4" onClick={() => onView(p)}>Abrir la ficha</button>
                </section>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
};
