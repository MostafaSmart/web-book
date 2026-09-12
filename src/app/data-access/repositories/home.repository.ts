import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { BannerItem, HomeContent, HomeFeature } from '../../shared/models/home-content.model';
import { Category } from '../../shared/models/category.model';
import { mapBanner } from '../mappers/banner.mapper';
import { mapCategory } from '../mappers/category.mapper';

@Injectable({ providedIn: 'root' })
export class HomeRepository {
  private readonly api = inject(StoreApiClient);

  async getHomeContent(): Promise<HomeContent> {
    try {
      const { data } = await this.api.post<Record<string, unknown>>('/api/store/getData', {
        codeName: 'web_home'
      });

      const banners = Array.isArray(data['ads'])
        ? data['ads']
            .map(mapBanner)
            .filter((item): item is BannerItem => Boolean(item))
            .sort((left, right) => left.order - right.order)
        : [];

      const homeCategories = Array.isArray(data['homeCategories'])
        ? data['homeCategories']
            .map(mapCategory)
            .filter((item): item is Category => Boolean(item))
            .sort(
              (left, right) =>
                left.homeOrder - right.homeOrder || left.sortOrder - right.sortOrder
            )
        : [];

      const features = Array.isArray(data['features'])
        ? data['features']
            .map(mapHomeFeature)
            .filter((item): item is HomeFeature => Boolean(item))
            .sort((left, right) => left.sortOrder - right.sortOrder)
        : [];

      return {
        banners,
        homeCategories,
        features
      };
    } catch {
      return {
        banners: [],
        homeCategories: [],
        features: []
      };
    }
  }
}

function mapHomeFeature(value: unknown): HomeFeature | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const id = Number(raw['id']);

  if (!Number.isFinite(id)) {
    return null;
  }

  return {
    id,
    textAr: String(raw['textAr'] ?? ''),
    textEn: String(raw['textEn'] ?? ''),
    sortOrder: Number(raw['sortOrder'] ?? 0) || 0
  };
}
