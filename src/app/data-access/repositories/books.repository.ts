import { inject, Injectable } from '@angular/core';
import {
  DocumentData,
  QueryDocumentSnapshot,
  collection,
  doc,
  documentId,
  endAt,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAt,
  startAfter
} from 'firebase/firestore';
import { where } from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { BookDetails } from '../../shared/models/book-details.model';
import { BookListItem } from '../../shared/models/book-list-item.model';
import { BookSortOption } from '../../shared/models/book-sort-option.type';
import { PagedQueryResult } from '../../shared/models/paged-query-result.model';
import { SearchSuggestion } from '../../shared/models/search-suggestion.model';
import { mapBookDetails, mapBookListItem } from '../mappers/book.mapper';

@Injectable({ providedIn: 'root' })
export class BooksRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);
  private readonly pageSize = 20;
  private readonly searchResultsLimit = 40;
  private readonly suggestionLimit = 8;

  async getRecentBooks(
    cursor: QueryDocumentSnapshot<DocumentData> | null = null
  ): Promise<PagedQueryResult<BookListItem, QueryDocumentSnapshot<DocumentData>>> {
    const constraints = [orderBy('createdAt', 'desc'), limit(this.pageSize)] as const;
    const booksQuery = cursor
      ? query(collection(this.firestore, 'books'), ...constraints, startAfter(cursor))
      : query(collection(this.firestore, 'books'), ...constraints);
    const snapshot = await getDocs(booksQuery);
    const items = snapshot.docs.map((item) => mapBookListItem(item.id, item.data()));
    const nextCursor = snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null;

    return {
      items,
      nextCursor,
      hasMore: snapshot.docs.length === this.pageSize
    };
  }

  async getBooksByCategory(
    categoryId: string,
    sort: BookSortOption,
    cursor: QueryDocumentSnapshot<DocumentData> | null = null
  ): Promise<PagedQueryResult<BookListItem, QueryDocumentSnapshot<DocumentData>>> {
    const [sortField, sortDirection] = this.resolveSort(sort);
    const constraints = [
      where('categoryId', '==', categoryId),
      where('status', '==', 'active'),
      orderBy(sortField, sortDirection),
      limit(this.pageSize)
    ] as const;
    const booksQuery = cursor
      ? query(collection(this.firestore, 'books'), ...constraints, startAfter(cursor))
      : query(collection(this.firestore, 'books'), ...constraints);
    const snapshot = await getDocs(booksQuery);
    const items = snapshot.docs.map((item) => mapBookListItem(item.id, item.data()));
    const nextCursor = snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null;

    return {
      items,
      nextCursor,
      hasMore: snapshot.docs.length === this.pageSize
    };
  }

  async getBookById(bookId: string): Promise<BookDetails | null> {
    const snapshot = await getDoc(doc(this.firestore, 'books', bookId));
    return snapshot.exists() ? mapBookDetails(snapshot.id, snapshot.data()) : null;
  }

  async getBookDetailsByIds(ids: string[]): Promise<BookDetails[]> {
    if (!ids.length) {
      return [];
    }

    const chunks = Array.from({ length: Math.ceil(ids.length / 10) }, (_, index) =>
      ids.slice(index * 10, index * 10 + 10)
    );
    const snapshots = await Promise.all(
      chunks.map((chunk) =>
        getDocs(
          query(
            collection(this.firestore, 'books'),
            where(documentId(), 'in', chunk)
          )
        )
      )
    );

    return snapshots
      .flatMap((snapshot) => snapshot.docs)
      .map((item) => mapBookDetails(item.id, item.data()));
  }

  async getBooksByIds(ids: string[]): Promise<BookListItem[]> {
    if (!ids.length) {
      return [];
    }

    const chunks = Array.from({ length: Math.ceil(ids.length / 10) }, (_, index) =>
      ids.slice(index * 10, index * 10 + 10)
    );
    const snapshots = await Promise.all(
      chunks.map((chunk) =>
        getDocs(
          query(
            collection(this.firestore, 'books'),
            where(documentId(), 'in', chunk),
            where('status', '==', 'active')
          )
        )
      )
    );
    const allBooks = snapshots
      .flatMap((snapshot) => snapshot.docs)
      .map((item) => mapBookListItem(item.id, item.data()));
    const byId = new Map(allBooks.map((item) => [item.id, item]));

    return ids.map((id) => byId.get(id)).filter((item): item is BookListItem => Boolean(item));
  }

  async searchBookSuggestions(term: string, categoryId = ''): Promise<SearchSuggestion[]> {
    if (term.length < 2) {
      return [];
    }

    const baseConstraints = [
      where('status', '==', 'active'),
      orderBy('titleSearch', 'asc'),
      startAt(term),
      endAt(`${term}\uf8ff`),
      limit(this.suggestionLimit)
    ] as const;
    const scopedConstraints = categoryId
      ? [where('categoryId', '==', categoryId), ...baseConstraints]
      : baseConstraints;
    const snapshot = await getDocs(query(collection(this.firestore, 'books'), ...scopedConstraints));

    return snapshot.docs
      .filter((item) => Boolean(item.data()['titleSearch']))
      .map((item) => mapBookListItem(item.id, item.data()))
      .map((item) => ({
        id: item.id,
        title: item.title,
        author: item.author,
        coverImage: item.coverImage
      }));
  }

  async searchBooks(term: string, categoryId = ''): Promise<BookListItem[]> {
    if (term.length < 2) {
      return [];
    }

    const baseConstraints = [
      where('status', '==', 'active'),
      orderBy('titleSearch', 'asc'),
      startAt(term),
      endAt(`${term}\uf8ff`),
      limit(this.searchResultsLimit)
    ] as const;
    const scopedConstraints = categoryId
      ? [where('categoryId', '==', categoryId), ...baseConstraints]
      : baseConstraints;
    const snapshot = await getDocs(query(collection(this.firestore, 'books'), ...scopedConstraints));

    return snapshot.docs
      .filter((item) => Boolean(item.data()['titleSearch']))
      .map((item) => mapBookListItem(item.id, item.data()));
  }

  private resolveSort(sort: BookSortOption): ['createdAt' | 'rating' | 'price', 'asc' | 'desc'] {
    switch (sort) {
      case 'topRated':
        return ['rating', 'desc'];
      case 'priceLow':
        return ['price', 'asc'];
      case 'priceHigh':
        return ['price', 'desc'];
      case 'newest':
      default:
        return ['createdAt', 'desc'];
    }
  }
}
