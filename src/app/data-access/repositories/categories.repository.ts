import { inject, Injectable } from '@angular/core';
import { collection, doc, getDoc, getDocs, orderBy, query, where } from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { Category } from '../../shared/models/category.model';
import { mapCategory } from '../mappers/category.mapper';

@Injectable({ providedIn: 'root' })
export class CategoriesRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);

  async getCategories(): Promise<Category[]> {
    const snapshot = await getDocs(
      query(collection(this.firestore, 'categories'), where('active', '==', true), orderBy('sortOrder', 'asc'))
    );

    return snapshot.docs.map((item) => mapCategory(item.id, item.data()));
  }

  async getHomeCategories(): Promise<Category[]> {
    const snapshot = await getDocs(
      query(
        collection(this.firestore, 'categories'),
        where('active', '==', true),
        where('homeOrder', '>', 0),
        orderBy('homeOrder', 'asc')
      )
    );

    return snapshot.docs.map((item) => mapCategory(item.id, item.data()));
  }

  async getCategoryById(categoryId: string): Promise<Category | null> {
    const snapshot = await getDoc(doc(this.firestore, 'categories', categoryId));
    return snapshot.exists() ? mapCategory(snapshot.id, snapshot.data()) : null;
  }
}
