import { inject, Injectable } from '@angular/core';
import {
  DocumentReference,
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where
} from 'firebase/firestore';
import { FIREBASE_FIRESTORE } from '../../core/tokens/firebase.tokens';
import { coerceFirestoreDate } from '../../core/utils/firestore-date';
import { BooksRepository } from './books.repository';
import { CartsRepository } from './carts.repository';
import { CheckoutFormValue } from '../../shared/models/checkout-form-value.model';
import { Order } from '../../shared/models/order.model';
import { OrderStatus } from '../../shared/models/order-status.type';
import { StoreSettingsRepository } from './store-settings.repository';

@Injectable({ providedIn: 'root' })
export class OrdersRepository {
  private readonly firestore = inject(FIREBASE_FIRESTORE);
  private readonly booksRepository = inject(BooksRepository);
  private readonly cartsRepository = inject(CartsRepository);
  private readonly storeSettingsRepository = inject(StoreSettingsRepository);
  private readonly workerUrl = 'https://admin.notification.novarabook.com/';

  async createOrderFromCart(userUid: string, userFullName: string, checkout: CheckoutFormValue) {
    const cart = await this.cartsRepository.getCart(userUid);
    const checkQuantity = await this.storeSettingsRepository.shouldCheckQuantity();

    if (!cart || !cart.bookIds.length) {
      throw new Error('cart-empty');
    }

    const books = await this.booksRepository.getBookDetailsByIds(cart.bookIds);
    const byId = new Map(books.map((item) => [item.id, item]));

    for (const bookId of cart.bookIds) {
      const book = byId.get(bookId);
      const requestedQuantity = cart.amount[bookId] ?? 0;

      if (!book || book.status !== 'active') {
        throw new Error('book-not-active');
      }

      if (requestedQuantity <= 0) {
        throw new Error('insufficient-stock');
      }

      if (checkQuantity && requestedQuantity > book.quantity) {
        throw new Error('insufficient-stock');
      }
    }

    const userRef = doc(this.firestore, 'users', userUid);
    const bookRefs = cart.bookIds.map((bookId) => doc(this.firestore, 'books', bookId));
    const orderRef = await addDoc(collection(this.firestore, 'orders'), {
      user: userRef,
      books: bookRefs,
      amount: cart.amount,
      status: 1 satisfies OrderStatus,
      address: {
        governorate: checkout.governorate,
        addressLine: checkout.addressLine,
        contactPhone: checkout.contactPhone,
        notes: checkout.notes
      },
      createdAt: serverTimestamp()
    });

    await this.cartsRepository.deleteCart(userUid);

    try {
      await fetch(this.workerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user: userFullName,
          orderId: orderRef.id
        })
      });
    } catch (error) {
      console.error('Failed to notify order worker', error);
    }

    return orderRef.id;
  }

  async getOrdersByUser(userUid: string): Promise<Order[]> {
    const userRef = doc(this.firestore, 'users', userUid);
    const snapshot = await getDocs(
      query(collection(this.firestore, 'orders'), where('user', '==', userRef), orderBy('createdAt', 'desc'))
    );

    return snapshot.docs.map((item) => this.mapOrder(item.id, item.data()));
  }

  async getOrderById(orderId: string): Promise<Order | null> {
    const snapshot = await getDoc(doc(this.firestore, 'orders', orderId));
    return snapshot.exists() ? this.mapOrder(snapshot.id, snapshot.data()) : null;
  }

  private mapOrder(id: string, data: Record<string, unknown>): Order {
    const bookRefs = Array.isArray(data['books']) ? (data['books'] as DocumentReference[]) : [];
    const userRef = data['user'] as DocumentReference | undefined;
    const amount = data['amount'] && typeof data['amount'] === 'object' ? (data['amount'] as Record<string, unknown>) : {};
    const address = data['address'] && typeof data['address'] === 'object' ? (data['address'] as Record<string, unknown>) : {};

    return {
      id,
      userId: userRef?.id ?? '',
      bookIds: bookRefs.map((item) => item.id),
      amount: Object.fromEntries(
        Object.entries(amount).map(([key, value]) => [key, Number(value ?? 0)])
      ),
      status: Number(data['status'] ?? 1) as OrderStatus,
      address: {
        governorate: String(address['governorate'] ?? 'إب'),
        addressLine: String(address['addressLine'] ?? ''),
        contactPhone: String(address['contactPhone'] ?? ''),
        notes: String(address['notes'] ?? '')
      },
      createdAt: coerceFirestoreDate(data['createdAt'])
    };
  }
}
