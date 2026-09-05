import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { mapAppUser } from '../mappers/app-user.mapper';
import { AppUser } from '../../shared/models/app-user.model';

export interface GoogleAuthResult {
  profileComplete: boolean;
  token: string | null;
  registrationToken: string | null;
  user: AppUser | null;
}

@Injectable({ providedIn: 'root' })
export class AuthApiRepository {
  private readonly api = inject(StoreApiClient);

  async loginWithGoogle(googleToken: string, fcmToken = ''): Promise<GoogleAuthResult> {
    const body: Record<string, string> = { googleToken };

    if (fcmToken) {
      body['fcmToken'] = fcmToken;
    }

    const { data } = await this.api.post<Record<string, unknown>>('/api/store/auth/google', body);
    return this.mapAuthResult(data);
  }

  async completeProfile(
    registrationToken: string,
    fullName: string,
    phone: string,
    fcmToken = ''
  ): Promise<GoogleAuthResult> {
    const body: Record<string, string> = {
      registrationToken,
      fullName,
      phone
    };

    if (fcmToken) {
      body['fcmToken'] = fcmToken;
    }

    const { data } = await this.api.post<Record<string, unknown>>(
      '/api/store/auth/complete-profile',
      body
    );
    return this.mapAuthResult(data);
  }

  private mapAuthResult(data: Record<string, unknown>): GoogleAuthResult {
    const profileComplete = Boolean(data['profileComplete']);
    const token = typeof data['token'] === 'string' ? data['token'] : null;
    const registrationToken =
      typeof data['registrationToken'] === 'string' ? data['registrationToken'] : null;

    return {
      profileComplete,
      token,
      registrationToken,
      user: mapAppUser(data['user'])
    };
  }
}
