export interface CartItem {
  bookId: number;
  title: string;
  unitPrice: number;
  currency: string;
  quantity: number;
  lineTotal: number;
  coverImage?: string;
  authorName?: string;
  availableQuantity?: number;
}

export interface Cart {
  items: CartItem[];
  itemsCount: number;
  totalQuantity: number;
  subtotal: number;
  currency: string;
}
