export interface BookListItem {
  id: string;
  coverImage: string;
  title: string;
  author: string;
  currency: string;
  price: number;
  rating: number;
  ratingCount: number;
  createdAt: Date | null;
}
