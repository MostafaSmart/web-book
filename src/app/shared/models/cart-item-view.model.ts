export interface CartItemView {
  id: number;
  title: string;
  authorName: string;
  coverImage: string;
  currency: string;
  price: number;
  hasPrice: boolean;
  availableQuantity: number;
  requestedQuantity: number;
  lineTotal: number;
}
