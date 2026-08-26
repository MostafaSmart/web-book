import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ExternalSearchResponse, ExternalSearchResult } from '../../shared/models/external-search-response.model';

@Injectable({ providedIn: 'root' })
export class SearchApiRepository {
  private readonly httpClient = inject(HttpClient);
  private readonly baseUrl = environment.searchApiBaseUrl;

  async searchBooks(term: string, resultLimit: number): Promise<ExternalSearchResult[]> {
    const query = term.trim().replace(/\s+/g, ' ');

    if (query.length < 2) {
      return [];
    }

    try {
      const response = await firstValueFrom(
        this.httpClient.get<Partial<ExternalSearchResponse>>(`${this.baseUrl}/books/search`, {
          params: {
            q: query
          }
        })
      );

      if (response?.success !== true || !Array.isArray(response.results)) {
        return [];
      }

      const normalizedResults = response.results
        .map((item) => this.mapExternalResult(item))
        .filter((item): item is ExternalSearchResult => Boolean(item));

      return [...new Map(normalizedResults.map((item) => [item.bookUid, item])).values()].slice(0, resultLimit);
    } catch {
      return [];
    }
  }

  private mapExternalResult(value: unknown): ExternalSearchResult | null {
    if (!value || typeof value !== 'object') {
      return null;
    }

    const bookUid = typeof (value as { book_uid?: unknown }).book_uid === 'string'
      ? (value as { book_uid: string }).book_uid.trim()
      : '';
    const title = typeof (value as { title?: unknown }).title === 'string'
      ? (value as { title: string }).title.trim()
      : '';

    if (!bookUid || !title) {
      return null;
    }

    return {
      bookUid,
      title
    };
  }
}
