import React from 'react';
import { X, Printer, Package, Truck, ShieldCheck, MapPin, Phone, User, Barcode } from 'lucide-react';
import { OrderRecord } from '../../types/cart';
import { formatDateEs } from '../../utils/formatters';

interface ShippingLabelModalProps {
  order: OrderRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ShippingLabelModal: React.FC<ShippingLabelModalProps> = ({ order, isOpen, onClose }) => {
  if (!order || !isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const shippingTitle = {
    retiro_olavarria: 'RETIRO EN PUNTO OLAVARRÍA',
    correo_argentino: 'CORREO ARGENTINO - ENCOMIENDA CLÁSICA',
    andreani_sucursal: 'ANDREANI - ENTREGA EN SUCURSAL',
    andreani_domicilio: 'ANDREANI - ENTREGA A DOMICILIO',
  }[order.customer.shippingMethod];

  return (
    <>
      {/* On-screen Preview Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto animate-fadeIn print:hidden">
        <div className="relative w-full max-w-xl bg-cp-dark-card border-2 border-cp-gold/80 rounded-3xl shadow-2xl overflow-hidden my-auto">
          
          {/* Header */}
          <div className="bg-cp-dark-surface px-6 py-4 border-b border-cp-dark-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-cp-gold" />
              <h3 className="font-varsity text-2xl text-white tracking-wider">
                TICKET DE DESPACHO & ETIQUETA DE ENVÍO
              </h3>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-cp-dark hover:bg-cp-royal text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Ticket Body Preview */}
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            
            <p className="text-xs text-gray-300">
              Esta es la etiqueta oficial lista para imprimir y pegar directamente en la bolsa o caja de despacho:
            </p>

            {/* The Actual Shipping Ticket Card (Designed as thermal label 10x15cm / A6) */}
            <div className="bg-white text-black p-6 rounded-xl border-4 border-black space-y-4 font-mono shadow-md select-text">
              
              {/* Ticket Top: Courier & Barcode */}
              <div className="border-b-2 border-black pb-3 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <img
                      src="/assets/logos/ISOTIPO.jpeg"
                      alt="CP Logo"
                      className="w-10 h-10 object-cover border border-black"
                    />
                    <div>
                      <span className="font-black text-base tracking-wider block font-sans">
                        COTIZANDO PILCHAS
                      </span>
                      <span className="text-[10px] font-bold text-gray-700 block">
                        OLAVARRÍA, BUENOS AIRES • TEL: 2284 220135
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-bold block">PAQUETE:</span>
                  <span className="text-sm font-black bg-black text-white px-2 py-0.5 rounded inline-block">
                    #{order.orderNumber}
                  </span>
                </div>
              </div>

              {/* Courier Banner */}
              <div className="bg-black text-white p-2 text-center rounded font-sans">
                <span className="font-black text-xs uppercase tracking-wider block">
                  {shippingTitle}
                </span>
              </div>

              {/* Sender & Recipient Columns */}
              <div className="grid grid-cols-2 gap-3 border-b-2 border-black pb-3 text-xs">
                
                {/* Remitente */}
                <div className="border-r-2 border-black pr-2 space-y-1">
                  <span className="font-black text-[10px] uppercase block underline">REMITENTE:</span>
                  <p className="font-bold text-xs">COTIZANDO PILCHAS</p>
                  <p className="text-[11px]">Olavarría, Buenos Aires</p>
                  <p className="text-[11px]">CP: 7400</p>
                  <p className="text-[11px]">WhatsApp: 2284 220135</p>
                  <p className="text-[10px] text-gray-600">@cotizando.pilchas</p>
                </div>

                {/* Destinatario */}
                <div className="space-y-1">
                  <span className="font-black text-[10px] uppercase block underline">DESTINATARIO:</span>
                  <p className="font-black text-sm uppercase">{order.customer.fullName}</p>
                  <p className="text-xs font-bold">{order.customer.phoneWhatsapp}</p>
                  <p className="text-xs font-bold leading-tight">
                    {order.customer.address || 'Punto de Entrega / Sucursal'}
                  </p>
                  <p className="text-xs">
                    {order.customer.city}, {order.customer.province}
                  </p>
                  <p className="text-xs font-bold">
                    CP: {order.customer.postalCode || '7400'}
                  </p>
                </div>

              </div>

              {/* Items List Breakdown */}
              <div className="border-b-2 border-black pb-2 text-[11px] space-y-1">
                <span className="font-black text-[10px] uppercase block">CONTENIDO DECLARADO (PIEZAS ÚNICAS):</span>
                <ul className="list-disc pl-4 space-y-0.5">
                  {order.items.map((item, idx) => (
                    <li key={idx}>
                      <strong>{item.brand}</strong> - {item.title} (Talle: {item.size}) [SKU: {item.sku}]
                    </li>
                  ))}
                </ul>
              </div>

              {/* Visual Simulated Barcode */}
              <div className="pt-2 flex flex-col items-center justify-center space-y-1">
                <svg className="h-12 w-48" viewBox="0 0 160 40">
                  <rect x="0" y="0" width="3" height="40" fill="#000" />
                  <rect x="5" y="0" width="1" height="40" fill="#000" />
                  <rect x="8" y="0" width="4" height="40" fill="#000" />
                  <rect x="14" y="0" width="2" height="40" fill="#000" />
                  <rect x="18" y="0" width="1" height="40" fill="#000" />
                  <rect x="21" y="0" width="5" height="40" fill="#000" />
                  <rect x="28" y="0" width="2" height="40" fill="#000" />
                  <rect x="32" y="0" width="3" height="40" fill="#000" />
                  <rect x="37" y="0" width="1" height="40" fill="#000" />
                  <rect x="40" y="0" width="4" height="40" fill="#000" />
                  <rect x="46" y="0" width="2" height="40" fill="#000" />
                  <rect x="50" y="0" width="6" height="40" fill="#000" />
                  <rect x="58" y="0" width="1" height="40" fill="#000" />
                  <rect x="61" y="0" width="3" height="40" fill="#000" />
                  <rect x="66" y="0" width="2" height="40" fill="#000" />
                  <rect x="70" y="0" width="4" height="40" fill="#000" />
                  <rect x="76" y="0" width="1" height="40" fill="#000" />
                  <rect x="79" y="0" width="5" height="40" fill="#000" />
                  <rect x="86" y="0" width="2" height="40" fill="#000" />
                  <rect x="90" y="0" width="3" height="40" fill="#000" />
                  <rect x="95" y="0" width="1" height="40" fill="#000" />
                  <rect x="98" y="0" width="4" height="40" fill="#000" />
                  <rect x="104" y="0" width="2" height="40" fill="#000" />
                  <rect x="108" y="0" width="5" height="40" fill="#000" />
                  <rect x="115" y="0" width="2" height="40" fill="#000" />
                  <rect x="119" y="0" width="3" height="40" fill="#000" />
                  <rect x="124" y="0" width="4" height="40" fill="#000" />
                  <rect x="130" y="0" width="1" height="40" fill="#000" />
                  <rect x="133" y="0" width="5" height="40" fill="#000" />
                  <rect x="140" y="0" width="2" height="40" fill="#000" />
                  <rect x="144" y="0" width="4" height="40" fill="#000" />
                  <rect x="150" y="0" width="2" height="40" fill="#000" />
                  <rect x="154" y="0" width="3" height="40" fill="#000" />
                </svg>
                <span className="text-[10px] font-mono tracking-widest font-bold">
                  *{order.orderNumber}-{order.customer.phoneWhatsapp.slice(-4)}*
                </span>
                <span className="text-[9px] text-gray-500 font-sans">
                  ⚠️ FRÁGIL: INDUMENTARIA DE COLECCIÓN • NO DOBLAR
                </span>
              </div>

            </div>

          </div>

          {/* Action Footer */}
          <div className="bg-cp-dark-surface px-6 py-4 border-t border-cp-dark-border flex items-center justify-between">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-cp-dark text-gray-400 hover:text-white text-xs font-bold uppercase"
            >
              Cerrar
            </button>

            <button
              onClick={handlePrint}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cp-gold to-cp-orange hover:from-cp-orange hover:to-cp-gold text-cp-dark font-heading font-black text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 shadow-street-gold active:scale-95 transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Etiqueta para Pegar</span>
            </button>
          </div>

        </div>
      </div>

      {/* Hidden-offscreen container dedicated to high-fidelity printing without display:none */}
      <div className="absolute top-[-9999px] opacity-0 -z-50 print:static print:opacity-100 print:z-auto print:block print:w-full print:p-4 text-black bg-white">
        <div className="w-[100mm] min-h-[140mm] p-4 border-2 border-black font-mono space-y-3 mx-auto">
          
          <div className="border-b-2 border-black pb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="/assets/logos/ISOTIPO.jpeg" alt="CP" className="w-8 h-8 object-cover border border-black" />
              <div>
                <strong className="text-sm block">COTIZANDO PILCHAS</strong>
                <span className="text-[9px] block">OLAVARRÍA, BS AS • 2284 220135</span>
              </div>
            </div>
            <span className="text-xs font-black bg-black text-white px-2 py-0.5 rounded">
              #{order.orderNumber}
            </span>
          </div>

          <div className="bg-black text-white p-1.5 text-center font-bold text-xs uppercase">
            {shippingTitle}
          </div>

          <div className="grid grid-cols-2 gap-2 border-b-2 border-black pb-2 text-[11px]">
            <div className="border-r border-black pr-1 space-y-0.5">
              <span className="font-bold text-[9px] block underline">REMITENTE:</span>
              <p className="font-bold">COTIZANDO PILCHAS</p>
              <p>Olavarría, Bs. As. (CP 7400)</p>
              <p>WhatsApp: 2284 220135</p>
            </div>
            <div className="space-y-0.5">
              <span className="font-bold text-[9px] block underline">DESTINATARIO:</span>
              <p className="font-black uppercase">{order.customer.fullName}</p>
              <p className="font-bold">{order.customer.phoneWhatsapp}</p>
              <p className="leading-tight">{order.customer.address || 'Punto de entrega'}</p>
              <p>{order.customer.city}, {order.customer.province} (CP {order.customer.postalCode || '7400'})</p>
            </div>
          </div>

          <div className="border-b border-black pb-2 text-[10px] space-y-0.5">
            <strong>PRENDAS:</strong>
            {order.items.map((i, idx) => (
              <p key={idx}>• {i.brand} - {i.title} (Talle {i.size})</p>
            ))}
          </div>

          <div className="pt-2 text-center text-[9px]">
            <p className="font-bold tracking-widest text-xs">*{order.orderNumber}*</p>
            <p className="text-gray-600 mt-1">⚠️ FRÁGIL: INDUMENTARIA DE COLECCIÓN • LISTO PARA PEGAR</p>
          </div>

        </div>
      </div>
    </>
  );
};
