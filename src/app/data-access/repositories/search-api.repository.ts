import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ExternalAuthorSearchResponse,
  ExternalAuthorSearchResult,
  ExternalSearchResponse,
  ExternalSearchResult
} from '../../shared/models/external-search-response.model';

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
        .map((item) => this.mapExternalBookResult(item))
        .filter((item): item is ExternalSearchResult => Boolean(item));

      return [...new Map(normalizedResults.map((item) => [item.bookUid, item])).values()].slice(0, resultLimit);
    } catch {
      return [];
    }
  }

  async searchAuthors(term: string, resultLimit: number): Promise<ExternalAuthorSearchResult[]> {
    const query = term.trim().replace(/\s+/g, ' ');

    if (query.length < 2) {
      return [];
    }

    try {
      const response = await firstValueFrom(
        this.httpClient.get<Partial<ExternalAuthorSearchResponse>>(`${this.baseUrl}/authors/search`, {
          params: {
            q: query
          }
        })
      );

      if (response?.success !== true || !Array.isArray(response.results)) {
        return [];
      }

      const normalizedResults = response.results
        .map((item) => this.mapExternalAuthorResult(item))
        .filter((item): item is ExternalAuthorSearchResult => Boolean(item));

      return [...new Map(normalizedResults.map((item) => [item.authorUid, item])).values()].slice(
        0,
        resultLimit
      );
    } catch {
      return [];
    }
  }

  private mapExternalBookResult(value: unknown): ExternalSearchResult | null {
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

  private mapExternalAuthorResult(value: unknown): ExternalAuthorSearchResult | null {
    if (!value || typeof value !== 'object') {
      return null;
    }

    const authorUid = typeof (value as { author_uid?: unknown }).author_uid === 'string'
      ? (value as { author_uid: string }).author_uid.trim()
      : '';
    const name = typeof (value as { name?: unknown }).name === 'string'
      ? (value as { name: string }).name.trim()
      : '';
    const status = typeof (value as { status?: unknown }).status === 'string'
      ? (value as { status: string }).status.trim().toLowerCase()
      : '';

    if (!authorUid || !name) {
      return null;
    }

    if (status && status !== 'active') {
      return null;
    }

    return {
      authorUid,
      name
    };
  }
}
