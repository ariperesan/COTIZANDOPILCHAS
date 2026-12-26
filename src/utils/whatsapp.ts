import { Product } from '../types/product';
import { CheckoutCustomerData } from '../types/cart';
import { formatPriceArs } from './formatters';

export const OFFICIAL_WHATSAPP_PHONE = '5492284220135';
export const OFFICIAL_INSTAGRAM = '@cotizando.pilchas';

export function generateSingleProductWhatsAppUrl(product: Product, type: 'compra' | 'reserva' = 'compra'): string {
  const isPerfume = product.category === 'PERFUMES';
  if (isPerfume || product.priceArs <= 0) {
    const ask = product.priceArs > 0 ? `Lo vi a ${formatPriceArs(product.priceArs)}. ¿Está disponible?` : '¿Qué precio tiene y cómo coordinamos?';
    return `https://wa.me/${OFFICIAL_WHATSAPP_PHONE}?text=${encodeURIComponent(`¡Hola Cotizando Pilchas! Me interesa ${isPerfume ? 'el perfume ' : ''}${product.title} (${product.sku}). ${ask}`)}`;
  }

  const actionText = type === 'reserva' ? '¡Hola Cotizando Pilchas! 🔥 Quiero consultar para RESERVAR esta prenda única:' : '¡Hola Cotizando Pilchas! 🔥 Quiero COMPRAR esta prenda única:';

  const message = `${actionText}

🏷️ *${product.title}*
• SKU: ${product.sku}
• Categoría: ${product.category}
• Talle: ${product.size}
• Marca: ${product.brand}
${product.condition ? `• Condición: ${product.condition}\n` : ''}• Precio: ${formatPriceArs(product.priceArs)}

${product.measurements.chestWidthCm ? `📐 Medidas: ${product.measurements.chestWidthCm}cm sisa x ${product.measurements.totalLengthCm}cm largo\n` : ''}¿Sigue disponible para coordinar el pago y envío/retiro? ¡Muchas gracias!`;

  return `https://wa.me/${OFFICIAL_WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
}

export function generateCartOrderWhatsAppUrl(
  items: Product[],
  customer: CheckoutCustomerData,
  total: number,
  orderNumber: string
): string {
  const itemsList = items
    .map(
      (item, idx) =>
        `${idx + 1}. *${item.title}* (${item.brand} | Talle ${item.size})\n   SKU: ${item.sku} | ${formatPriceArs(item.priceArs)}`
    )
    .join('\n\n');

  const shippingText = {
    retiro_olavarria: '📍 Retiro en Olavarría (Sin costo)',
    correo_argentino: '📦 Correo Argentino a Domicilio / Sucursal',
    andreani_sucursal: '⚡ Andreani a Sucursal',
    andreani_domicilio: '🏠 Andreani a Domicilio',
  }[customer.shippingMethod];

  const paymentText = {
    whatsapp_coordinar: '💬 Coordinar por WhatsApp',
    transferencia_completa: '💳 Transferencia Bancaria (Total 100%)',
    reserva_sena_50: '🔒 Reserva 24hs (Seña 50%)',
    mercadopago: '📱 Mercado Pago / Dinero en cuenta',
  }[customer.paymentPreference];

  const message = `🏀 *NUEVO PEDIDO COTIZANDO PILCHAS #${orderNumber}* 🛹
───────────────────────
👤 *DATOS DEL COMPRADOR*
• Nombre: ${customer.fullName}
• WhatsApp: ${customer.phoneWhatsapp}
• Localidad: ${customer.city}, ${customer.province}
${customer.address ? `• Dirección: ${customer.address} (CP ${customer.postalCode || 'S/D'})\n` : ''}
🚚 *ENVÍO*: ${shippingText}
💰 *PAGO*: ${paymentText}
───────────────────────
🛍️ *PRENDAS ÚNICAS SELECCIONADAS:*
${itemsList}
───────────────────────
💵 *TOTAL A PAGAR: ${formatPriceArs(total)}*
${customer.paymentPreference === 'reserva_sena_50' ? `🔒 *Monto Seña 50%: ${formatPriceArs(total / 2)}*\n` : ''}
${customer.notes ? `📝 Notas: ${customer.notes}\n` : ''}
¡Hola equipo! Acabo de armar este pedido en la web. Por favor confirmame disponibilidad y enviame los datos bancarios para transferir. ¡Gracias!`;

  return `https://wa.me/${OFFICIAL_WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
}
