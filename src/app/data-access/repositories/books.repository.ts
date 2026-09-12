import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { BookSortOption } from '../../shared/models/book-sort-option.type';
import { BookListItem } from '../../shared/models/book-list-item.model';
import { Book } from '../../shared/models/book.model';
import { PagedResult } from '../../shared/models/paged-result.model';
import { SearchSuggestion } from '../../shared/models/search-suggestion.model';
import { mapBook, mapBookListItems } from '../mappers/book.mapper';
import { toPagedResult } from '../mappers/paged-result.mapper';
import { Cart } from '../../shared/models/cart.model';
import { mapCart } from '../mappers/cart.mapper';

@Injectable({ providedIn: 'root' })
export class BooksRepository {
  private readonly api = inject(StoreApiClient);
  private readonly suggestionLimit = 8;

  async getLatestBooks(): Promise<BookListItem[]> {
    const { data } = await this.api.get<unknown[]>('/api/store/books/latest');
    return mapBookListItems(data);
  }

  async getRecentBooks(page = 1, limit = 15): Promise<PagedResult<BookListItem>> {
    return this.searchBooks({ page, limit, sort: 'newest' });
  }

  async addFavorite(bookId: number): Promise<boolean> {
    const body: Record<string, number> = { bookId };
    const { data } = await this.api.post<unknown>('/api/store/favorites/toggle', body);
    return true ;
  }

  async getBooksByCategory(
    categoryId: number,
    page = 1,
    limit = 10,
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

  async getBooksByAuthor(
    authorId: number,
    page = 1,
    limit = 10,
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

  async getBookById(bookId: number): Promise<Book | null> {
    const { data } = await this.api.get<unknown>(`/api/store/books/${bookId}`);
    return mapBook(data);
  }

  async searchBooks(options: {
    q?: string;
    sort?: BookSortOption | string;
    categoryId?: number | '';
    authorId?: number | '';
    tagId?: number | '';
    page?: number;
    limit?: number;
  } = {}): Promise<PagedResult<BookListItem>> {
    const { data, meta } = await this.api.get<unknown[]>('/api/store/books', {
      params: {
        q: options.q ?? '',
        sort: this.mapSort(options.sort ?? 'newest'),
        categoryId: options.categoryId ?? '',
        authorId: options.authorId ?? '',
        tagId: options.tagId ?? '',
        page: options.page ?? 1,
        limit: options.limit ?? 20
      }
    });

    return toPagedResult(mapBookListItems(data), meta);
  }

  async searchBookSuggestions(
    term: string,
    categoryId: number | '' = '',
    authorId: number | '' = ''
  ): Promise<SearchSuggestion[]> {
    const query = term.trim().replace(/\s+/g, ' ');

    if (query.length < 2) {
      return [];
    }

    const result = await this.searchBooks({
      q: query,
      categoryId,
      authorId,
      limit: 40,
      page: 1
    });

    return result.items.slice(0, this.suggestionLimit).map((book) => ({
      id: book.id,
      title: book.title,
      authorId: book.authorId,
      authorName: book.authorName,
      coverImage: book.coverImage || '/og-default.svg'
    }));
  }

  private mapSort(sort: BookSortOption | string): string {
    switch (sort) {
      case 'topRated':
      case 'rating':
        return 'rating';
      case 'priceLow':
      case 'price_asc':
        return 'price_asc';
      case 'priceHigh':
      case 'price_desc':
        return 'price_desc';
      case 'newest':
      default:
        return 'newest';
    }
  }
}
