export function formatPriceArs(price: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
}

/** Sin precio cargado se invita a preguntar, nunca se muestra $ 0. */
export const priceLabel = (p: { priceArs: number }) => (p.priceArs > 0 ? formatPriceArs(p.priceArs) : 'Consultá el precio');

export function formatDateEs(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return isoDate;
  }
}
