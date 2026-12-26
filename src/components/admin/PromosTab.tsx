import React, { useState } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { useInventory } from '../../context/InventoryContext';
import { CATEGORIES } from '../../lib/catalog';
import { BannerSlide } from '../../types/promo';
import { CloseButton, Overlay } from '../ui/Overlay';
import { readFile } from './ProductForm';
import { Head, Strip, type Ask, type Attempt } from './parts';

const EMPTY = { title: '', subtitle: '', buttonText: 'Ver', targetCategory: 'TODAS', imageUrl: '' };
const label = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

const Form: React.FC<{ banner: BannerSlide | null; attempt: Attempt; onClose: () => void }> = ({ banner, attempt, onClose }) => {
  const { banners, saveBanner } = useInventory();
  const [f, setF] = useState({ ...EMPTY, ...banner, imageUrl: banner?.imageUrl ?? '' });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof EMPTY, v: string) => setF((old) => ({ ...old, [k]: v }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const next: BannerSlide = {
      tag: '', bgGradient: '', active: true, order: Math.max(0, ...banners.map((b) => b.order)) + 1, ...banner,
      id: banner?.id ?? `banner-${crypto.randomUUID()}`,
      title: f.title.trim(), subtitle: f.subtitle.trim(), buttonText: f.buttonText.trim(), targetCategory: f.targetCategory, imageUrl: f.imageUrl || undefined,
    };
    const ok = await attempt(() => saveBanner(next), 'Promo guardada');
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <form onSubmit={submit} className="flex min-h-full flex-col">
      <div className="flex items-center justify-between bg-court px-5 py-3 md:px-8"><h2 className="shout text-5xl text-mango">{banner ? 'Editar promo' : 'Nueva promo'}</h2><CloseButton onClick={onClose} /></div>
      <div className="flex-1 space-y-5 px-5 py-8 md:px-8">
        <label className="block font-bold">Título<input required maxLength={60} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="20% en buzos hasta el domingo" className="field mt-1 font-normal" /></label>
        <label className="block font-bold">Texto<textarea rows={3} maxLength={160} value={f.subtitle} onChange={(e) => set('subtitle', e.target.value)} className="field mt-1 font-normal" /></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block font-bold">Botón<input required value={f.buttonText} onChange={(e) => set('buttonText', e.target.value)} className="field mt-1 font-normal" /></label>
          <label className="block font-bold">Lleva a
            <select value={f.targetCategory} onChange={(e) => set('targetCategory', e.target.value)} className="field mt-1 font-normal">
              {CATEGORIES.filter((c) => c.id !== 'PERFUMES').map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
        </div>
        <div className="flex items-center gap-4">
          {f.imageUrl && <img src={f.imageUrl} alt="" className="h-28 w-24 object-cover" />}
          <label className="btn btn-line cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-court"><ImagePlus className="h-5 w-5" /> {f.imageUrl ? 'Cambiar imagen' : 'Subir imagen'}
            <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) set('imageUrl', await readFile(file)); }} />
          </label>
        </div>
      </div>
      <div className="flex gap-5 bg-cream px-7 py-4 md:px-10">
        <button type="submit" disabled={saving} className="btn btn-blue">{saving ? 'Guardando…' : 'Guardar promo'}</button>
        <button type="button" onClick={onClose} className="btn btn-line">Cancelar</button>
      </div>
    </form>
  );
};

export const PromosTab: React.FC<{ attempt: Attempt; ask: Ask }> = ({ attempt, ask }) => {
  const { banners, saveBanner, deleteBanner } = useInventory();
  const [editing, setEditing] = useState<BannerSlide | 'nueva' | null>(null);
  return (
    <>
      <Head title="Promos"><button type="button" className="btn" onClick={() => setEditing('nueva')}><Plus className="h-5 w-5" /> Nueva promo</button></Head>
      <p className="mt-5 max-w-[56ch] text-xl leading-snug">Las prendidas se ven arriba del catálogo, en la sección donde esté esa categoría.</p>
      <ul className="mt-8 grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
        {banners.map((b) => (
          <li key={b.id} className="flex flex-col">
            <button type="button" onClick={() => setEditing(b)} aria-label={`Editar ${b.title}`} className={`group flex flex-1 items-stretch bg-court text-left text-white ${b.active ? '' : 'opacity-50 grayscale'}`}>
              {b.imageUrl && <img src={b.imageUrl} alt="" className="w-28 shrink-0 object-cover" />}
              <span className="flex flex-col gap-2 p-5">
                <span className="shout text-3xl text-mango">{b.title}</span>
                <span className="leading-snug">{b.subtitle}</span>
                <span className="mt-auto pt-1 font-bold">{b.buttonText}, lleva a {label(b.targetCategory)}</span>
              </span>
            </button>
            <div className="mt-3 flex items-center justify-between">
              <Strip label={`Promo ${b.title}`} value={b.active ? 'si' : 'no'} options={[{ id: 'si', label: 'Prendida', on: 'bg-mango text-night' }, { id: 'no', label: 'Apagada', on: 'bg-night text-white' }]} onChange={(v) => attempt(() => saveBanner({ ...b, active: v === 'si' }), v === 'si' ? 'Promo prendida' : 'Promo apagada')} />
              <button type="button" aria-label={`Borrar ${b.title}`} title="Borrar" onClick={() => ask({ title: '¿La borramos?', text: `"${b.title}" se borra para siempre. Si la vas a volver a usar, mejor apagala.`, yes: 'Borrar promo', onYes: () => attempt(() => deleteBanner(b.id), 'Promo borrada') })} className="grid h-11 w-11 place-items-center hover:text-flame"><Trash2 className="h-5 w-5" /></button>
            </div>
          </li>
        ))}
      </ul>
      <Overlay open={!!editing} onClose={() => setEditing(null)} label="Promo" from="right" className="w-full max-w-xl">
        <Form banner={editing === 'nueva' ? null : editing} attempt={attempt} onClose={() => setEditing(null)} />
      </Overlay>
    </>
  );
};
