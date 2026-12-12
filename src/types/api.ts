export type UserRole = 'ADMIN' | 'CLIENT';

export type Region =
  | 'ADAMAOUA'
  | 'CENTRE'
  | 'EAST'
  | 'FAR_NORTH'
  | 'LITTORAL'
  | 'NORTH'
  | 'NORTH_WEST'
  | 'SOUTH'
  | 'SOUTH_WEST'
  | 'WEST';

export type CancellationReason =
  | 'OUT_OF_STOCK'
  | 'CUSTOMER_REQUEST'
  | 'PAYMENT_ISSUE'
  | 'OTHER';

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: UserRole;
  phone: string | null;
  region: Region | null;
  authorizations?: string[];
  authorizationKeys?: string[];
}

export interface UserSummary extends UserProfile {
  enabled: boolean;
  createdAt: string;
}

export interface UserAuthorizationItem {
  code: string;
  key: string;
  label: string;
  description: string;
  resource: string;
  action: string;
  enabled: boolean;
  assigned: boolean;
  roleDefault: boolean;
}

export interface UserDetail extends Omit<UserSummary, 'authorizations'> {
  updatedAt: string;
  authorizations: UserAuthorizationItem[];
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  imageUrl: string | null;
  imagePublicId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImageUploadResponse {
  imageUrl: string;
  imagePublicId: string;
}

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

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface FieldErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorPayload {
  timestamp: string;
  status: number;
  code: string;
  message: string;
  path: string;
  details: FieldErrorDetail[];
}
