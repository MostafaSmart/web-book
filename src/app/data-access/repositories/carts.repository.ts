import { inject, Injectable } from '@angular/core';
import {
  DocumentReference,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  deleteDoc
} from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { coerceFirestoreDate } from '../../core/utils/firestore-date';
import { Cart } from '../../shared/models/cart.model';

@Injectable({ providedIn: 'root' })
export class CartsRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);

  async getCart(userUid: string): Promise<Cart | null> {
    const snapshot = await getDoc(doc(this.firestore, 'carts', userUid));

    if (!snapshot.exists()) {
      return null;
    }

    const data = snapshot.data();
    const bookRefs = Array.isArray(data['books']) ? (data['books'] as DocumentReference[]) : [];
    const amount = this.normalizeAmountMap(data['amount']);
    const userRef = data['user'] as DocumentReference | undefined;

    return {
      userId: userRef?.id ?? userUid,
      bookIds: bookRefs.map((item) => item.id),
      amount,
      createdAt: coerceFirestoreDate(data['createdAt'])
    };
  }

  async addToCart(userUid: string, bookId: string, quantity: number) {
    const cartRef = doc(this.firestore, 'carts', userUid);
    const userRef = doc(this.firestore, 'users', userUid);
    const bookRef = doc(this.firestore, 'books', bookId);

    await runTransaction(this.firestore, async (transaction) => {
      const snapshot = await transaction.get(cartRef);
      const currentData = snapshot.data();
      const currentRefs = Array.isArray(currentData?.['books'])
        ? (currentData?.['books'] as DocumentReference[])
        : [];
      const currentAmount = this.normalizeAmountMap(currentData?.['amount']);
      const nextQuantity = (currentAmount[bookId] ?? 0) + quantity;
      const nextRefs = this.mergeBookRefs(currentRefs, bookRef);

      transaction.set(
        cartRef,
        {
          books: nextRefs,
          amount: {
            ...currentAmount,
            [bookId]: nextQuantity
          },
          user: userRef,
          createdAt: currentData?.['createdAt'] ?? serverTimestamp()
        },
        { merge: true }
      );
    });
  }

  async updateCartItemQuantity(userUid: string, bookId: string, quantity: number) {
    if (quantity <= 0) {
      await this.removeCartItem(userUid, bookId);
      return;
    }

    const cartRef = doc(this.firestore, 'carts', userUid);

    await runTransaction(this.firestore, async (transaction) => {
      const snapshot = await transaction.get(cartRef);

      if (!snapshot.exists()) {
        return;
      }

      const currentData = snapshot.data();
      const currentRefs = Array.isArray(currentData['books'])
        ? (currentData['books'] as DocumentReference[])
        : [];
      const currentAmount = this.normalizeAmountMap(currentData['amount']);

      transaction.set(
        cartRef,
        {
          books: currentRefs,
          amount: {
            ...currentAmount,
            [bookId]: quantity
          }
        },
        { merge: true }
      );
    });
  }

  async removeCartItem(userUid: string, bookId: string) {
    const cartRef = doc(this.firestore, 'carts', userUid);

    await runTransaction(this.firestore, async (transaction) => {
      const snapshot = await transaction.get(cartRef);

      if (!snapshot.exists()) {
        return;
      }

      const currentData = snapshot.data();
      const currentRefs = Array.isArray(currentData['books'])
        ? (currentData['books'] as DocumentReference[])
        : [];
      const currentAmount = this.normalizeAmountMap(currentData['amount']);
      const nextAmount = { ...currentAmount };
      delete nextAmount[bookId];
      const nextRefs = currentRefs.filter((item) => item.id !== bookId);

      if (!nextRefs.length) {
        transaction.delete(cartRef);
        return;
      }

      transaction.set(
        cartRef,
        {
          books: nextRefs,
          amount: nextAmount
        },
        { merge: true }
      );
    });
  }

  async deleteCart(userUid: string) {
    await deleteDoc(doc(this.firestore, 'carts', userUid));
  }

  private normalizeAmountMap(value: unknown): Record<string, number> {
    if (!value || typeof value !== 'object') {
      return {};
    }

    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, Number(item ?? 0)])
    );
  }

  private mergeBookRefs(currentRefs: DocumentReference[], nextRef: DocumentReference) {
    const uniqueRefs = new Map(currentRefs.map((item) => [item.id, item]));
    uniqueRefs.set(nextRef.id, nextRef);
    return [...uniqueRefs.values()];
  }
}
