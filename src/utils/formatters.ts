export function formatPriceArs(price: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
}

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

export function getStatusBadgeConfig(status: 'disponible' | 'reservado' | 'vendido') {
  switch (status) {
    case 'disponible':
      return {
        label: 'DISPONIBLE',
        bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
        dot: 'bg-emerald-400',
      };
    case 'reservado':
      return {
        label: 'RESERVADO 24H',
        bg: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
        dot: 'bg-amber-400 animate-pulse',
      };
    case 'vendido':
      return {
        label: 'SOLD OUT / VENDIDO',
        bg: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
        dot: 'bg-rose-400',
      };
  }
}
