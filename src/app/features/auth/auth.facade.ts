import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { FIREBASE_AUTH } from '../../core/tokens/firebase.tokens';
import { TokenStorageService } from '../../core/auth/token-storage.service';
import { AuthApiRepository } from '../../data-access/repositories/auth-api.repository';
import { FavoritesRepository } from '../../data-access/repositories/favorites.repository';
import { AppUser } from '../../shared/models/app-user.model';
import { UserProfileFormValue } from '../../shared/models/user-profile-form-value.model';

type AuthDestination = 'home' | 'complete-profile';

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly auth = inject(FIREBASE_AUTH);
  private readonly authApi = inject(AuthApiRepository);
  private readonly favoritesRepository = inject(FavoritesRepository);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly router = inject(Router);
  private readonly initializationPromise: Promise<void>;

  // 1. إضافة Signal لتتبع التوكن تفاعلياً
  private readonly userToken = signal<string | null>(null);

  readonly appUser = signal<AppUser | null>(null);
  readonly hasRegistrationToken = signal(false);
  readonly initialized = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  // 2. تحديث الـ computed لتعتمد على Signals فقط (userToken + appUser)
  readonly isLoggedIn = computed(() => !!this.userToken() && !!this.appUser());
  readonly isProfileComplete = computed(() => !!this.appUser()?.profileComplete);

  constructor() {
    this.initializationPromise = this.restoreSession();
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
      const credential = GoogleAuthProvider.credentialFromResult(result);

      const googleIdToken = credential?.idToken;

      if (!googleIdToken) {
        throw new Error('Could not retrieve Google ID Token');
      }
      await signOut(this.auth);

      const authResult = await this.authApi.loginWithGoogle(googleIdToken);

      if (authResult.profileComplete && authResult.token) {
        this.persistAuthenticatedSession(authResult.token, authResult.user);
        return 'home';
      }

      if (authResult.registrationToken) {
        this.tokenStorage.clearUserToken();
        this.tokenStorage.clearUser();
        this.tokenStorage.setRegistrationToken(authResult.registrationToken);
        this.userToken.set(null); // تفريغ التوكن
        this.appUser.set(authResult.user);
        this.hasRegistrationToken.set(true);
        return 'complete-profile';
      }

      throw new Error('unexpected-auth-response');
    } catch {
      this.errorMessage.set('AUTH.LOGIN_ERRORS.GOOGLE_CANCELLED');
      throw new Error('google-login-cancelled');
    } finally {
      this.loading.set(false);
    }
  }

  async completeProfile(formValue: UserProfileFormValue) {
    const registrationToken = this.tokenStorage.getRegistrationToken();

    if (!registrationToken) {
      await this.router.navigate(['/auth/login']);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const authResult = await this.authApi.completeProfile(
        registrationToken,
        formValue.fullName,
        formValue.phone
      );

      if (!authResult.token || !authResult.user) {
        throw new Error('complete-profile-failed');
      }

      this.tokenStorage.clearRegistrationToken();
      this.hasRegistrationToken.set(false);
      this.persistAuthenticatedSession(authResult.token, authResult.user);
      await this.router.navigate(['/']);
    } catch {
      this.errorMessage.set('AUTH.COMPLETE_PROFILE.ERROR');
    } finally {
      this.loading.set(false);
    }
  }

  async logout() {
    this.tokenStorage.clearSession();
    this.userToken.set(null); // 3. تفريغ الـ Signal عند تسجيل الخروج
    this.appUser.set(null);
    this.hasRegistrationToken.set(false);
    this.errorMessage.set(null);

    try {
      await signOut(this.auth);
    } catch {
      // Ignore Firebase sign-out errors when already signed out.
    }

    await this.router.navigate(['/']);
  }

  private persistAuthenticatedSession(token: string, user: AppUser | null) {
    this.tokenStorage.setUserToken(token);
    this.userToken.set(token); // 4. تحديث الـ Signal فور الحفظ

    if (user) {
      this.tokenStorage.setUser(user);
      this.appUser.set(user);
    }
  }

  private async restoreSession() {
    try {
      const token = this.tokenStorage.getUserToken();
      const user = this.tokenStorage.getUser();
      const registrationToken = this.tokenStorage.getRegistrationToken();

      this.userToken.set(token); // 5. تعيين التوكن عند استعادة الجلسة
      this.hasRegistrationToken.set(!!registrationToken);

      if (token && user?.profileComplete) {
        this.appUser.set(user);
      } else if (registrationToken) {
        this.appUser.set(user);
      } else {
        this.tokenStorage.clearSession();
        this.userToken.set(null);
        this.appUser.set(null);
      }
    } finally {
      this.initialized.set(true);
    }
  }
}
