import { BookTag } from './book.model';

export interface BookListItem {
  id: number;
  coverImage: string;
  title: string;
  authorId: number;
  authorName: string;
  categoryId: number;
  categoryName: string;
  currency: string;
  price: number;
  rating: number;
  ratingCount: number;
  isFavorite: number;
  quantity: number;
  status: string;
  tags: BookTag[];
  createdAt: string | null;
}
