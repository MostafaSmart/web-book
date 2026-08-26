export interface OrderItemView {
  id: string;
  title: string;
  authorName: string;
  coverImage: string;
  currency: string;
  price: number;
  hasPrice: boolean;
  quantity: number;
  lineTotal: number;
}
