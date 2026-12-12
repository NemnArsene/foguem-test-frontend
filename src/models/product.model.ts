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

export interface ProductPayload {
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  imageUrl?: string | null;
  imagePublicId?: string | null;
}

export interface ProductQuery {
  search?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  inStock?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface ProductImageUploadResponse {
  imageUrl: string;
  imagePublicId: string;
}
