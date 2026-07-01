import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import { FIREBASE_AUTH } from '../../core/tokens/firebase.tokens';
import { UsersRepository } from '../../data-access/repositories/users.repository';
import { AppUser } from '../../shared/models/app-user.model';
import { UserProfileFormValue } from '../../shared/models/user-profile-form-value.model';

type AuthDestination = 'home' | 'complete-profile';

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly auth = inject(FIREBASE_AUTH);
  private readonly usersRepository = inject(UsersRepository);
  private readonly router = inject(Router);
  private readonly initializationPromise: Promise<void>;
  private resolveInitialization!: () => void;

  readonly firebaseUser = signal<User | null>(null);
  readonly appUser = signal<AppUser | null>(null);
  readonly initialized = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isLoggedIn = computed(() => !!this.firebaseUser());
  readonly isProfileComplete = computed(() => !!this.appUser()?.profileComplete);
  readonly favoriteIds = computed(() => this.appUser()?.favorite ?? []);

  constructor() {
    this.initializationPromise = new Promise<void>((resolve) => {
      this.resolveInitialization = resolve;
    });

    onAuthStateChanged(this.auth, async (user) => {
      this.firebaseUser.set(user);
      this.errorMessage.set(null);

      if (user) {
        const profile = await this.usersRepository.getByUid(user.uid);
        this.appUser.set(profile);
      } else {
        this.appUser.set(null);
      }

      if (!this.initialized()) {
        this.initialized.set(true);
        this.resolveInitialization();
      }
    });
  }

  waitUntilInitialized() {
    return this.initializationPromise;
  }

  async signInWithGoogle(): Promise<AuthDestination> {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(this.auth, provider);
      const profile = await this.usersRepository.getByUid(result.user.uid);
      this.firebaseUser.set(result.user);
      this.appUser.set(profile);

      return profile?.profileComplete ? 'home' : 'complete-profile';
    } catch {
      this.errorMessage.set('AUTH.LOGIN_ERRORS.GOOGLE_CANCELLED');
      throw new Error('google-login-cancelled');
    } finally {
      this.loading.set(false);
    }
  }

  async completeProfile(formValue: UserProfileFormValue) {
    const authUser = this.firebaseUser();
    if (!authUser) {
      await this.router.navigate(['/auth/login']);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await this.usersRepository.saveProfile(authUser, formValue, this.appUser());
      const freshProfile = await this.usersRepository.getByUid(authUser.uid);
      this.appUser.set(freshProfile);
      await this.router.navigate(['/']);
    } catch {
      this.errorMessage.set('AUTH.COMPLETE_PROFILE.ERROR');
    } finally {
      this.loading.set(false);
    }
  }

  async toggleFavorite(bookId: string) {
    const authUser = this.firebaseUser();
    const profile = this.appUser();

    if (!authUser || !profile) {
      throw new Error('user-not-logged-in');
    }

    const isFavorite = profile.favorite.includes(bookId);
    await this.usersRepository.toggleFavorite(authUser.uid, bookId, isFavorite);
    this.appUser.set({
      ...profile,
      favorite: isFavorite
        ? profile.favorite.filter((item) => item !== bookId)
        : [...profile.favorite, bookId],
      updatedAt: new Date()
    });
  }

  async updateAccount(formValue: UserProfileFormValue) {
    const authUser = this.firebaseUser();
    const profile = this.appUser();

    if (!authUser || !profile) {
      throw new Error('user-not-logged-in');
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await this.usersRepository.updateProfile(authUser.uid, formValue);
      this.appUser.set({
        ...profile,
        fullName: formValue.fullName,
        phone: formValue.phone,
        updatedAt: new Date()
      });
    } finally {
      this.loading.set(false);
    }
  }

  async logout() {
    await signOut(this.auth);
    await this.router.navigate(['/']);
  }
}
