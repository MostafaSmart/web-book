export interface CartItemView {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  currency: string;
  price: number;
  availableQuantity: number;
  requestedQuantity: number;
  lineTotal: number;
}
