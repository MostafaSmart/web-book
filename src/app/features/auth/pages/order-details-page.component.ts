import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { BooksRepository } from '../../../data-access/repositories/books.repository';
import { OrdersRepository } from '../../../data-access/repositories/orders.repository';
import { OrderItemView } from '../../../shared/models/order-item-view.model';
import { Order } from '../../../shared/models/order.model';
import { AuthFacade } from '../auth.facade';

@Component({
  selector: 'app-order-details-page',
  imports: [RouterLink],
  templateUrl: './order-details-page.component.html',
  styleUrl: './order-details-page.component.css'
})
export class OrderDetailsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly ordersRepository = inject(OrdersRepository);
  private readonly booksRepository = inject(BooksRepository);
  private readonly seoService = inject(SeoService);
  readonly authFacade = inject(AuthFacade);
  readonly languageService = inject(LanguageService);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly copyMessage = signal<string | null>(null);
  readonly order = signal<Order | null>(null);
  readonly items = signal<OrderItemView[]>([]);
  readonly qrDataUrl = signal<string | null>(null);
  readonly isArabic = computed(() => this.languageService.language() === 'ar');
  readonly totalAmount = computed(() => this.items().reduce((sum, item) => sum + item.lineTotal, 0));
  readonly totalBooks = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  readonly totalCurrency = computed(() => this.items()[0]?.currency ?? 'YER');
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
      const language = this.languageService.language();
      const isArabic = language === 'ar';
      const orderId = this.route.snapshot.paramMap.get('id') ?? '';

      this.seoService.setPageSeo({
        title: isArabic ? 'تفاصيل الطلب | متجر نوفارا بوك' : 'Order details | Novara Book Store',
        description: isArabic
          ? 'راجع تفاصيل طلبك وحالته الحالية داخل متجر نوفارا بوك.'
          : 'Review your order details and current status at Novara Book Store.',
        canonicalPath: orderId ? `/orders/${orderId}` : '/orders',
        language,
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });

    void this.loadOrder();
  }

  text(arabic: string, english: string) {
    return this.isArabic() ? arabic : english;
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

  progressLabel(step: number) {
    switch (step) {
      case 1:
        return this.text('جديد', 'New');
      case 2:
        return this.text('تحت المعالجة', 'Processing');
      case 3:
        return this.text('تم التسليم', 'Delivered');
      default:
        return '';
    }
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

  async copyOrderId() {
    const orderId = this.order()?.id;

    if (!orderId) {
      return;
    }

    try {
      await navigator.clipboard.writeText(orderId);
      this.copyMessage.set(this.text('تم نسخ رقم الطلب.', 'The order ID was copied.'));
    } catch {
      this.copyMessage.set(this.text('تعذر نسخ رقم الطلب حالياً.', 'We could not copy the order ID right now.'));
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
      this.errorMessage.set(this.text('تعذر العثور على الطلب المطلوب.', 'We could not find the requested order.'));
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.copyMessage.set(null);

    try {
      const order = await this.ordersRepository.getOrderById(orderId);

      if (!order || order.userId !== userUid) {
        this.errorMessage.set(this.text('هذا الطلب غير متاح لهذا الحساب.', 'This order is not available for this account.'));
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
            title: book?.title ?? this.text('كتاب غير متاح حالياً', 'Unavailable book'),
            author: book?.author ?? this.text('بيانات غير متوفرة', 'Unknown details'),
            coverImage: book?.coverImage || '/og-default.svg',
            currency: book?.currency ?? 'YER',
            price: book?.price ?? 0,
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
      this.errorMessage.set(this.text('تعذر تحميل تفاصيل الطلب حالياً.', 'We could not load the order details right now.'));
    } finally {
      this.loading.set(false);
    }
  }
}
