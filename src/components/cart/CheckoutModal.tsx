import React, { useState } from 'react';
import { Check, Copy, MessageCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCart } from '../../context/CartContext';
import { useInventory } from '../../context/InventoryContext';
import { CheckoutCustomerData, ShippingMethod, PaymentPreference, OrderRecord } from '../../types/cart';
import { formatPriceArs } from '../../utils/formatters';
import { generateCartOrderWhatsAppUrl } from '../../utils/whatsapp';
import { placeOrder, type OrderProblem } from '../../db/store';
import { NotConnectedError } from '../../db/supabase';
import { CloseButton, Overlay } from '../ui/Overlay';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  onShowToast,
}) => {
  const { cart, cartTotal, clearCart } = useCart();
  const { refreshProducts } = useInventory();

  const [formData, setFormData] = useState<CheckoutCustomerData>({
    fullName: '',
    phoneWhatsapp: '',
    email: '',
    city: 'Olavarría',
    province: 'Buenos Aires',
    address: '',
    postalCode: '7400',
    shippingMethod: 'retiro_olavarria',
    paymentPreference: 'whatsapp_coordinar',
    notes: '',
  });

  const [copiedAlias, setCopiedAlias] = useState(false);
  const [copiedCbu, setCopiedCbu] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);

  const BANK_ALIAS = 'COTIZANDO.PILCHAS';
  const BANK_CBU = '0140338903678901234567';
  const BANK_NAME = 'Banco Provincia / MP';
  const HOLDER_NAME = 'Cotizando Pilchas';

  const handleCopyAlias = () => {
    navigator.clipboard.writeText(BANK_ALIAS);
    setCopiedAlias(true);
    onShowToast('Alias copiado');
    setTimeout(() => setCopiedAlias(false), 2500);
  };

  const handleCopyCbu = () => {
    navigator.clipboard.writeText(BANK_CBU);
    setCopiedCbu(true);
    onShowToast('CBU copiado');
    setTimeout(() => setCopiedCbu(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.fullName.trim() || !formData.phoneWhatsapp.trim()) {
      onShowToast('Completá tu nombre y tu WhatsApp para seguir.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Reserva y pedido van juntos en la base: si otra persona se adelantó, no se reserva nada.
      const order = await placeOrder(cart.map((i) => i.product.id), cartTotal, formData);

      // Celebración de confetti callejero
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#e88c09', '#032677', '#ff5500', '#f6dbaf'],
      });

      // Preparar link a WhatsApp
      const waUrl = generateCartOrderWhatsAppUrl(order.items, order.customer, order.totalArs, order.orderNumber);

      // Mostrar pantalla de éxito
      setCompletedOrder(order);
      clearCart();
      refreshProducts();

      // Abrir WhatsApp automáticamente
      setTimeout(() => {
        window.open(waUrl, '_blank');
      }, 700);

    } catch (err) {
      console.error('Error procesando pedido:', err);
      const problem = (err as { message?: string })?.message as OrderProblem | undefined;
      if (err instanceof NotConnectedError) {
        onShowToast('Todavía no tomamos pedidos por la web. Escribinos por WhatsApp.');
      } else if (problem === 'prenda_no_disponible') {
        await refreshProducts();
        onShowToast('Alguien reservó una de tus prendas recién. La sacamos del carrito; revisá el pedido.');
      } else if (problem === 'precio_cambiado') {
        await refreshProducts();
        onShowToast('Cambió el precio de una prenda. Revisá el total antes de enviar.');
      } else if (problem === 'datos_invalidos') {
        onShowToast('Revisá tu nombre y tu número de WhatsApp.');
      } else {
        onShowToast('No se pudo guardar el pedido. Probá de nuevo.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const set = (patch: Partial<CheckoutCustomerData>) => setFormData((f) => ({ ...f, ...patch }));
  const close = () => {
    setCompletedOrder(null);
    onClose();
  };
  const bank = formData.paymentPreference === 'transferencia_completa' || formData.paymentPreference === 'reserva_sena_50';

  return (
    <Overlay open={isOpen} onClose={close} label="Hacer el pedido" from="right" className="w-full max-w-2xl">
      <div className="sticky top-0 z-10 flex items-center justify-between bg-court p-3 pl-6 text-white md:p-4 md:pl-10">
        <h2 className="shout text-4xl text-mango md:text-5xl">{completedOrder ? 'Pedido listo' : 'Hacer el pedido'}</h2>
        <CloseButton onClick={close} />
      </div>

      {completedOrder ? (
        <div className="flex flex-col gap-6 px-6 py-12 md:px-10">
          <p className="shout text-6xl text-court">Gracias, {completedOrder.customer.fullName.split(' ')[0]}</p>
          <p className="max-w-[48ch] text-lg">
            Tu pedido es el <strong>{completedOrder.orderNumber}</strong> por <strong>{formatPriceArs(completedOrder.totalArs)}</strong>. Mandá el mensaje que se abrió en WhatsApp para que te confirmemos la prenda y el pago.
          </p>
          <div className="flex flex-wrap gap-5">
            <a href={generateCartOrderWhatsAppUrl(completedOrder.items, completedOrder.customer, completedOrder.totalArs, completedOrder.orderNumber)} target="_blank" rel="noopener noreferrer" className="btn"><MessageCircle className="h-5 w-5" /> Abrir WhatsApp</a>
            <button type="button" onClick={close} className="btn btn-line">Volver a la tienda</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-10 px-6 py-8 md:px-10">
          <ul className="border-b-[3px] border-night pb-4 text-lg">
            {cart.map(({ product }) => (
              <li key={product.id} className="flex justify-between gap-6 py-1"><span>{product.title}{product.category === 'PERFUMES' ? '' : `, talle ${product.size}`}</span><span className="font-bold">{formatPriceArs(product.priceArs)}</span></li>
            ))}
            <li className="mt-3 flex items-baseline justify-between"><span className="font-bold">Total</span><span className="shout text-5xl text-court">{formatPriceArs(cartTotal)}</span></li>
          </ul>

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-4 text-2xl font-extrabold">Tus datos</legend>
            <Field label="Nombre y apellido"><input className="field" required autoComplete="name" value={formData.fullName} onChange={(e) => set({ fullName: e.target.value })} /></Field>
            <Field label="WhatsApp"><input className="field" required type="tel" autoComplete="tel" placeholder="2284 556677" value={formData.phoneWhatsapp} onChange={(e) => set({ phoneWhatsapp: e.target.value })} /></Field>
          </fieldset>

          <fieldset>
            <legend className="mb-4 text-2xl font-extrabold">Entrega</legend>
            <Options name="shippingMethod" value={formData.shippingMethod} onChange={(v) => set({ shippingMethod: v as ShippingMethod })} options={[
              ['retiro_olavarria', 'Retiro en Olavarría', 'Gratis, en un punto céntrico'],
              ['correo_argentino', 'Correo Argentino', 'A sucursal o a domicilio'],
              ['andreani_sucursal', 'Andreani a sucursal', 'Con seguimiento'],
              ['andreani_domicilio', 'Andreani a domicilio', 'Con seguimiento'],
            ]} />
            {formData.shippingMethod !== 'retiro_olavarria' && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Localidad"><input className="field" required value={formData.city} onChange={(e) => set({ city: e.target.value })} /></Field>
                <Field label="Provincia"><input className="field" required value={formData.province} onChange={(e) => set({ province: e.target.value })} /></Field>
                <Field label="Calle y altura"><input className="field" autoComplete="street-address" value={formData.address} onChange={(e) => set({ address: e.target.value })} /></Field>
                <Field label="Código postal"><input className="field" required autoComplete="postal-code" value={formData.postalCode} onChange={(e) => set({ postalCode: e.target.value })} /></Field>
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend className="mb-4 text-2xl font-extrabold">Pago</legend>
            <Options name="paymentPreference" value={formData.paymentPreference} onChange={(v) => set({ paymentPreference: v as PaymentPreference })} options={[
              ['whatsapp_coordinar', 'Lo coordino por WhatsApp', 'Hablás directo con nosotros'],
              ['transferencia_completa', 'Transferencia', 'Pagás el total ahora'],
              ['reserva_sena_50', 'Seña del 50%', `Reservás 24 horas con ${formatPriceArs(cartTotal / 2)}`],
              ['mercadopago', 'Mercado Pago', 'Dinero en cuenta o tarjeta'],
            ]} />
            {bank && (
              <div className="mt-4 bg-cream p-5">
                <p>{BANK_NAME}, a nombre de <strong>{HOLDER_NAME}</strong></p>
                {([['Alias', BANK_ALIAS, handleCopyAlias, copiedAlias], ['CBU', BANK_CBU, handleCopyCbu, copiedCbu]] as const).map(([k, v, copy, ok]) => (
                  <div key={k} className="mt-2 flex items-center justify-between gap-3 border-t border-night/25 pt-2">
                    <span className="min-w-0 break-all">{k}: <strong>{v}</strong></span>
                    <button type="button" onClick={copy} aria-label={`Copiar ${k}`} className="grid h-11 w-11 shrink-0 place-items-center bg-night text-white hover:bg-court">{ok ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}</button>
                  </div>
                ))}
                <p className="mt-3">Mandanos el comprobante por WhatsApp al enviar el pedido.</p>
              </div>
            )}
          </fieldset>

          <Field label="Aclaraciones (opcional)"><textarea rows={2} className="field" value={formData.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>

          <div>
            <button type="submit" disabled={isSubmitting || cart.length === 0} className="btn mx-2 w-[calc(100%-1rem)] !min-h-[3.6rem] text-lg"><MessageCircle className="h-5 w-5" /> Enviar pedido por WhatsApp</button>
            <p className="mt-3 text-center">Se abre WhatsApp con el pedido ya escrito.</p>
          </div>
        </form>
      )}
    </Overlay>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block"><span className="mb-1.5 block font-semibold">{label}</span>{children}</label>
);

const Options: React.FC<{ name: string; value: string; onChange: (v: string) => void; options: [string, string, string][] }> = ({ name, value, onChange, options }) => (
  <div className="grid gap-3 sm:grid-cols-2">
    {options.map(([id, title, note]) => (
      <label key={id} className={`flex cursor-pointer gap-3 border-2 p-4 ${value === id ? 'border-court bg-court text-white' : 'border-night/25 hover:border-night'}`}>
        <input type="radio" name={name} value={id} checked={value === id} onChange={() => onChange(id)} className="mt-1 h-5 w-5 shrink-0 accent-mango" />
        <span><span className="block text-lg font-bold leading-tight">{title}</span><span className="mt-1 block">{note}</span></span>
      </label>
    ))}
  </div>
);
