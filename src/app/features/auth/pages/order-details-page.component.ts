import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import QRCode from 'qrcode';
import { hasDisplayPrice } from '../../../core/utils/display-price';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { OrdersRepository } from '../../../data-access/repositories/orders.repository';
import { OrderItemView } from '../../../shared/models/order-item-view.model';
import { Order, OrderStatus } from '../../../shared/models/order.model';
import { AuthFacade } from '../auth.facade';

@Component({
  selector: 'app-order-details-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './order-details-page.component.html',
  styleUrl: './order-details-page.component.css'
})
export class OrderDetailsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly ordersRepository = inject(OrdersRepository);
  private readonly seoService = inject(SeoService);
  private readonly translateService = inject(TranslateService);
  readonly authFacade = inject(AuthFacade);
  readonly languageService = inject(LanguageService);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly copyMessage = signal<string | null>(null);
  readonly order = signal<Order | null>(null);
  readonly items = signal<OrderItemView[]>([]);
  readonly qrDataUrl = signal<string | null>(null);
  readonly totalAmount = computed(() => this.items().reduce((sum, item) => sum + item.lineTotal, 0));
  readonly totalBooks = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  readonly hasUnpricedItems = computed(() => this.items().some((item) => !item.hasPrice));
  readonly totalCurrency = computed(
    () => this.items().find((item) => item.hasPrice)?.currency ?? 'YER'
  );
  readonly progressStep = computed(() => {
    const status = String(this.order()?.status ?? 'new').toLowerCase();

    if (status === 'cancelled' || status === '0') {
      return 0;
    }

    if (status === 'delivered' || status === '3') {
      return 3;
    }

    if (status === 'processing' || status === '2') {
      return 2;
    }

    return 1;
  });

  constructor() {
    effect(() => {
      this.languageService.language();
      const orderId = this.route.snapshot.paramMap.get('id') ?? '';

      this.seoService.setPageSeo({
        title: `${this.translateService.instant('ORDERS.DETAILS.EYEBROW')} | Novara Book Store`,
        description: this.translateService.instant('ORDERS.DETAILS.TITLE'),
        canonicalPath: orderId ? `/orders/${orderId}` : '/orders',
        language: this.languageService.language(),
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });

    void this.loadOrder();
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

  progressLabel(step: number) {
    switch (step) {
      case 1:
        return this.translateService.instant('ORDERS.STATUS.NEW');
      case 2:
        return this.translateService.instant('ORDERS.STATUS.PROCESSING');
      case 3:
        return this.translateService.instant('ORDERS.STATUS.DELIVERED');
      default:
        return '';
    }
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

  async copyOrderId() {
    const order = this.order();
    const value = order?.orderNumber || (order ? String(order.id) : '');

    if (!value) {
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      this.copyMessage.set(this.translateService.instant('ORDERS.DETAILS.COPY_SUCCESS'));
    } catch {
      this.copyMessage.set(this.translateService.instant('ORDERS.DETAILS.COPY_ERROR'));
    }
  }

  downloadQr() {
    const dataUrl = this.qrDataUrl();
    const order = this.order();

    if (!dataUrl || !order) {
      return;
    }

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `order-${order.orderNumber || order.id}.png`;
    link.click();
  }

  private async loadOrder() {
    const orderId = Number(this.route.snapshot.paramMap.get('id') ?? '');

    if (!Number.isFinite(orderId) || !this.authFacade.isLoggedIn()) {
      this.errorMessage.set(this.translateService.instant('ORDERS.DETAILS.MISSING_ERROR'));
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.copyMessage.set(null);

    try {
      const order = await this.ordersRepository.getOrderById(orderId);
      const currentUserId = this.authFacade.appUser()?.id;

      if (!order || (currentUserId && order.userId !== currentUserId)) {
        this.errorMessage.set(this.translateService.instant('ORDERS.DETAILS.ACCESS_ERROR'));
        return;
      }

      this.order.set(order);
      this.items.set(
        order.items.map((item) => ({
          id: String(item.bookId),
          title: item.title,
          authorName: '',
          coverImage: '/og-default.svg',
          currency: item.currency,
          price: item.unitPrice,
          hasPrice: hasDisplayPrice(item.unitPrice),
          quantity: item.quantity,
          lineTotal: item.lineTotal
        }))
      );

      this.qrDataUrl.set(
        await QRCode.toDataURL(order.orderNumber || String(order.id), {
          width: 280,
          margin: 1
        })
      );
    } catch {
      this.errorMessage.set(this.translateService.instant('ORDERS.DETAILS.LOAD_ERROR'));
    } finally {
      this.loading.set(false);
    }
  }
}
