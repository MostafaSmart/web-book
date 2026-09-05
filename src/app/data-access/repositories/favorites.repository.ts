import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { BookListItem } from '../../shared/models/book-list-item.model';
import { mapBookListItems } from '../mappers/book.mapper';

@Injectable({ providedIn: 'root' })
export class FavoritesRepository {
  private readonly api = inject(StoreApiClient);

  async listFavorites(): Promise<BookListItem[]> {
    const { data } = await this.api.get<unknown[]>('/api/store/favorites');
    return mapBookListItems(data);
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
