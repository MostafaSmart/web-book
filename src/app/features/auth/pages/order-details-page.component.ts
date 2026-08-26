import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import QRCode from 'qrcode';
import { hasDisplayPrice } from '../../../core/utils/display-price';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { BooksRepository } from '../../../data-access/repositories/books.repository';
import { OrdersRepository } from '../../../data-access/repositories/orders.repository';
import { OrderItemView } from '../../../shared/models/order-item-view.model';
import { Order } from '../../../shared/models/order.model';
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
  private readonly booksRepository = inject(BooksRepository);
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
  readonly totalCurrency = computed(() => this.items().find((item) => item.hasPrice)?.currency ?? 'YER');
  readonly progressStep = computed(() => {
    const status = this.order()?.status ?? 1;

    if (status === 0) {
      return 0;
    }

    if (status === 3) {
      return 3;
    }

    if (status === 2) {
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

  formatDate(value: Date | null) {
    if (!value) {
      return this.translateService.instant('ORDERS.SOON');
    }

    return new Intl.DateTimeFormat(this.languageService.language() === 'ar' ? 'ar-YE' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(value);
  }

  async copyOrderId() {
    const orderId = this.order()?.id;

    if (!orderId) {
      return;
    }

    try {
      await navigator.clipboard.writeText(orderId);
      this.copyMessage.set(this.translateService.instant('ORDERS.DETAILS.COPY_SUCCESS'));
    } catch {
      this.copyMessage.set(this.translateService.instant('ORDERS.DETAILS.COPY_ERROR'));
    }
  }

  downloadQr() {
    const dataUrl = this.qrDataUrl();
    const orderId = this.order()?.id;

    if (!dataUrl || !orderId) {
      return;
    }

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `order-${orderId}.png`;
    link.click();
  }

  private async loadOrder() {
    const orderId = this.route.snapshot.paramMap.get('id') ?? '';
    const userUid = this.authFacade.firebaseUser()?.uid;

    if (!orderId || !userUid) {
      this.errorMessage.set(this.translateService.instant('ORDERS.DETAILS.MISSING_ERROR'));
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.copyMessage.set(null);

    try {
      const order = await this.ordersRepository.getOrderById(orderId);

      if (!order || order.userId !== userUid) {
        this.errorMessage.set(this.translateService.instant('ORDERS.DETAILS.ACCESS_ERROR'));
        return;
      }

      this.order.set(order);
      const books = await this.booksRepository.getBookDetailsByIds(order.bookIds);
      const byId = new Map(books.map((book) => [book.id, book]));

      this.items.set(
        order.bookIds.map((bookId) => {
          const book = byId.get(bookId);
          const quantity = order.amount[bookId] ?? 0;

          return {
            id: bookId,
            title: book?.title ?? this.translateService.instant('ORDERS.DETAILS.UNAVAILABLE_BOOK'),
            authorName: book?.authorName ?? this.translateService.instant('ORDERS.DETAILS.UNKNOWN_DETAILS'),
            coverImage: book?.coverImage || '/og-default.svg',
            currency: book?.currency ?? 'YER',
            price: book?.price ?? 0,
            hasPrice: hasDisplayPrice(book?.price),
            quantity,
            lineTotal: (book?.price ?? 0) * quantity
          } satisfies OrderItemView;
        })
      );

      this.qrDataUrl.set(
        await QRCode.toDataURL(order.id, {
          width: 280,
          margin: 1,
          color: {
            dark: '#0b2030',
            light: '#ffffff'
          }
        })
      );
    } catch {
      this.errorMessage.set(this.translateService.instant('ORDERS.DETAILS.LOAD_ERROR'));
    } finally {
      this.loading.set(false);
    }
  }
}
