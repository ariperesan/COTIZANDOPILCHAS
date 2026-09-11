import { Product } from './product';

export interface CartItem {
  product: Product;
  addedAt: string;
}

export type ShippingMethod = 'retiro_olavarria' | 'correo_argentino' | 'andreani_sucursal' | 'andreani_domicilio';

export type PaymentPreference = 'whatsapp_coordinar' | 'transferencia_completa' | 'reserva_sena_50' | 'mercadopago';

export interface CheckoutCustomerData {
  fullName: string;
  phoneWhatsapp: string;
  email?: string;
  dni?: string;
  city: string;
  province: string;
  address?: string;
  postalCode?: string;
  shippingMethod: ShippingMethod;
  paymentPreference: PaymentPreference;
  notes?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  items: Product[];
  totalArs: number;
  customer: CheckoutCustomerData;
  createdAt: string;
  status: 'pendiente' | 'confirmado' | 'entregado';
}
