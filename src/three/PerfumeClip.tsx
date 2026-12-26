import React, { useState } from 'react';
import { Product } from '../types/product';
import type { PerfumeModel } from './anime/bottles';
import { NoVideo, download, renderVideo } from './video';

/** Herramienta del equipo: el clip vertical del personaje con el perfume. */
export const PerfumeClip: React.FC<{ kind: PerfumeModel; product: Product; onShowToast: (m: string) => void }> = ({ kind, product, onShowToast }) => {
  const [busy, setBusy] = useState<string | null>(null);
  const make = async () => {
    setBusy('Preparando la escena…');
    try {
      const { perfumeClip } = await import('./anime/clip');
      const clip = await perfumeClip(kind, product);
      try {
        const v = await renderVideo(clip.canvas, clip.seconds, clip.draw, (k) => setBusy(`Armando el clip: ${Math.round(k * 100)} %`));
        download(v.blob, `${product.sku}-reel.${v.ext}`);
        onShowToast('Clip descargado');
      } finally {
        clip.dispose();
      }
    } catch (e) {
      console.error(e);
      onShowToast(e instanceof NoVideo ? e.message : 'No se pudo armar el clip. Probá de nuevo.');
    }
    setBusy(null);
  };
  return (
    <section className="bg-cream p-5" aria-label="Contenido para redes">
      <h3 className="text-lg font-extrabold">Contenido para redes</h3>
      <p className="mt-1 text-base">Solo lo ve el equipo. Baja un reel vertical de 10 segundos con el personaje y el frasco, sin sonido.</p>
      <div className="mt-4" aria-live="polite">{busy ? <p className="font-bold">{busy}</p> : <button type="button" className="btn btn-blue" onClick={make}>Bajar reel</button>}</div>
    </section>
  );
};
