import { inject, Injectable } from '@angular/core';
import { User } from 'firebase/auth';
import { arrayRemove, arrayUnion, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { AppUser } from '../../shared/models/app-user.model';
import { UserProfileFormValue } from '../../shared/models/user-profile-form-value.model';
import { mapAppUser } from '../mappers/app-user.mapper';

@Injectable({ providedIn: 'root' })
export class UsersRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);

  async getByUid(uid: string): Promise<AppUser | null> {
    const snapshot = await getDoc(doc(this.firestore, 'users', uid));
    return snapshot.exists() ? mapAppUser(snapshot.id, snapshot.data()) : null;
  }

  async saveProfile(authUser: User, formValue: UserProfileFormValue, currentProfile: AppUser | null) {
    const userRef = doc(this.firestore, 'users', authUser.uid);
    const payload: Record<string, unknown> = {
      displayName: authUser.displayName ?? '',
      email: authUser.email ?? '',
      fullName: formValue.fullName,
      phone: formValue.phone,
      photoUrl: authUser.photoURL ?? '',
      fcmToken: '',
      favorite: currentProfile?.favorite ?? [],
      isGuest: false,
      profileComplete: true,
      updatedAt: serverTimestamp()
    };

    if (!currentProfile) {
      payload['createdAt'] = serverTimestamp();
    }

    await setDoc(userRef, payload, { merge: true });
  }

  async toggleFavorite(uid: string, bookId: string, isFavorite: boolean) {
    const userRef = doc(this.firestore, 'users', uid);

    await updateDoc(userRef, {
      favorite: isFavorite ? arrayRemove(bookId) : arrayUnion(bookId),
      updatedAt: serverTimestamp()
    });
  }

  async updateProfile(uid: string, formValue: UserProfileFormValue) {
    const userRef = doc(this.firestore, 'users', uid);

    await updateDoc(userRef, {
      fullName: formValue.fullName,
      phone: formValue.phone,
      updatedAt: serverTimestamp()
    });
  }
}
