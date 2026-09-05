import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { Cart } from '../../shared/models/cart.model';
import { mapCart } from '../mappers/cart.mapper';

@Injectable({ providedIn: 'root' })
export class CartsRepository {
  private readonly api = inject(StoreApiClient);

  async getCart(): Promise<Cart> {
    const { data } = await this.api.get<unknown>('/api/store/cart');
    return mapCart(data);
  }

  async addToCart(bookId: number, quantity = 1): Promise<Cart> {
    const body: Record<string, number> = { bookId };

    if (quantity !== 1) {
      body['quantity'] = quantity;
    }

    const { data } = await this.api.post<unknown>('/api/store/cart/items', body);
    return mapCart(data);
  }

  async setItemQuantity(bookId: number, quantity: number): Promise<Cart> {
    if (quantity <= 0) {
      return this.removeItem(bookId);
    }

    return this.addToCart(bookId, quantity);
  }

  async decreaseItem(bookId: number, quantity?: number): Promise<Cart> {
    const body: Record<string, number> = { bookId };

    if (quantity !== undefined) {
      body['quantity'] = quantity;
    }

    const { data } = await this.api.post<unknown>('/api/store/cart/items/decrease', body);
    return mapCart(data);
  }

  async removeItem(bookId: number): Promise<Cart> {
    return this.decreaseItem(bookId, 0);
  }
}
