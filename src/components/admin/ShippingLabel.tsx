import React from 'react';
import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import { OrderRecord } from '../../types/cart';
import { CloseButton, Overlay } from '../ui/Overlay';
import { SHIPPING } from './OrdersTab';

const Label: React.FC<{ order: OrderRecord }> = ({ order }) => {
  const c = order.customer ?? {};
  return (
    <div className="w-full max-w-[100mm] border-2 border-black bg-white p-[5mm] text-[3.6mm] leading-snug text-black">
      <div className="flex items-start justify-between gap-3 border-b-2 border-black pb-[3mm]">
        <p><b className="text-[4.6mm]">Cotizando Pilchas</b><br />Olavarría, Buenos Aires, CP 7400<br />WhatsApp 2284 220135</p>
        <b className="text-[5mm]">{order.orderNumber}</b>
      </div>
      <p className="border-b-2 border-black py-[3mm] text-[5mm] font-extrabold">{SHIPPING[c.shippingMethod] ?? 'Envío a coordinar'}</p>
      <div className="border-b-2 border-black py-[4mm]">
        <p>Para</p>
        <p className="text-[7mm] font-extrabold leading-tight">{c.fullName}</p>
        {c.address && <p className="mt-[1.5mm] text-[5mm] font-bold">{c.address}</p>}
        <p className="text-[5mm] font-bold">{[c.city, c.province].filter(Boolean).join(', ')}</p>
        {c.postalCode && <p className="text-[5mm] font-bold">CP {c.postalCode}</p>}
        <p className="mt-[1.5mm]">Tel. {c.phoneWhatsapp}{c.dni ? `, DNI ${c.dni}` : ''}</p>
      </div>
      <ul className="pt-[3mm]">
        {order.items.map((i) => <li key={i.id}>{i.title}, {i.size} ({i.sku})</li>)}
      </ul>
    </div>
  );
};

/** Etiqueta de 10 cm de ancho. Al imprimir sale solo la etiqueta. */
export const ShippingLabel: React.FC<{ order: OrderRecord | null; onClose: () => void }> = ({ order, onClose }) => (
  <>
    <Overlay open={!!order} onClose={onClose} label="Etiqueta de envío" from="right" className="flex w-full max-w-xl flex-col">
      <div className="flex items-center justify-between bg-court px-5 py-3 md:px-8"><h2 className="shout text-5xl text-mango">Etiqueta</h2><CloseButton onClick={onClose} /></div>
      <div className="flex flex-1 flex-col items-start gap-7 px-5 py-8 md:px-8">
        {order && <Label order={order} />}
        <button type="button" className="btn btn-blue" onClick={() => window.print()}><Printer className="h-5 w-5" /> Imprimir</button>
      </div>
    </Overlay>
    {order && createPortal(<div id="imprimir"><Label order={order} /></div>, document.body)}
  </>
);
