export type OrderStatus = 'new' | 'processing' | 'delivered' | 'cancelled' | string;

export interface OrderItem {
  id: number;
  bookId: number;
  title: string;
  unitPrice: number;
  currency: string;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  status: OrderStatus;
  governorate: string;
  address: string;
  contactPhone: string;
  notes: string | null;
  subtotal: number;
  currency: string;
  items: OrderItem[];
  createdAt: string | null;
  updatedAt: string | null;
}
