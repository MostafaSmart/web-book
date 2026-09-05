import { Author } from '../../shared/models/author.model';

export function mapAuthor(value: unknown): Author | null {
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
    bio: String(raw['bio'] ?? ''),
    photoUrl: String(raw['photoUrl'] ?? '')
  };
}
