import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { BookListItem } from '../../shared/models/book-list-item.model';
import { mapBookListItems } from '../mappers/book.mapper';
import { BookSortOption } from '../../shared/models/book-sort-option.type';
import { PagedResult } from '../../shared/models/paged-result.model';
import { toPagedResult } from '../mappers/paged-result.mapper';

@Injectable({ providedIn: 'root' })
export class FavoritesRepository {
  private readonly api = inject(StoreApiClient);


  async listFavorites(page = 1, limit = 10): Promise<PagedResult<BookListItem>> {
    return this.getBooks({ page, limit });


  }

  async getBooks(options: {
    page?: number;
    limit?: number;
  } = {}): Promise<PagedResult<BookListItem>> {
    const { data, meta } = await this.api.get<unknown[]>('/api/store/favorites', {
      params: {
        page: options.page ?? 1,
        limit: options.limit ?? 10
      }
    });

    return toPagedResult(mapBookListItems(data), meta);
  }

  async addFavorite(bookId: number): Promise<boolean> {
    const body: Record<string, number> = { bookId };
    const { data } = await this.api.post<unknown>('/api/store/favorites/toggle', body);
    return true ;
  }

  async toggleFavorite(bookId: number): Promise<{ bookId: number; favorited: boolean }> {
    const { data } = await this.api.post<Record<string, unknown>>('/api/store/favorites/toggle', {
      bookId
    });

    return {
      bookId: Number(data['bookId'] ?? bookId) || bookId,
      favorited: Boolean(data['favorited'])
    };
  }
}
