export type ProductCategory =
  | 'ELECTRONICS'
  | 'FASHION'
  | 'HOME_LIVING'
  | 'BEAUTY'
  | 'SPORTS'
  | 'OTHER';

export const PRODUCT_CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: 'ELECTRONICS', label: 'Electronics' },
  { value: 'FASHION', label: 'Fashion' },
  { value: 'HOME_LIVING', label: 'Home & Living' },
  { value: 'BEAUTY', label: 'Beauty' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'OTHER', label: 'Others' },
];

export function productCategoryLabel(value: string | null | undefined): string {
  if (!value) return 'Others';
  return (
    PRODUCT_CATEGORIES.find((category) => category.value === value)?.label ??
    value.charAt(0) +
      value
        .slice(1)
        .toLowerCase()
        .replace(/_/g, ' ')
  );
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category: ProductCategory;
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
  category?: ProductCategory | null;
  imageUrl?: string | null;
  imagePublicId?: string | null;
}

export interface ProductQuery {
  search?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  inStock?: boolean;
  category?: ProductCategory | string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface ProductImageUploadResponse {
  imageUrl: string;
  imagePublicId: string;
}
