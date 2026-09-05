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
  readonly itemCount = computed(() => this.cart()?.totalQuantity ?? 0);

  constructor() {
    effect(() => {
      const loggedIn = this.authFacade.isLoggedIn();

      if (!loggedIn) {
        this.cart.set(null);
        this.initialized.set(true);
        return;
      }

      void this.loadCart();
    });
  }

  async loadCart() {
    if (!this.authFacade.isLoggedIn()) {
      this.cart.set(null);
      this.initialized.set(true);
      return;
    }

    this.loading.set(true);

    try {
      this.cart.set(await this.cartsRepository.getCart());
      this.initialized.set(true);
    } catch {
      this.cart.set(null);
      this.initialized.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  async refresh() {
    if (!this.authFacade.isLoggedIn()) {
      this.cart.set(null);
      return;
    }

    await this.loadCart();
  }

  async addToCart(bookId: number, quantity: number) {
    if (!this.authFacade.isLoggedIn()) {
      throw new Error('user-not-logged-in');
    }

    this.cart.set(await this.cartsRepository.addToCart(bookId, quantity));
  }

  async increaseItem(bookId: number) {
    if (!this.authFacade.isLoggedIn()) {
      throw new Error('user-not-logged-in');
    }

    this.cart.set(await this.cartsRepository.addToCart(bookId));
  }

  async decreaseItem(bookId: number) {
    if (!this.authFacade.isLoggedIn()) {
      throw new Error('user-not-logged-in');
    }

    this.cart.set(await this.cartsRepository.decreaseItem(bookId));
  }

  async setQuantity(bookId: number, quantity: number) {
    if (!this.authFacade.isLoggedIn()) {
      throw new Error('user-not-logged-in');
    }

    this.cart.set(await this.cartsRepository.setItemQuantity(bookId, quantity));
  }

  async removeItem(bookId: number) {
    if (!this.authFacade.isLoggedIn()) {
      throw new Error('user-not-logged-in');
    }

    this.cart.set(await this.cartsRepository.removeItem(bookId));
  }

  async clearLocal() {
    this.cart.set(null);
  }
}
