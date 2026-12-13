import type { ProductCategory } from './product.model';
import type { Region } from './user.model';

export type OrderStatusCode = 200 | 300 | 400;

export type CancellationReason =
  | 'OUT_OF_STOCK'
  | 'CUSTOMER_REQUEST'
  | 'PAYMENT_ISSUE'
  | 'OTHER';

export interface OrderClientSummary {
  id: string;
  fullName: string;
  email: string | null;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  client: OrderClientSummary;
  region: Region;
  createdAt: string;
  totalAmount: number;
  status: number;
  statusLabel: string;
}

export interface OrderItem {
  id: string;
  productId: string | null;
  productName: string;
  productImageUrl: string | null;
  productCategory: ProductCategory | string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderDetail extends OrderSummary {
  items: OrderItem[];
  cancellationReason: CancellationReason | null;
  cancellationComment: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  validatedAt: string | null;
  validatedBy: string | null;
}

export interface PlaceOrderItemPayload {
  productId: string;
  quantity: number;
}

export interface PlaceOrderPayload {
  items: PlaceOrderItemPayload[];
}

export interface CancelOrderPayload {
  reason: CancellationReason;
  comment: string | null;
}

export interface OrderQuery {
  status?: string | number;
  region?: Region | '';
  dateFrom?: string;
  dateTo?: string;
  minAmount?: string | number;
  maxAmount?: string | number;
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}
