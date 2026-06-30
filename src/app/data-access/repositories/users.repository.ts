import { inject, Injectable } from '@angular/core';
import { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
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
      isGuest: false,
      profileComplete: true,
      updatedAt: serverTimestamp()
    };

    if (!currentProfile) {
      payload['createdAt'] = serverTimestamp();
    }

    await setDoc(userRef, payload, { merge: true });
  }
}
