import { inject, Injectable } from '@angular/core';
import { doc, getDoc } from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { StoreSettings } from '../../shared/models/store-settings.model';

const FALLBACK_SETTINGS: StoreSettings = {
  checkQuantity: true
};

@Injectable({ providedIn: 'root' })
export class StoreSettingsRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);
  private cachedSettings: StoreSettings | null = null;
  private settingsRequest: Promise<StoreSettings> | null = null;

  async getSettings(): Promise<StoreSettings> {
    if (this.cachedSettings) {
      return this.cachedSettings;
    }

    if (this.settingsRequest) {
      return this.settingsRequest;
    }

    this.settingsRequest = this.loadSettings();
    const settings = await this.settingsRequest;
    this.cachedSettings = settings;
    this.settingsRequest = null;
    return settings;
  }

  async shouldCheckQuantity(): Promise<boolean> {
    const settings = await this.getSettings();
    return settings.checkQuantity;
  }

  private async loadSettings(): Promise<StoreSettings> {
    try {
      const snapshot = await getDoc(doc(this.firestore, 'admin', 'settings'));

      if (!snapshot.exists()) {
        return FALLBACK_SETTINGS;
      }

      return {
        checkQuantity: snapshot.data()['checkQuantity'] !== false
      };
    } catch {
      return FALLBACK_SETTINGS;
    }
  }
}
