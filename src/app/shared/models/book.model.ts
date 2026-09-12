export interface BookTag {
  id: number;
  name: string;
}

export interface ImageItem {
  id: number;
  url: string;
  sortOrder: number;

}
export interface Book {
  id: number;
  title: string;
  description: string;
  categoryId: number;
  categoryName: string;
  authorId: number;
  authorName: string;
  price: number;
  currency: string;
  quantity: number;
  status: string;
  rating: number;
  ratingCount: number;
  coverImage: string;
  isFavorite: number;
  images: ImageItem[];
  tags: BookTag[];
  createdAt: string | null;
  updatedAt: string | null;
}
