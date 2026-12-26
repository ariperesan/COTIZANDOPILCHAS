import React, { useState } from 'react';
import { useInventory } from '../../context/InventoryContext';
import { download } from '../../three/video';
import { Head, type Ask, type Attempt } from './parts';

export const BackupTab: React.FC<{ attempt: Attempt; ask: Ask; onToast: (m: string) => void }> = ({ attempt, ask, onToast }) => {
  const { exportCatalog, importCatalog, resetCatalog } = useInventory();
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    await work();
    setBusy(false);
  };
  const save = () => attempt(async () => download(new Blob([await exportCatalog()], { type: 'application/json' }), `cotizando-pilchas-${new Date().toISOString().slice(0, 10)}.json`), 'Respaldo descargado');
  const load = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    ask({
      title: '¿Reemplazamos todo?',
      text: `El stock, las promos y los pedidos pasan a ser los de "${file.name}" en todos los dispositivos. Lo cargado después de ese respaldo se pierde.`,
      yes: 'Reemplazar',
      onYes: () => run(async () => {
        try {
          onToast(`Se cargaron ${await importCatalog(await file.text())} productos`);
        } catch (err) {
          console.error(err);
          onToast(err instanceof SyntaxError ? 'Ese archivo no es un respaldo de la tienda.' : 'No se pudo completar. Revisá la conexión y probá de nuevo.');
        }
      }),
    });
  };
  const row = 'grid gap-4 border-b-2 border-night/20 py-7 md:grid-cols-[1fr_auto] md:items-center';
  return (
    <>
      <Head title="Respaldo" />
      <div className="mt-8 border-t-[3px] border-night" aria-busy={busy}>
        <div className={row}>
          <p className="max-w-[56ch] text-lg"><b>Bajar una copia.</b> Guarda en un archivo el stock, las promos y los pedidos. Tiene datos de clientes: no lo compartas.</p>
          <button type="button" disabled={busy} className="btn btn-blue" onClick={() => run(save)}>Bajar copia</button>
        </div>
        <div className={row}>
          <p className="max-w-[56ch] text-lg"><b>Cargar una copia.</b> También sirve para traer lo que estaba en el panel anterior.</p>
          <label className={`btn btn-line cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-court ${busy ? 'pointer-events-none opacity-50' : ''}`}>Elegir archivo<input type="file" accept=".json,application/json" disabled={busy} onChange={load} className="sr-only" /></label>
        </div>
        <div className={row}>
          <p className="max-w-[56ch] text-lg"><b>Volver al catálogo de ejemplo.</b> Reemplaza stock y promos por los del primer día. Los pedidos no se tocan.</p>
          <button type="button" disabled={busy} className="btn btn-line" onClick={() => ask({ title: '¿Volvemos al inicio?', text: 'Se pierde todo el stock y las promos cargadas, en todos los dispositivos. Bajá una copia antes.', yes: 'Volver al ejemplo', onYes: () => run(() => attempt(resetCatalog, 'Quedó el catálogo de ejemplo')) })}>Restaurar</button>
        </div>
      </div>
    </>
  );
};
