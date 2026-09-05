import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { OrdersRepository } from '../../../data-access/repositories/orders.repository';
import { Order, OrderStatus } from '../../../shared/models/order.model';
import { AuthFacade } from '../auth.facade';

@Component({
  selector: 'app-orders-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './orders-page.component.html',
  styleUrl: './orders-page.component.css'
})
export class OrdersPageComponent {
  private readonly ordersRepository = inject(OrdersRepository);
  private readonly seoService = inject(SeoService);
  private readonly translateService = inject(TranslateService);
  readonly languageService = inject(LanguageService);
  readonly authFacade = inject(AuthFacade);
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.languageService.language();

      this.seoService.setPageSeo({
        title: `${this.translateService.instant('ORDERS.TITLE')} | Novara Book Store`,
        description: this.translateService.instant('ORDERS.COPY'),
        canonicalPath: '/orders',
        language: this.languageService.language(),
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });

    void this.loadOrders();
  }

  shortCode(order: Order) {
    return order.orderNumber || `#${order.id}`;
  }

  formatDate(value: string | null) {
    if (!value) {
      return this.translateService.instant('ORDERS.SOON');
    }

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
      return this.translateService.instant('ORDERS.SOON');
    }

    return new Intl.DateTimeFormat(this.languageService.language() === 'ar' ? 'ar-YE' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(date);
  }

  itemCount(order: Order) {
    return order.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  statusLabel(status: OrderStatus) {
    switch (String(status).toLowerCase()) {
      case 'cancelled':
      case '0':
        return this.translateService.instant('ORDERS.STATUS.CANCELLED');
      case 'processing':
      case '2':
        return this.translateService.instant('ORDERS.STATUS.PROCESSING');
      case 'delivered':
      case '3':
        return this.translateService.instant('ORDERS.STATUS.DELIVERED');
      case 'new':
      case '1':
      default:
        return this.translateService.instant('ORDERS.STATUS.NEW');
    }
  }

  private async loadOrders() {
    if (!this.authFacade.isLoggedIn()) {
      this.loading.set(false);
      this.orders.set([]);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const result = await this.ordersRepository.getOrders();
      this.orders.set(result.items);
    } catch {
      this.errorMessage.set(this.translateService.instant('ORDERS.LOAD_ERROR'));
    } finally {
      this.loading.set(false);
    }
  }
}
