import { DocumentData } from 'firebase/firestore';
import { BannerItem } from '../../shared/models/banner-item.model';

export function mapBanner(id: string, data: DocumentData): BannerItem {
  return {
    id,
    image: String(data['image'] ?? ''),
    order: Number(data['order'] ?? 0),
    textAr: String(data['textAr'] ?? ''),
    textEn: String(data['textEn'] ?? '')
  };
}
