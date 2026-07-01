import { BannerItem } from './banner-item.model';

export interface HomeContent {
  banners: BannerItem[];
  features: {
    ar: string[];
    en: string[];
  };
}
