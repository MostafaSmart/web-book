import { inject, Injectable } from '@angular/core';
import { collection, doc, getDoc, getDocs, orderBy, query } from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { BannerItem } from '../../shared/models/banner-item.model';
import { ContactInfo } from '../../shared/models/contact-info.model';
import { HomeContent } from '../../shared/models/home-content.model';
import { mapBanner } from '../mappers/banner.mapper';

const FALLBACK_BANNERS: BannerItem[] = [
  {
    id: 'fallback-1',
    image:
      'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1200&q=80',
    order: 1,
    textAr: 'اكتشف عالم الكتب الورقية',
    textEn: 'Discover the world of printed books'
  },
  {
    id: 'fallback-2',
    image:
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1200&q=80',
    order: 2,
    textAr: 'إصدارات جديدة كل أسبوع',
    textEn: 'Fresh arrivals every week'
  }
];

const FALLBACK_FEATURES = ['خدمة سريعة', 'توصيل مجاني', 'موثوقية عالية', 'دعم مستمر'];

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
export class HomeRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);

  async getHomeContent(): Promise<HomeContent> {
    const [banners, homeDoc, contactsDoc] = await Promise.allSettled([
      getDocs(query(collection(this.firestore, 'banners'), orderBy('order', 'asc'))),
      getDoc(doc(this.firestore, 'admin', 'webHome')),
      getDoc(doc(this.firestore, 'admin', 'contacts'))
    ]);

    const resolvedBanners =
      banners.status === 'fulfilled'
        ? banners.value.docs
            .map((snapshot) => mapBanner(snapshot.id, snapshot.data()))
            .filter((banner) => banner.image)
        : [];

    const resolvedFeatures =
      homeDoc.status === 'fulfilled' && homeDoc.value.exists()
        ? homeDoc.value.data()['fet']
        : null;

    const resolvedContacts =
      contactsDoc.status === 'fulfilled' && contactsDoc.value.exists()
        ? (contactsDoc.value.data() as ContactInfo)
        : null;

    return {
      banners: resolvedBanners.length ? resolvedBanners : FALLBACK_BANNERS,
      features:
        Array.isArray(resolvedFeatures) && resolvedFeatures.length
          ? resolvedFeatures.map(String)
          : FALLBACK_FEATURES,
      contacts: {
        ...FALLBACK_CONTACTS,
        ...(resolvedContacts ?? {}),
        about: {
          ...FALLBACK_CONTACTS.about,
          ...(resolvedContacts?.about ?? {})
        }
      }
    };
  }
}
