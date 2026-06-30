import { BannerItem } from './banner-item.model';
import { ContactInfo } from './contact-info.model';

export interface HomeContent {
  banners: BannerItem[];
  features: string[];
  contacts: ContactInfo;
}
