export interface Book {
  id: string;
  author: string;
  categoryId: string;
  categoryName: string;
  categorySortKey: string;
  coverImage: string;
  createdAt: Date | null;
  currency: string;
  description: string;
  featured: boolean;
  images: string[];
  price: number;
  quantity: number;
  rating: number;
  ratingCount: number;
  status: string;
  tags: string[];
  title: string;
  titleSearch: string;
  updatedAt: Date | null;
}
