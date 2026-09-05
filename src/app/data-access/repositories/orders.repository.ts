import { inject, Injectable } from '@angular/core';
import { StoreApiClient } from '../../core/api/store-api.client';
import { CheckoutFormValue } from '../../shared/models/checkout-form-value.model';
import { Order } from '../../shared/models/order.model';
import { PagedResult } from '../../shared/models/paged-result.model';
import { mapOrder, mapOrders } from '../mappers/order.mapper';
import { toPagedResult } from '../mappers/paged-result.mapper';

@Injectable({ providedIn: 'root' })
export class OrdersRepository {
  private readonly api = inject(StoreApiClient);

  async createOrder(formValue: CheckoutFormValue): Promise<Order> {
    const { data } = await this.api.post<unknown>('/api/store/orders', {
      governorate: formValue.governorate,
      address: formValue.addressLine,
      contactPhone: formValue.contactPhone,
      notes: formValue.notes || undefined
    });

    const order = mapOrder(data);

    if (!order) {
      throw new Error('Invalid order response');
    }

    return order;
  }

  async getOrders(page = 1, limit = 20): Promise<PagedResult<Order>> {
    const { data, meta } = await this.api.get<unknown[]>('/api/store/orders', {
      params: { page, limit }
    });
    return toPagedResult(mapOrders(data), meta);
  }

  async getOrderById(orderId: number): Promise<Order | null> {
    const { data } = await this.api.get<unknown>(`/api/store/orders/${orderId}`);
    return mapOrder(data);
  }
}
