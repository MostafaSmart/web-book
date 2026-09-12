import { BannerItem } from '../../shared/models/home-content.model';

export function mapBanner(value: unknown): BannerItem | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const id = Number(raw['id']);

  if (!Number.isFinite(id)) {
    return null;
  }

  if (typeof raw['web'] === 'boolean' && raw['web'] === false) {
    return null;
  }

  const image = String(raw['imageUrl'] ?? raw['image'] ?? '');

  if (!image) {
    return null;
  }

  return {
    id,
    image,
    order: Number(raw['sortOrder'] ?? raw['order'] ?? 0) || 0,
    text: String(raw['text'] ?? ''),
    textEn: String(raw['textEn'] ?? raw['text'] ?? '')
  };
}
