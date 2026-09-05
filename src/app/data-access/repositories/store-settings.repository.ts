import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { ContactInfo } from '../../shared/models/contact-info.model';
import { StoreSettings } from '../../shared/models/store-settings.model';

const FALLBACK_CONTACTS: ContactInfo = {
  storeName: 'Novara Book Store',
  about: {
    ar: 'متجر كتب يمني',
    en: 'Yemeni bookstore'
  },
  facebook: '',
  instagram: '',
  phone: '',
  website: '',
  whatsapp: ''
};

@Injectable({ providedIn: 'root' })
export class StoreSettingsRepository {
  private readonly api = inject(StoreApiClient);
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
    this.cachedSettings = await this.settingsRequest;
    this.settingsRequest = null;
    return this.cachedSettings;
  }

  async getContactInfo(): Promise<ContactInfo> {
    try {
      const settings = await this.getSettings();
      return {
        storeName: settings.storeName,
        about: {
          ar: settings.aboutAr,
          en: settings.aboutEn
        },
        facebook: settings.facebookUrl,
        instagram: settings.instagramUrl,
        phone: settings.phone,
        website: settings.websiteUrl,
        whatsapp: settings.whatsappUrl
      };
    } catch {
      return FALLBACK_CONTACTS;
    }
  }

  private async loadSettings(): Promise<StoreSettings> {
    const { data } = await this.api.get<Record<string, unknown>>('/api/store/settings');

    return {
      storeName: String(data['storeName'] ?? ''),
      aboutAr: String(data['aboutAr'] ?? ''),
      aboutEn: String(data['aboutEn'] ?? ''),
      phone: String(data['phone'] ?? ''),
      facebookUrl: String(data['facebookUrl'] ?? ''),
      instagramUrl: String(data['instagramUrl'] ?? ''),
      websiteUrl: String(data['websiteUrl'] ?? ''),
      whatsappUrl: String(data['whatsappUrl'] ?? ''),
      updatedAt: typeof data['updatedAt'] === 'string' ? data['updatedAt'] : null
    };
  }
}
