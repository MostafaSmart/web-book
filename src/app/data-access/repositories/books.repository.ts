import { inject, Injectable } from '@angular/core';
import {
  DocumentData,
  QueryDocumentSnapshot,
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter
} from 'firebase/firestore';
import { where } from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { Author } from '../../shared/models/author.model';
import { BookDetails } from '../../shared/models/book-details.model';
import { BookListItem } from '../../shared/models/book-list-item.model';
import { BookSortOption } from '../../shared/models/book-sort-option.type';
import { PagedQueryResult } from '../../shared/models/paged-query-result.model';
import { SearchSuggestion } from '../../shared/models/search-suggestion.model';
import { mapBookDetails, mapBookListItem } from '../mappers/book.mapper';
import { AuthorsRepository } from './authors.repository';
import { SearchApiRepository } from './search-api.repository';

@Injectable({ providedIn: 'root' })
export class BooksRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);
  private readonly authorsRepository = inject(AuthorsRepository);
  private readonly searchApiRepository = inject(SearchApiRepository);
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
    const items = await this.populateBookListItems(
      snapshot.docs.map((item) => mapBookListItem(item.id, item.data()))
    );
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
    const items = await this.populateBookListItems(
      snapshot.docs.map((item) => mapBookListItem(item.id, item.data()))
    );
    const nextCursor = snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null;

    return {
      items,
      nextCursor,
      hasMore: snapshot.docs.length === this.pageSize
    };
  }

  async getBooksByAuthor(
    authorId: string,
    sort: BookSortOption,
    cursor: QueryDocumentSnapshot<DocumentData> | null = null
  ): Promise<PagedQueryResult<BookListItem, QueryDocumentSnapshot<DocumentData>>> {
    const [sortField, sortDirection] = this.resolveSort(sort);
    const authorRef = doc(this.firestore, 'authors', authorId);
    const constraints = [
      where('authorRef', '==', authorRef),
      where('status', '==', 'active'),
      orderBy(sortField, sortDirection),
      limit(this.pageSize)
    ] as const;
    const booksQuery = cursor
      ? query(collection(this.firestore, 'books'), ...constraints, startAfter(cursor))
      : query(collection(this.firestore, 'books'), ...constraints);
    const snapshot = await getDocs(booksQuery);
    const items = await this.populateBookListItems(
      snapshot.docs.map((item) => mapBookListItem(item.id, item.data()))
    );
    const nextCursor = snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null;

    return {
      items,
      nextCursor,
      hasMore: snapshot.docs.length === this.pageSize
    };
  }

  async getBookById(bookId: string): Promise<BookDetails | null> {
    const snapshot = await getDoc(doc(this.firestore, 'books', bookId));
    if (!snapshot.exists()) {
      return null;
    }

    const [book] = await this.populateBookDetails([mapBookDetails(snapshot.id, snapshot.data())]);
    return book ?? null;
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

    return this.populateBookDetails(
      snapshots.flatMap((snapshot) => snapshot.docs).map((item) => mapBookDetails(item.id, item.data()))
    );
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
    const allBooks = await this.populateBookListItems(
      snapshots.flatMap((snapshot) => snapshot.docs).map((item) => mapBookListItem(item.id, item.data()))
    );
    const byId = new Map(allBooks.map((item) => [item.id, item]));

    return ids.map((id) => byId.get(id)).filter((item): item is BookListItem => Boolean(item));
  }

  async searchBookSuggestions(term: string, categoryId = '', authorId = ''): Promise<SearchSuggestion[]> {
    const query = this.sanitizeSearchTerm(term);

    if (query.length < 2) {
      return [];
    }

    const externalResults = await this.searchApiRepository.searchBooks(query, this.searchResultsLimit);
    const items = await this.getBooksByIds(externalResults.map((item) => item.bookUid));
    const filteredItems = this.filterBooksByScope(items, categoryId, authorId);
    const itemsById = new Map(filteredItems.map((item) => [item.id, item]));
    const suggestions: SearchSuggestion[] = [];

    for (const result of externalResults) {
      const book = itemsById.get(result.bookUid);

      if (book) {
        suggestions.push({
          id: book.id,
          title: book.title || result.title,
          authorId: book.authorId,
          authorName: book.authorName,
          coverImage: book.coverImage || '/og-default.svg'
        });
      } else if (!categoryId && !authorId) {
        suggestions.push({
          id: result.bookUid,
          title: result.title,
          authorId: '',
          authorName: '',
          coverImage: '/og-default.svg'
        });
      }

      if (suggestions.length === this.suggestionLimit) {
        break;
      }
    }

    return suggestions;
  }

  async searchBooks(term: string, categoryId = '', authorId = ''): Promise<BookListItem[]> {
    const query = this.sanitizeSearchTerm(term);

    if (query.length < 2) {
      return [];
    }

    const externalResults = await this.searchApiRepository.searchBooks(query, this.searchResultsLimit);
    const items = await this.getBooksByIds(externalResults.map((item) => item.bookUid));
    return this.filterBooksByScope(items, categoryId, authorId);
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

  private async populateBookDetails(books: BookDetails[]): Promise<BookDetails[]> {
    if (!books.length) {
      return [];
    }

    const authorsById = await this.getAuthorsMap(books.map((book) => book.authorId));

    return books.map((book) => ({
      ...book,
      authorName: authorsById.get(book.authorId)?.name ?? ''
    }));
  }

  private async populateBookListItems(items: BookListItem[]): Promise<BookListItem[]> {
    if (!items.length) {
      return [];
    }

    const authorsById = await this.getAuthorsMap(items.map((item) => item.authorId));

    return items.map((item) => ({
      ...item,
      authorName: authorsById.get(item.authorId)?.name ?? ''
    }));
  }

  private async getAuthorsMap(authorIds: string[]): Promise<Map<string, Author>> {
    const authors = await this.authorsRepository.getAuthorsByIds(authorIds);
    return new Map(authors.map((author) => [author.id, author]));
  }

  private sanitizeSearchTerm(term: string) {
    return term.trim().replace(/\s+/g, ' ');
  }

  private filterBooksByScope(items: BookListItem[], categoryId: string, authorId: string) {
    return items.filter((item) => {
      if (authorId) {
        return item.authorId === authorId;
      }

      if (categoryId) {
        return item.categoryId === categoryId;
      }

      return true;
    });
  }
}
