import { Category } from './category.model';

export interface BannerItem {
  id: number;
  image: string;
  order: number;
  text: string;
  textEn: string;
}

export interface HomeFeature {
  id: number;
  textAr: string;
  textEn: string;
  sortOrder: number;
}

export interface HomeContent {
  banners: BannerItem[];
  homeCategories: Category[];
  features: HomeFeature[];
}
