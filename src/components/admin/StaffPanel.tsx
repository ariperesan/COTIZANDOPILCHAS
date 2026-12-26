import React, { useState } from 'react';
import { Clapperboard, HardDriveDownload, LogOut, Megaphone, Package, Shirt, Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useInventory } from '../../context/InventoryContext';
import { Product } from '../../types/product';
import { BackupTab } from './BackupTab';
import { MediaTab } from './MediaTab';
import { OrdersTab } from './OrdersTab';
import { PromosTab } from './PromosTab';
import { StockTab } from './StockTab';
import { Confirm, type Attempt, type Question } from './parts';

const TABS = [
  { id: 'stock', label: 'Stock', icon: Shirt },
  { id: 'pedidos', label: 'Pedidos', icon: Package },
  { id: 'promos', label: 'Promos', icon: Megaphone },
  { id: 'redes', label: 'Redes', icon: Clapperboard },
  { id: 'respaldo', label: 'Respaldo', icon: HardDriveDownload },
] as const;

export const StaffPanel: React.FC<{ onClose: () => void; onView: (p: Product) => void; onToast: (m: string) => void }> = ({ onClose, onView, onToast }) => {
  const { logoutAdmin } = useAuth();
  const { orders, loading, failed, refreshProducts } = useInventory();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('stock');
  const [question, setQuestion] = useState<Question | null>(null);
  const waiting = orders.filter((o) => o.status === 'pendiente').length;

  const attempt: Attempt = async (change, done) => {
    try {
      await change();
      onToast(done);
      return true;
    } catch (err) {
      console.error(err);
      onToast('No se guardó. Revisá la conexión y probá de nuevo.');
      return false;
    }
  };
  const side = 'flex min-h-[3rem] items-center gap-3 px-4 text-left font-bold text-white hover:text-mango lg:w-full';

  return (
    <div className="on-light min-h-screen bg-cream-light text-night lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 z-30 flex flex-col bg-night lg:h-screen lg:py-6">
        <div className="flex items-center justify-between lg:block">
          <img src="/assets/cutouts/logotipo.webp" alt="Cotizando Pilchas" className="ml-4 h-12 w-auto lg:mb-8 lg:h-24" />
          <div className="flex lg:hidden">
            <button type="button" className={side} onClick={onClose}><Store className="h-5 w-5" /> Tienda</button>
            <button type="button" className={side} aria-label="Cerrar sesión" onClick={() => { logoutAdmin(); onClose(); }}><LogOut className="h-5 w-5" /></button>
          </div>
        </div>
        <nav aria-label="Panel del equipo" className="no-bar flex overflow-x-auto lg:flex-1 lg:flex-col">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => { setTab(t.id); window.scrollTo(0, 0); }} className={`flex min-h-[3.2rem] shrink-0 items-center gap-3 px-4 text-lg font-extrabold outline-offset-[-3px] ${tab === t.id ? 'bg-mango text-night' : 'text-white hover:text-mango'}`}>
              <t.icon className="hidden h-5 w-5 sm:block" /> {t.label}
              {t.id === 'pedidos' && waiting > 0 && <span className={`px-2 text-base ${tab === t.id ? 'bg-night text-white' : 'bg-mango text-night'}`}>{waiting}</span>}
            </button>
          ))}
        </nav>
        <div className="hidden lg:block">
          <button type="button" className={side} onClick={onClose}><Store className="h-5 w-5" /> Ver la tienda</button>
          <button type="button" className={side} onClick={() => { logoutAdmin(); onClose(); }}><LogOut className="h-5 w-5" /> Cerrar sesión</button>
        </div>
      </aside>
      <main className="min-w-0 px-5 pb-24 pt-8 md:px-10 md:pt-12">
        {loading ? <p className="text-xl font-semibold">Cargando el stock…</p> : failed ? (
          <div className="flex flex-col items-start gap-5">
            <p className="text-xl font-semibold">No pudimos leer el stock. Revisá la conexión.</p>
            <button type="button" className="btn btn-blue" onClick={refreshProducts}>Probar de nuevo</button>
          </div>
        ) : (
          <>
            {tab === 'stock' && <StockTab attempt={attempt} ask={setQuestion} onView={onView} />}
            {tab === 'pedidos' && <OrdersTab attempt={attempt} ask={setQuestion} />}
            {tab === 'promos' && <PromosTab attempt={attempt} ask={setQuestion} />}
            {tab === 'redes' && <MediaTab onView={onView} onToast={onToast} />}
            {tab === 'respaldo' && <BackupTab attempt={attempt} ask={setQuestion} onToast={onToast} />}
          </>
        )}
      </main>
      <Confirm q={question} onClose={() => setQuestion(null)} />
    </div>
  );
};
