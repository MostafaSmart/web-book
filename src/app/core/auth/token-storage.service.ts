import { Injectable } from '@angular/core';
import { AppUser } from '../../shared/models/app-user.model';

const USER_TOKEN_KEY = 'novara.store.userToken';
const REGISTRATION_TOKEN_KEY = 'novara.store.registrationToken';
const USER_KEY = 'novara.store.user';

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  getUserToken(): string | null {
    return this.read(USER_TOKEN_KEY);
  }

  setUserToken(token: string): void {
    this.write(USER_TOKEN_KEY, token);
  }

  clearUserToken(): void {
    this.remove(USER_TOKEN_KEY);
  }

  getRegistrationToken(): string | null {
    return this.read(REGISTRATION_TOKEN_KEY);
  }

  setRegistrationToken(token: string): void {
    this.write(REGISTRATION_TOKEN_KEY, token);
  }

  clearRegistrationToken(): void {
    this.remove(REGISTRATION_TOKEN_KEY);
  }

  getUser(): AppUser | null {
    const raw = this.read(USER_KEY);

    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as AppUser;
    } catch {
      return null;
    }
  }

  setUser(user: AppUser): void {
    this.write(USER_KEY, JSON.stringify(user));
  }

  clearUser(): void {
    this.remove(USER_KEY);
  }

  clearSession(): void {
    this.clearUserToken();
    this.clearRegistrationToken();
    this.clearUser();
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage failures (private mode / quota).
    }
  }

  private remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage failures.
    }
  }
}
