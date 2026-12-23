export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  lowStockAlert: number;
  unit: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  categoryId: number | null;
  category: {
    id: number;
    name: string;
  } | null;
  createdBy: {
    id: number;
    name: string;
  };
}

export interface CreateProductPayload {
  name: string;
  description?: string;
  price: number;
  unit: string;
}

export interface UpdateProductPayload {
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
  lowStockAlert?: number;
  unit?: string;
  categoryId?: number | null;
  isActive?: boolean;
}