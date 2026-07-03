import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthFacade } from '../auth/auth.facade';
import { CartsRepository } from '../../data-access/repositories/carts.repository';
import { Cart } from '../../shared/models/cart.model';

@Injectable({ providedIn: 'root' })
export class CartFacade {
  private readonly authFacade = inject(AuthFacade);
  private readonly cartsRepository = inject(CartsRepository);

  readonly cart = signal<Cart | null>(null);
  readonly loading = signal(false);
  readonly initialized = signal(false);
  readonly itemCount = computed(() =>
    Object.values(this.cart()?.amount ?? {}).reduce((total, quantity) => total + quantity, 0)
  );

  constructor() {
    effect(() => {
      const userUid = this.authFacade.firebaseUser()?.uid;

      if (!userUid) {
        this.cart.set(null);
        this.initialized.set(true);
        return;
      }

      void this.loadCart(userUid);
    });
  }

  async loadCart(userUid: string) {
    this.loading.set(true);

    try {
      this.cart.set(await this.cartsRepository.getCart(userUid));
      this.initialized.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  async refresh() {
    const userUid = this.authFacade.firebaseUser()?.uid;

    if (!userUid) {
      this.cart.set(null);
      return;
    }

    await this.loadCart(userUid);
  }

  async addToCart(bookId: string, quantity: number) {
    const userUid = this.authFacade.firebaseUser()?.uid;

    if (!userUid) {
      throw new Error('user-not-logged-in');
    }

    await this.cartsRepository.addToCart(userUid, bookId, quantity);
    await this.refresh();
  }

  async updateQuantity(bookId: string, quantity: number) {
    const userUid = this.authFacade.firebaseUser()?.uid;

    if (!userUid) {
      throw new Error('user-not-logged-in');
    }

    await this.cartsRepository.updateCartItemQuantity(userUid, bookId, quantity);
    await this.refresh();
  }

  async removeItem(bookId: string) {
    const userUid = this.authFacade.firebaseUser()?.uid;

    if (!userUid) {
      throw new Error('user-not-logged-in');
    }

    await this.cartsRepository.removeCartItem(userUid, bookId);
    await this.refresh();
  }

  async clear() {
    const userUid = this.authFacade.firebaseUser()?.uid;

    if (!userUid) {
      return;
    }

    await this.cartsRepository.deleteCart(userUid);
    this.cart.set(null);
  }
}
