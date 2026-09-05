import { AppUser } from '../../shared/models/app-user.model';

export function mapAppUser(value: unknown): AppUser | null {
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
    email: String(raw['email'] ?? ''),
    displayName: String(raw['displayName'] ?? ''),
    fullName: String(raw['fullName'] ?? ''),
    phone: String(raw['phone'] ?? ''),
    photoUrl: String(raw['photoUrl'] ?? ''),
    fcmToken: String(raw['fcmToken'] ?? ''),
    profileComplete: Boolean(raw['profileComplete']),
    createdAt: typeof raw['createdAt'] === 'string' ? raw['createdAt'] : null,
    updatedAt: typeof raw['updatedAt'] === 'string' ? raw['updatedAt'] : null
  };
}
