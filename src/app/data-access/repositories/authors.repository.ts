import { inject, Injectable } from '@angular/core';
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where
} from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { Author } from '../../shared/models/author.model';
import { AuthorSearchSuggestion } from '../../shared/models/author-search-suggestion.model';
import { mapAuthor } from '../mappers/author.mapper';
import { SearchApiRepository } from './search-api.repository';

@Injectable({ providedIn: 'root' })
export class AuthorsRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);
  private readonly searchApiRepository = inject(SearchApiRepository);
  private readonly searchResultsLimit = 40;
  private readonly suggestionLimit = 8;
  private readonly topAuthorsLimit = 10;

  async getAuthors(): Promise<Author[]> {
    const snapshot = await getDocs(query(collection(this.firestore, 'authors'), orderBy('name', 'asc')));
    return snapshot.docs.map((item) => mapAuthor(item.id, item.data()));
  }

  async getTopAuthorsByBookCount(limitCount = this.topAuthorsLimit): Promise<Author[]> {
    const snapshot = await getDocs(
      query(
        collection(this.firestore, 'authors'),
        orderBy('bookCount', 'desc'),
        limit(limitCount)
      )
    );
    return snapshot.docs.map((item) => mapAuthor(item.id, item.data()));
  }

  async getAuthorById(authorId: string): Promise<Author | null> {
    const snapshot = await getDoc(doc(this.firestore, 'authors', authorId));
    return snapshot.exists() ? mapAuthor(snapshot.id, snapshot.data()) : null;
  }

  async getAuthorsByIds(ids: string[]): Promise<Author[]> {
    const uniqueIds = [...new Set(ids.filter(Boolean))];

    if (!uniqueIds.length) {
      return [];
    }

    const chunks = Array.from({ length: Math.ceil(uniqueIds.length / 10) }, (_, index) =>
      uniqueIds.slice(index * 10, index * 10 + 10)
    );
    const snapshots = await Promise.all(
      chunks.map((chunk) =>
        getDocs(query(collection(this.firestore, 'authors'), where(documentId(), 'in', chunk)))
      )
    );
    const byId = new Map(
      snapshots.flatMap((snapshot) => snapshot.docs).map((item) => [item.id, mapAuthor(item.id, item.data())])
    );

    return ids.map((id) => byId.get(id)).filter((item): item is Author => Boolean(item));
  }

  async searchAuthors(term: string): Promise<Author[]> {
    const queryTerm = this.sanitizeSearchTerm(term);

    if (queryTerm.length < 2) {
      return [];
    }

    const externalResults = await this.searchApiRepository.searchAuthors(queryTerm, this.searchResultsLimit);
    return this.getAuthorsByIds(externalResults.map((item) => item.authorUid));
  }

  async searchAuthorSuggestions(term: string): Promise<AuthorSearchSuggestion[]> {
    const queryTerm = this.sanitizeSearchTerm(term);

    if (queryTerm.length < 2) {
      return [];
    }

    const externalResults = await this.searchApiRepository.searchAuthors(queryTerm, this.searchResultsLimit);
    const authors = await this.getAuthorsByIds(externalResults.map((item) => item.authorUid));
    const authorsById = new Map(authors.map((author) => [author.id, author]));
    const suggestions: AuthorSearchSuggestion[] = [];

    for (const result of externalResults) {
      const author = authorsById.get(result.authorUid);

      if (author) {
        suggestions.push({
          id: author.id,
          name: author.name || result.name,
          image: author.image
        });
      } else {
        suggestions.push({
          id: result.authorUid,
          name: result.name,
          image: ''
        });
      }

      if (suggestions.length === this.suggestionLimit) {
        break;
      }
    }

    return suggestions;
  }

  private sanitizeSearchTerm(term: string) {
    return term.trim().replace(/\s+/g, ' ');
  }
}
