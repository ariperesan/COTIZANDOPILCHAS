import React, { useState } from 'react';
import { MessageCircle, Printer, Trash2 } from 'lucide-react';
import { useInventory } from '../../context/InventoryContext';
import { OrderRecord } from '../../types/cart';
import { formatDateEs, formatPriceArs } from '../../utils/formatters';
import { ShippingLabel } from './ShippingLabel';
import { Head, Strip, type Ask, type Attempt } from './parts';

export const SHIPPING: Record<string, string> = {
  retiro_olavarria: 'Retira en Olavarría',
  correo_argentino: 'Correo Argentino',
  andreani_sucursal: 'Andreani, a sucursal',
  andreani_domicilio: 'Andreani, a domicilio',
};
const PAYMENT: Record<string, string> = {
  whatsapp_coordinar: 'Pago a coordinar',
  transferencia_completa: 'Transferencia por el total',
  reserva_sena_50: 'Seña del 50%',
  mercadopago: 'Mercado Pago',
};
const STATES: { id: OrderRecord['status']; label: string; on: string }[] = [
  { id: 'pendiente', label: 'Pendiente', on: 'bg-mango text-night' },
  { id: 'confirmado', label: 'Pagado', on: 'bg-court text-white' },
  { id: 'entregado', label: 'Entregado', on: 'bg-night text-white' },
];

export const OrdersTab: React.FC<{ attempt: Attempt; ask: Ask }> = ({ attempt, ask }) => {
  const { orders, updateOrderStatus, deleteOrder } = useInventory();
  const [label, setLabel] = useState<OrderRecord | null>(null);
  const waiting = orders.filter((o) => o.status === 'pendiente').length;
  return (
    <>
      <Head title="Pedidos" />
      {orders.length === 0 ? (
        <p className="mt-6 max-w-[48ch] text-xl leading-snug">Todavía no entró ninguno. Cuando alguien haga un pedido en la tienda aparece acá, con sus datos y la etiqueta para imprimir.</p>
      ) : (
        <>
          <p className="mt-5 text-xl">{waiting === 0 ? 'No hay pagos pendientes.' : waiting === 1 ? 'Hay 1 pedido esperando el pago.' : `Hay ${waiting} pedidos esperando el pago.`}</p>
          <ul className="mt-8 border-t-[3px] border-night">
            {orders.map((o) => {
              const c = o.customer ?? {};
              const phone = (c.phoneWhatsapp ?? '').replace(/\D/g, '');
              return (
                <li key={o.id} className="grid gap-x-8 gap-y-4 border-b-2 border-night/20 py-6 lg:grid-cols-[11rem_minmax(0,1fr)_auto]">
                  <div>
                    <p className="shout text-4xl text-court">{o.orderNumber}</p>
                    <p className="mt-2">{formatDateEs(o.createdAt)}</p>
                    <p className="mt-1 text-xl font-extrabold">{formatPriceArs(o.totalArs)}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-bold">{c.fullName}</p>
                    <p>{[c.address, c.city, c.province, c.postalCode && `CP ${c.postalCode}`].filter(Boolean).join(', ')}</p>
                    <p>{[SHIPPING[c.shippingMethod], PAYMENT[c.paymentPreference]].filter(Boolean).join('. ')}</p>
                    {c.notes && <p className="mt-2 bg-cream px-3 py-2">“{c.notes}”</p>}
                    <ul className="mt-3 list-disc pl-5 marker:text-flame">
                      {o.items.map((i) => <li key={i.id}>{i.title}, {i.size}</li>)}
                    </ul>
                  </div>
                  <div className="flex flex-col items-start gap-4 lg:items-end">
                    <Strip label={`Estado del pedido ${o.orderNumber}`} value={o.status} options={STATES} onChange={(s) => attempt(() => updateOrderStatus(o.id, s), `Pedido ${o.orderNumber}: ${STATES.find((x) => x.id === s)!.label.toLowerCase()}`)} />
                    <div className="flex flex-wrap items-center gap-4 font-bold">
                      <button type="button" onClick={() => setLabel(o)} className="flex items-center gap-2 py-2 underline decoration-mango decoration-[3px] underline-offset-4"><Printer className="h-5 w-5" /> Etiqueta</button>
                      {phone && <a href={`https://wa.me/${phone}?text=${encodeURIComponent(`¡Hola ${c.fullName}! Te escribimos de Cotizando Pilchas por tu pedido ${o.orderNumber}.`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 py-2 underline decoration-mango decoration-[3px] underline-offset-4"><MessageCircle className="h-5 w-5" /> Escribirle</a>}
                      <button type="button" aria-label={`Borrar el pedido ${o.orderNumber}`} title="Borrar" onClick={() => ask({ title: '¿Borramos el pedido?', text: `Se pierden los datos de ${c.fullName}. Lo que reservó sigue reservado: si no se vendió, volvé a ponerlo disponible en Stock.`, yes: 'Borrar pedido', onYes: () => attempt(() => deleteOrder(o.id), 'Pedido borrado') })} className="grid h-11 w-11 place-items-center hover:text-flame"><Trash2 className="h-5 w-5" /></button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <ShippingLabel order={label} onClose={() => setLabel(null)} />
    </>
  );
};
