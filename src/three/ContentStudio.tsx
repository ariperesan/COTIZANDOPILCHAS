import React, { useState } from 'react';
import type { GarmentStage } from './garment';
import { Product } from '../types/product';
import { NoVideo, download, renderVideo } from './video';

const FORMATS = [
  { id: 'historia', label: 'Historia o reel (9:16)', w: 1080, h: 1920 },
  { id: 'feed', label: 'Publicación (4:5)', w: 1080, h: 1350 },
];
const SECONDS = 8;

/** Herramienta del equipo: baja fotos y videos de la prenda en 3D listos para Instagram. */
export const ContentStudio: React.FC<{ stage: GarmentStage; product: Product; onShowToast: (m: string) => void }> = ({ stage, product, onShowToast }) => {
  const [format, setFormat] = useState(FORMATS[0]);
  const [busy, setBusy] = useState<string | null>(null);

  const prepare = async () => {
    const { w, h } = format;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const logo = new Image();
    logo.src = '/assets/cutouts/logotipo.webp';
    await Promise.all([logo.decode(), document.fonts.load('italic 900 200px "Sofia Sans Extra Condensed"')]);
    const exp = stage.beginExport(w, h);
    const draw = (t: number) => {
      ctx.fillStyle = '#02207a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1f47b8';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.47, w * 0.43, 0, Math.PI * 2);
      ctx.stroke();
      exp.draw(ctx, -0.3 + (t / SECONDS) * Math.PI * 2, t);
      const lw = w * 0.36;
      ctx.drawImage(logo, w * 0.06, h - lw * 0.619 - h * 0.05, lw, lw * 0.619);
      ctx.fillStyle = '#f39a0b';
      ctx.textAlign = 'right';
      ctx.font = 'italic 900 118px "Sofia Sans Extra Condensed"';
      ctx.fillText(`TALLE ${product.size.toUpperCase()}`, w * 0.94, h * 0.945);
    };
    return { canvas, draw, end: exp.end };
  };

  const name = (ext: string) => `${product.sku}-${format.id}.${ext}`;

  const photo = async () => {
    setBusy('Preparando la foto…');
    try {
      const s = await prepare();
      s.draw(0);
      const blob = await new Promise<Blob | null>((r) => s.canvas.toBlob(r, 'image/png'));
      s.end();
      if (!blob) throw new Error('sin imagen');
      download(blob, name('png'));
      onShowToast('Foto descargada');
    } catch (e) {
      console.error(e);
      onShowToast('No se pudo crear la foto. Probá de nuevo.');
    }
    setBusy(null);
  };

  const video = async () => {
    setBusy('Armando el video…');
    try {
      const s = await prepare();
      try {
        const v = await renderVideo(s.canvas, SECONDS, s.draw, (k) => setBusy(`Armando el video: ${Math.round(k * 100)} %`));
        download(v.blob, name(v.ext));
        onShowToast('Video descargado');
      } finally {
        s.end();
      }
    } catch (e) {
      console.error(e);
      onShowToast(e instanceof NoVideo ? e.message : 'No se pudo armar el video. Probá de nuevo.');
    }
    setBusy(null);
  };

  return (
    <section className="bg-cream p-5" aria-label="Contenido para redes">
      <h3 className="text-lg font-extrabold">Contenido para redes</h3>
      <p className="mt-1 text-base">Solo lo ve el equipo. Baja la prenda girando en 3D con el logo.</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        {FORMATS.map((f) => (
          <label key={f.id} className="flex min-h-[2.75rem] cursor-pointer items-center gap-2 font-semibold">
            <input type="radio" name="formato" checked={format.id === f.id} disabled={!!busy} onChange={() => setFormat(f)} className="h-5 w-5 accent-court" />
            {f.label}
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-5" aria-live="polite">
        {busy ? <p className="font-bold">{busy}</p> : (
          <>
            <button type="button" className="btn btn-blue" onClick={video}>Bajar video</button>
            <button type="button" className="btn btn-line" onClick={photo}>Bajar foto</button>
          </>
        )}
      </div>
    </section>
  );
};
