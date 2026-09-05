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

  return {
    id,
    image: String(raw['imageUrl'] ?? raw['image'] ?? ''),
    order: Number(raw['sortOrder'] ?? raw['order'] ?? 0) || 0,
    text: String(raw['text'] ?? '')
  };
}
