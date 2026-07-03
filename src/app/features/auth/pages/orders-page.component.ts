import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { OrdersRepository } from '../../../data-access/repositories/orders.repository';
import { Order } from '../../../shared/models/order.model';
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

  shortCode(orderId: string) {
    return `#${orderId.slice(-8)}`;
  }

  formatDate(value: Date | null) {
    if (!value) {
      return this.translateService.instant('ORDERS.SOON');
    }

    return new Intl.DateTimeFormat(this.languageService.language() === 'ar' ? 'ar-YE' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(value);
  }

  itemCount(order: Order) {
    return Object.values(order.amount).reduce((sum, quantity) => sum + quantity, 0);
  }

  statusLabel(status: number) {
    switch (status) {
      case 0:
        return this.translateService.instant('ORDERS.STATUS.CANCELLED');
      case 2:
        return this.translateService.instant('ORDERS.STATUS.PROCESSING');
      case 3:
        return this.translateService.instant('ORDERS.STATUS.DELIVERED');
      case 1:
      default:
        return this.translateService.instant('ORDERS.STATUS.NEW');
    }
  }

  private async loadOrders() {
    const userUid = this.authFacade.firebaseUser()?.uid;

    if (!userUid) {
      this.loading.set(false);
      this.orders.set([]);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      this.orders.set(await this.ordersRepository.getOrdersByUser(userUid));
    } catch {
      this.errorMessage.set(this.translateService.instant('ORDERS.LOAD_ERROR'));
    } finally {
      this.loading.set(false);
    }
  }
}
