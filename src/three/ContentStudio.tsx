import React, { useState } from 'react';
import type { GarmentStage } from './garment';
import { Product } from '../types/product';

const FORMATS = [
  { id: 'historia', label: 'Historia o reel (9:16)', w: 1080, h: 1920 },
  { id: 'feed', label: 'Publicación (4:5)', w: 1080, h: 1350 },
];
const SECONDS = 8;

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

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
    const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(
      (t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)
    );
    if (!type) {
      onShowToast('Este navegador no graba video. Usá Chrome en la computadora.');
      return;
    }
    setBusy('Grabando 8 segundos. Dejá esta pestaña abierta…');
    try {
      const s = await prepare();
      s.draw(0);
      const rec = new MediaRecorder(s.canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 14_000_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const done = new Promise<void>((r) => (rec.onstop = () => r()));
      rec.start();
      const start = performance.now();
      await new Promise<void>((r) => {
        const step = () => {
          const t = (performance.now() - start) / 1000;
          s.draw(Math.min(t, SECONDS));
          if (t < SECONDS) requestAnimationFrame(step);
          else r();
        };
        requestAnimationFrame(step);
      });
      rec.stop();
      await done;
      s.end();
      download(new Blob(chunks, { type }), name(type.includes('mp4') ? 'mp4' : 'webm'));
      onShowToast('Video descargado');
    } catch (e) {
      console.error(e);
      onShowToast('No se pudo grabar el video. Probá de nuevo.');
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
            <button type="button" className="btn btn-blue" onClick={video}>Grabar video</button>
            <button type="button" className="btn btn-line" onClick={photo}>Bajar foto</button>
          </>
        )}
      </div>
    </section>
  );
};
