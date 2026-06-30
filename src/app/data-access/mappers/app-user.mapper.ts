import { DocumentData } from 'firebase/firestore';
import { AppUser } from '../../shared/models/app-user.model';
import { coerceFirestoreDate } from '../../core/utils/firestore-date';

export function mapAppUser(uid: string, data: DocumentData): AppUser {
  return {
    uid,
    email: String(data['email'] ?? ''),
    displayName: String(data['displayName'] ?? ''),
    fullName: String(data['fullName'] ?? ''),
    phone: String(data['phone'] ?? ''),
    photoUrl: String(data['photoUrl'] ?? ''),
    fcmToken: String(data['fcmToken'] ?? ''),
    isGuest: Boolean(data['isGuest']),
    profileComplete: Boolean(data['profileComplete']),
    createdAt: coerceFirestoreDate(data['createdAt']),
    updatedAt: coerceFirestoreDate(data['updatedAt'])
  };
}
