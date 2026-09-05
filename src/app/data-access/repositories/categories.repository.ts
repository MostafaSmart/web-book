import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { BookSortOption } from '../../shared/models/book-sort-option.type';
import { BookListItem } from '../../shared/models/book-list-item.model';
import { Category } from '../../shared/models/category.model';
import { PagedResult } from '../../shared/models/paged-result.model';
import { mapBookListItems } from '../mappers/book.mapper';
import { mapCategory } from '../mappers/category.mapper';
import { toPagedResult } from '../mappers/paged-result.mapper';

@Injectable({ providedIn: 'root' })
export class CategoriesRepository {
  private readonly api = inject(StoreApiClient);

  async getCategories(query = '', page = 1, limit = 50): Promise<Category[]> {
    const { data } = await this.api.get<unknown[]>('/api/store/categories', {
      params: { q: query, page, limit }
    });

    return Array.isArray(data)
      ? data.map(mapCategory).filter((item): item is Category => Boolean(item))
      : [];
  }

  async getHomeCategories(): Promise<Category[]> {
    const categories = await this.getCategories('', 1, 50);
    return categories
      .filter((category) => category.active)
      .sort((left, right) => left.homeOrder - right.homeOrder || left.sortOrder - right.sortOrder);
  }

  async getCategoryById(categoryId: number): Promise<Category | null> {
    const { data } = await this.api.get<unknown>(`/api/store/categories/${categoryId}`);
    return mapCategory(data);
  }

  async getBooksByCategory(
    categoryId: number,
    page = 1,
    limit = 20,
    sort: BookSortOption = 'newest'
  ): Promise<PagedResult<BookListItem>> {
    const { data, meta } = await this.api.get<unknown[]>(
      `/api/store/categories/${categoryId}/books`,
      {
        params: {
          page,
          limit,
          sort: this.mapSort(sort)
        }
      }
    );
    return toPagedResult(mapBookListItems(data), meta);
  }

  private mapSort(sort: BookSortOption): string {
    switch (sort) {
      case 'topRated':
        return 'rating';
      case 'priceLow':
        return 'price_asc';
      case 'priceHigh':
        return 'price_desc';
      case 'newest':
      default:
        return 'newest';
    }
  }
}
