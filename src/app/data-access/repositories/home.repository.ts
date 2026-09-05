import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { BannerItem, HomeCategoryBlock, HomeContent } from '../../shared/models/home-content.model';
import { mapBanner } from '../mappers/banner.mapper';
import { mapBookListItems } from '../mappers/book.mapper';
import { mapCategory } from '../mappers/category.mapper';

const FALLBACK_FEATURES = ['خدمة سريعة', 'توصيل مجاني', 'موثوقية عالية', 'دعم مستمر'];
const FALLBACK_FEATURES_EN = ['Fast service', 'Free delivery', 'High reliability', 'Continuous support'];

@Injectable({ providedIn: 'root' })
export class HomeRepository {
  private readonly api = inject(StoreApiClient);

  async getHomeContent(): Promise<HomeContent> {
    try {
      const { data } = await this.api.post<Record<string, unknown>>('/api/store/getData', {
        codeName: 'HOME_DATA'
      });

      const banners = Array.isArray(data['ads'])
        ? data['ads'].map(mapBanner).filter((item): item is BannerItem => Boolean(item && item.image))
        : [];

      const latestBooks = mapBookListItems(data['latestBooks']);
      const homeCategories = Array.isArray(data['homeCategories'])
        ? data['homeCategories']
            .map((item) => this.mapHomeCategory(item))
            .filter((item): item is HomeCategoryBlock => Boolean(item))
        : [];

      return {
        banners,
        latestBooks,
        homeCategories,
        features: {
          ar: FALLBACK_FEATURES,
          en: FALLBACK_FEATURES_EN
        }
      };
    } catch {
      return {
        banners: [],
        latestBooks: [],
        homeCategories: [],
        features: {
          ar: FALLBACK_FEATURES,
          en: FALLBACK_FEATURES_EN
        }
      };
    }
  }

  private mapHomeCategory(value: unknown): HomeCategoryBlock | null {
    const category = mapCategory(value);

    if (!category || !value || typeof value !== 'object') {
      return null;
    }

    const raw = value as Record<string, unknown>;

    return {
      ...category,
      books: mapBookListItems(raw['books'])
    };
  }
}
