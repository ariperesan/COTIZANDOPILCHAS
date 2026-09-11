import React, { useState } from 'react';
import { X, Send, Copy, Check, MessageCircle, MapPin, CreditCard, ShieldCheck, Sparkles, Building2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCart } from '../../context/CartContext';
import { useInventory } from '../../context/InventoryContext';
import { CheckoutCustomerData, ShippingMethod, PaymentPreference, OrderRecord } from '../../types/cart';
import { formatPriceArs } from '../../utils/formatters';
import { generateCartOrderWhatsAppUrl } from '../../utils/whatsapp';
import { dbSaveOrder } from '../../db/dexieDb';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast: (msg: string) => void;
  onOpenShippingLabel: (order: OrderRecord) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  onShowToast,
  onOpenShippingLabel,
}) => {
  const { cart, cartTotal, clearCart } = useCart();
  const { updateStatus } = useInventory();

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

  if (!isOpen) return null;

  const BANK_ALIAS = 'COTIZANDO.PILCHAS';
  const BANK_CBU = '0140338903678901234567';
  const BANK_NAME = 'Banco Provincia / MP';
  const HOLDER_NAME = 'Cotizando Pilchas';

  const handleCopyAlias = () => {
    navigator.clipboard.writeText(BANK_ALIAS);
    setCopiedAlias(true);
    onShowToast('¡Alias copiado al portapapeles!');
    setTimeout(() => setCopiedAlias(false), 2500);
  };

  const handleCopyCbu = () => {
    navigator.clipboard.writeText(BANK_CBU);
    setCopiedCbu(true);
    onShowToast('¡CBU copiado al portapapeles!');
    setTimeout(() => setCopiedCbu(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.fullName.trim() || !formData.phoneWhatsapp.trim()) {
      onShowToast('Por favor completá tu Nombre y WhatsApp.');
      return;
    }

    setIsSubmitting(true);

    try {
      const orderNumber = `CP-${Date.now().toString().slice(-5)}`;
      const productsInOrder = cart.map((i) => i.product);

      const newOrder: OrderRecord = {
        id: crypto.randomUUID(),
        orderNumber,
        items: productsInOrder,
        totalArs: cartTotal,
        customer: formData,
        createdAt: new Date().toISOString(),
        status: 'pendiente',
      };

      // 1. Guardar orden en Dexie
      await dbSaveOrder(newOrder);

      // 2. Dar de baja o marcar como reservadas las prendas en la tienda
      for (const item of productsInOrder) {
        const nextStatus = formData.paymentPreference === 'reserva_sena_50' ? 'reservado' : 'reservado';
        await updateStatus(item.id, nextStatus);
      }

      // 3. Celebración de confetti callejero
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#e88c09', '#032677', '#ff5500', '#f6dbaf'],
      });

      // 4. Preparar link a WhatsApp
      const waUrl = generateCartOrderWhatsAppUrl(productsInOrder, formData, cartTotal, orderNumber);

      // 5. Guardar orden local para mostrar pantalla de éxito
      setCompletedOrder(newOrder);
      clearCart();

      // Abrir WhatsApp automáticamente
      setTimeout(() => {
        window.open(waUrl, '_blank');
      }, 700);

    } catch (err) {
      console.error('Error procesando pedido:', err);
      onShowToast('Hubo un error al registrar el pedido. Probá de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-cp-dark-card border-2 border-cp-royal rounded-3xl shadow-2xl overflow-hidden my-auto">
        
        {/* Header */}
        <div className="bg-cp-dark-surface px-6 py-4 border-b border-cp-dark-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-varsity text-2xl text-white tracking-wider">
              {completedOrder ? '¡PEDIDO RESERVADO CON ÉXITO!' : 'FINALIZAR PEDIDO & RESERVA'}
            </span>
          </div>

          <button
            onClick={() => {
              setCompletedOrder(null);
              onClose();
            }}
            className="p-2 rounded-xl bg-cp-dark hover:bg-cp-royal text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {completedOrder ? (
          /* Order Success View */
          <div className="p-6 sm:p-8 space-y-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center mx-auto text-emerald-400">
              <Sparkles className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="font-varsity text-3xl text-white tracking-wide">
                ¡ORDEN #{completedOrder.orderNumber} CREADA!
              </h3>
              <p className="text-sm text-gray-300 max-w-md mx-auto">
                Las prendas se han marcado como <strong className="text-cp-gold">RESERVADAS</strong> en la tienda para asegurar tu exclusividad.
              </p>
            </div>

            <div className="p-4 bg-cp-dark rounded-2xl border border-cp-dark-border max-w-md mx-auto text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Cliente:</span>
                <span className="font-bold text-white">{completedOrder.customer.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">WhatsApp:</span>
                <span className="font-mono text-emerald-400">{completedOrder.customer.phoneWhatsapp}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total a abonar:</span>
                <span className="font-varsity text-lg text-cp-gold">{formatPriceArs(completedOrder.totalArs)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => onOpenShippingLabel(completedOrder)}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-cp-gold to-cp-orange text-cp-dark font-heading font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-street-gold hover:shadow-glow-gold transition-all"
              >
                <span>🖨️ Imprimir Ticket de Despacho (Para Pegar en Paquete)</span>
              </button>

              <a
                href={generateCartOrderWhatsAppUrl(
                  completedOrder.items,
                  completedOrder.customer,
                  completedOrder.totalArs,
                  completedOrder.orderNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-heading font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Reabrir Mensaje en WhatsApp</span>
              </a>

              <button
                onClick={() => {
                  setCompletedOrder(null);
                  onClose();
                }}
                className="text-xs text-gray-400 hover:text-white block mx-auto"
              >
                Volver a la Tienda
              </button>
            </div>
          </div>
        ) : (
          /* Checkout Form */
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto">
            
            {/* Items Summary Pill */}
            <div className="p-3.5 bg-cp-dark rounded-2xl border border-cp-dark-border flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-400 block">Prendas Únicas en Pedido:</span>
                <span className="text-sm font-bold text-white">
                  {cart.map((i) => i.product.title).join(', ')}
                </span>
              </div>
              <div className="text-right shrink-0 ml-4">
                <span className="text-xs text-cp-gold block">Total:</span>
                <span className="font-varsity text-2xl text-white">{formatPriceArs(cartTotal)}</span>
              </div>
            </div>

            {/* Buyer Contact Details */}
            <div className="space-y-4">
              <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-cp-gold border-l-2 border-cp-gold pl-2">
                1. Tus Datos de Contacto
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-300 block mb-1">Nombre y Apellido *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Ej: Lucas Martínez"
                    className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold"
                  />
                </div>

                <div>
                  <label className="text-xs text-gray-300 block mb-1">WhatsApp de Contacto *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phoneWhatsapp}
                    onChange={(e) => setFormData({ ...formData, phoneWhatsapp: e.target.value })}
                    placeholder="Ej: 2284 556677"
                    className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Shipping Method */}
            <div className="space-y-4">
              <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-cp-gold border-l-2 border-cp-gold pl-2">
                2. Método de Entrega / Envío
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'retiro_olavarria', label: '📍 Retiro en Olavarría (Gratis)', desc: 'Coordinamos entrega en punto céntrico' },
                  { id: 'correo_argentino', label: '📦 Correo Argentino', desc: 'A sucursal o domicilio en todo el país' },
                  { id: 'andreani_sucursal', label: '⚡ Andreani a Sucursal', desc: 'Envío rápido con seguimiento web' },
                  { id: 'andreani_domicilio', label: '🏠 Andreani a Domicilio', desc: 'Entrega en puerta en toda Argentina' },
                ].map((ship) => (
                  <label
                    key={ship.id}
                    className={`p-3 rounded-xl border cursor-pointer flex flex-col justify-between transition-all ${
                      formData.shippingMethod === ship.id
                        ? 'bg-cp-royal/40 border-cp-gold text-white shadow-sm'
                        : 'bg-cp-dark border-cp-dark-border text-gray-400 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{ship.label}</span>
                      <input
                        type="radio"
                        name="shippingMethod"
                        value={ship.id}
                        checked={formData.shippingMethod === ship.id}
                        onChange={() => setFormData({ ...formData, shippingMethod: ship.id as ShippingMethod })}
                        className="text-cp-gold focus:ring-0"
                      />
                    </div>
                    <span className="text-[11px] text-gray-400 mt-1">{ship.desc}</span>
                  </label>
                ))}
              </div>

              {formData.shippingMethod !== 'retiro_olavarria' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div>
                    <label className="text-xs text-gray-300 block mb-1">Localidad</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-300 block mb-1">Provincia</label>
                    <input
                      type="text"
                      value={formData.province}
                      onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                      className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-300 block mb-1">Dirección & CP</label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="Calle y altura"
                      className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Payment Method & Bank Data */}
            <div className="space-y-4">
              <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-cp-gold border-l-2 border-cp-gold pl-2">
                3. Medio de Pago & Reserva
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'whatsapp_coordinar', label: '💬 Coordinar por WhatsApp', desc: 'Arreglar directo con el vendedor' },
                  { id: 'transferencia_completa', label: '💳 Transferencia (Total 100%)', desc: 'Despacho inmediato con comprobante' },
                  { id: 'reserva_sena_50', label: '🔒 Reserva 24hs (Seña 50%)', desc: `Congelá la prenda con ${formatPriceArs(cartTotal / 2)}` },
                  { id: 'mercadopago', label: '📱 Mercado Pago / QR', desc: 'Dinero en cuenta o tarjeta' },
                ].map((pay) => (
                  <label
                    key={pay.id}
                    className={`p-3 rounded-xl border cursor-pointer flex flex-col justify-between transition-all ${
                      formData.paymentPreference === pay.id
                        ? 'bg-cp-royal/40 border-cp-gold text-white shadow-sm'
                        : 'bg-cp-dark border-cp-dark-border text-gray-400 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{pay.label}</span>
                      <input
                        type="radio"
                        name="paymentPreference"
                        value={pay.id}
                        checked={formData.paymentPreference === pay.id}
                        onChange={() => setFormData({ ...formData, paymentPreference: pay.id as PaymentPreference })}
                        className="text-cp-gold focus:ring-0"
                      />
                    </div>
                    <span className="text-[11px] text-gray-400 mt-1">{pay.desc}</span>
                  </label>
                ))}
              </div>

              {/* Bank Box for Transfer or 50% reservation */}
              {(formData.paymentPreference === 'transferencia_completa' || formData.paymentPreference === 'reserva_sena_50') && (
                <div className="p-4 bg-cp-dark rounded-2xl border border-cp-gold/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cp-gold uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" /> Datos Bancarios Oficiales
                    </span>
                    <span className="text-[11px] text-gray-400">{BANK_NAME}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="bg-cp-dark-card p-2.5 rounded-xl border border-cp-dark-border flex items-center justify-between">
                      <div>
                        <span className="text-gray-400 text-[10px] block">Alias:</span>
                        <span className="font-mono font-bold text-white">{BANK_ALIAS}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyAlias}
                        className="p-1.5 bg-cp-dark hover:bg-cp-royal rounded-lg text-cp-gold"
                        title="Copiar Alias"
                      >
                        {copiedAlias ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <div className="bg-cp-dark-card p-2.5 rounded-xl border border-cp-dark-border flex items-center justify-between">
                      <div>
                        <span className="text-gray-400 text-[10px] block">CBU:</span>
                        <span className="font-mono font-bold text-white text-[11px]">{BANK_CBU}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyCbu}
                        className="p-1.5 bg-cp-dark hover:bg-cp-royal rounded-lg text-cp-gold"
                        title="Copiar CBU"
                      >
                        {copiedCbu ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-gray-400">
                    Titular: <strong className="text-white">{HOLDER_NAME}</strong>. Al enviar el pedido se abrirá WhatsApp para que adjuntes el comprobante de pago o seña.
                  </p>
                </div>
              )}

            </div>

            {/* Notes */}
            <div>
              <label className="text-xs text-gray-300 block mb-1">Notas o Aclaraciones (Opcional)</label>
              <textarea
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Ej: Si es posible coordinar entrega el sábado a la tarde..."
                className="w-full bg-cp-dark border border-cp-dark-border rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cp-gold"
              />
            </div>

            {/* Submit CTA Button */}
            <div className="pt-4 border-t border-cp-dark-border space-y-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-cp-gold via-cp-orange to-cp-gold hover:from-cp-orange hover:to-cp-gold text-cp-dark font-heading font-black text-sm sm:text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-street-gold hover:shadow-glow-gold active:scale-98 transition-all duration-200"
              >
                <Send className="w-5 h-5" />
                <span>Confirmar Pedido & Enviar a WhatsApp</span>
              </button>

              <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Las prendas se darán de baja para asegurar que nadie más te las quite.</span>
              </div>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
