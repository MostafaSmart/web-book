import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { Author } from '../../shared/models/author.model';
import { AuthorSearchSuggestion } from '../../shared/models/author-search-suggestion.model';
import { BookListItem } from '../../shared/models/book-list-item.model';
import { BookSortOption } from '../../shared/models/book-sort-option.type';
import { PagedResult } from '../../shared/models/paged-result.model';
import { mapAuthor } from '../mappers/author.mapper';
import { mapBookListItems } from '../mappers/book.mapper';
import { toPagedResult } from '../mappers/paged-result.mapper';

@Injectable({ providedIn: 'root' })
export class AuthorsRepository {
  private readonly api = inject(StoreApiClient);

  async getAuthors(query = '', page = 1, limit = 20): Promise<PagedResult<Author>> {
    const { data, meta } = await this.api.get<unknown[]>('/api/store/authors', {
      params: { q: query, page, limit }
    });
    const items = Array.isArray(data)
      ? data.map(mapAuthor).filter((item): item is Author => Boolean(item))
      : [];
    return toPagedResult(items, meta);
  }

  async getTopAuthors(limit = 10): Promise<Author[]> {
    const result = await this.getAuthors('', 1, limit);
    return result.items;
  }

  async getAuthorById(authorId: number): Promise<Author | null> {
    const { data } = await this.api.get<unknown>(`/api/store/authors/${authorId}`);
    return mapAuthor(data);
  }

  async getBooksByAuthor(
    authorId: number,
    page = 1,
    limit = 20,
    sort: BookSortOption = 'newest'
  ): Promise<PagedResult<BookListItem>> {
    const { data, meta } = await this.api.get<unknown[]>(`/api/store/authors/${authorId}/books`, {
      params: {
        page,
        limit,
        sort: this.mapSort(sort)
      }
    });
    return toPagedResult(mapBookListItems(data), meta);
  }

  async searchAuthors(term: string, limit = 40): Promise<Author[]> {
    const query = term.trim().replace(/\s+/g, ' ');

    if (query.length < 2) {
      return [];
    }

    const result = await this.getAuthors(query, 1, limit);
    return result.items;
  }

  async searchAuthorSuggestions(term: string, limit = 8): Promise<AuthorSearchSuggestion[]> {
    const authors = await this.searchAuthors(term, 40);
    return authors.slice(0, limit).map((author) => ({
      id: author.id,
      name: author.name,
      photoUrl: author.photoUrl
    }));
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
