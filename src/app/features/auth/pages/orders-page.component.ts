import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { OrdersRepository } from '../../../data-access/repositories/orders.repository';
import { Order } from '../../../shared/models/order.model';
import { AuthFacade } from '../auth.facade';

@Component({
  selector: 'app-orders-page',
  imports: [RouterLink],
  templateUrl: './orders-page.component.html',
  styleUrl: './orders-page.component.css'
})
export class OrdersPageComponent {
  private readonly ordersRepository = inject(OrdersRepository);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly authFacade = inject(AuthFacade);
  readonly isArabic = computed(() => this.languageService.language() === 'ar');
  readonly pageTitle = computed(() => (this.isArabic() ? 'طلباتي' : 'My orders'));
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'طلباتي | متجر نوفارا بوك' : 'My Orders | Novara Book Store',
        description: isArabic
          ? 'استعرض طلباتك السابقة والحالية داخل متجر نوفارا بوك.'
          : 'Review your previous and current orders at Novara Book Store.',
        canonicalPath: '/orders',
        language,
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });

    void this.loadOrders();
  }

  text(arabic: string, english: string) {
    return this.isArabic() ? arabic : english;
  }

  shortCode(orderId: string) {
    return `#${orderId.slice(-8)}`;
  }

  formatDate(value: Date | null) {
    if (!value) {
      return this.text('قريباً', 'Soon');
    }

    return new Intl.DateTimeFormat(this.isArabic() ? 'ar-YE' : 'en-US', {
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
        return this.text('ملغي', 'Cancelled');
      case 2:
        return this.text('تحت المعالجة', 'Processing');
      case 3:
        return this.text('تم التسليم', 'Delivered');
      case 1:
      default:
        return this.text('جديد', 'New');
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
      this.errorMessage.set(this.text('تعذر تحميل الطلبات حالياً.', 'We could not load your orders right now.'));
    } finally {
      this.loading.set(false);
    }
  }
}
