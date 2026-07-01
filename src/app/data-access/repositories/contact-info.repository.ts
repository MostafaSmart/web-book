import { inject, Injectable } from '@angular/core';
import { doc, getDoc } from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { ContactInfo } from '../../shared/models/contact-info.model';

const FALLBACK_CONTACTS: ContactInfo = {
  about: {
    ar: 'متجر نوفارا بوك',
    en: 'Novara Book Store'
  },
  facebook: 'https://www.facebook.com/NationalBankYemen',
  instagram: 'https://www.instagram.com/65sw_/',
  phone: '777296572',
  website: 'https://novarabook.novarabook.workers.dev/',
  whatsapp: '777296572'
};

@Injectable({ providedIn: 'root' })
export class ContactInfoRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);
  private cachedContactInfo: ContactInfo | null = null;
  private contactInfoRequest: Promise<ContactInfo> | null = null;

  async getContactInfo(): Promise<ContactInfo> {
    if (this.cachedContactInfo) {
      return this.cachedContactInfo;
    }

    if (this.contactInfoRequest) {
      return this.contactInfoRequest;
    }

    this.contactInfoRequest = this.loadContactInfo();
    const contactInfo = await this.contactInfoRequest;
    this.cachedContactInfo = contactInfo;
    this.contactInfoRequest = null;

    return contactInfo;
  }

  private async loadContactInfo(): Promise<ContactInfo> {
    try {
      const snapshot = await getDoc(doc(this.firestore, 'admin', 'contacts'));
      const resolvedContacts = snapshot.exists() ? (snapshot.data() as Partial<ContactInfo>) : null;

      return {
        ...FALLBACK_CONTACTS,
        ...(resolvedContacts ?? {}),
        about: {
          ...FALLBACK_CONTACTS.about,
          ...(resolvedContacts?.about ?? {})
        }
      };
    } catch {
      return FALLBACK_CONTACTS;
    }
  }
}
