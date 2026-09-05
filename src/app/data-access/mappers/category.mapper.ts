import { Category } from '../../shared/models/category.model';

export function mapCategory(value: unknown): Category | null {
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
    name: String(raw['name'] ?? ''),
    description: String(raw['description'] ?? ''),
    imageUrl: String(raw['imageUrl'] ?? ''),
    homeOrder: Number(raw['homeOrder'] ?? 0) || 0,
    sortOrder: Number(raw['sortOrder'] ?? 0) || 0,
    active: Boolean(raw['active'])
  };
}
