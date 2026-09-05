import { BookListItem } from './book-list-item.model';

export interface BannerItem {
  id: number;
  image: string;
  order: number;
  text: string;
}

export interface HomeCategoryBlock {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  homeOrder: number;
  sortOrder: number;
  active: boolean;
  books: BookListItem[];
}

export interface HomeContent {
  banners: BannerItem[];
  latestBooks: BookListItem[];
  homeCategories: HomeCategoryBlock[];
  features: {
    ar: string[];
    en: string[];
  };
}
