import { inject, Injectable } from '@angular/core';
import {
  DocumentData,
  QueryDocumentSnapshot,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter
} from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { BookDetails } from '../../shared/models/book-details.model';
import { BookListItem } from '../../shared/models/book-list-item.model';
import { PagedQueryResult } from '../../shared/models/paged-query-result.model';
import { mapBookDetails, mapBookListItem } from '../mappers/book.mapper';

@Injectable({ providedIn: 'root' })
export class BooksRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);

  async getRecentBooks(
    cursor: QueryDocumentSnapshot<DocumentData> | null = null
  ): Promise<PagedQueryResult<BookListItem, QueryDocumentSnapshot<DocumentData>>> {
    const constraints = [orderBy('createdAt', 'desc'), limit(20)] as const;
    const booksQuery = cursor
      ? query(collection(this.firestore, 'books'), ...constraints, startAfter(cursor))
      : query(collection(this.firestore, 'books'), ...constraints);
    const snapshot = await getDocs(booksQuery);
    const items = snapshot.docs.map((item) => mapBookListItem(item.id, item.data()));
    const nextCursor = snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null;

    return {
      items,
      nextCursor,
      hasMore: snapshot.docs.length === 20
    };
  }

  async getBookById(bookId: string): Promise<BookDetails | null> {
    const snapshot = await getDoc(doc(this.firestore, 'books', bookId));
    return snapshot.exists() ? mapBookDetails(snapshot.id, snapshot.data()) : null;
  }
}
