export interface BookListItem {
  id: string;
  coverImage: string;
  title: string;
  authorId: string;
  authorName: string;
  categoryId: string;
  currency: string;
  price: number;
  rating: number;
  ratingCount: number;
  createdAt: Date | null;
}
