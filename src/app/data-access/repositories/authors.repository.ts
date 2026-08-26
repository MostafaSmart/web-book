import { inject, Injectable } from '@angular/core';
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  orderBy,
  query,
  where
} from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { Author } from '../../shared/models/author.model';
import { mapAuthor } from '../mappers/author.mapper';

@Injectable({ providedIn: 'root' })
export class AuthorsRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);

  async getAuthors(): Promise<Author[]> {
    const snapshot = await getDocs(query(collection(this.firestore, 'authors'), orderBy('name', 'asc')));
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

    return snapshots.flatMap((snapshot) => snapshot.docs).map((item) => mapAuthor(item.id, item.data()));
  }
}
