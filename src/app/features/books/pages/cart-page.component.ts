import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { hasDisplayPrice } from '../../../core/utils/display-price';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { BooksRepository } from '../../../data-access/repositories/books.repository';
import { OrdersRepository } from '../../../data-access/repositories/orders.repository';
import { StoreSettingsRepository } from '../../../data-access/repositories/store-settings.repository';
import { CartItemView } from '../../../shared/models/cart-item-view.model';
import { AuthFacade } from '../../auth/auth.facade';
import { CartFacade } from '../cart.facade';

type CartStep = 1 | 2;

@Component({
  selector: 'app-cart-page',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.css'
})
export class CartPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly booksRepository = inject(BooksRepository);
  private readonly ordersRepository = inject(OrdersRepository);
  private readonly storeSettingsRepository = inject(StoreSettingsRepository);
  private readonly seoService = inject(SeoService);
  private readonly router = inject(Router);
  private readonly translateService = inject(TranslateService);
  readonly authFacade = inject(AuthFacade);
  readonly cartFacade = inject(CartFacade);
  readonly languageService = inject(LanguageService);

  readonly step = signal<CartStep>(1);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly updatingBookId = signal<string | null>(null);
  readonly shouldCheckQuantity = signal(true);
  readonly items = signal<CartItemView[]>([]);
  readonly hasItems = computed(() => this.items().length > 0);
  readonly totalAmount = computed(() => this.items().reduce((sum, item) => sum + item.lineTotal, 0));
  readonly totalBooks = computed(() => this.items().reduce((sum, item) => sum + item.requestedQuantity, 0));
  readonly hasUnpricedItems = computed(() => this.items().some((item) => !item.hasPrice));
  readonly totalCurrency = computed(() => this.items().find((item) => item.hasPrice)?.currency ?? 'YER');
  readonly canContinue = computed(() => this.hasItems() && !this.loading());
  readonly governorates = [
    { value: 'إب', en: 'Ibb' },
    { value: 'صنعاء', en: 'Sanaa' },
    { value: 'عدن', en: 'Aden' },
    { value: 'تعز', en: 'Taiz' },
    { value: 'الحديدة', en: 'Al Hudaydah' },
    { value: 'حضرموت', en: 'Hadramaut' },
    { value: 'ذمار', en: 'Dhamar' },
    { value: 'مأرب', en: 'Marib' },
    { value: 'أمانة العاصمة', en: 'Capital Secretariat' },
    { value: 'البيضاء', en: 'Al Bayda' }
  ];
  readonly checkoutForm = this.formBuilder.nonNullable.group({
    governorate: ['إب', [Validators.required]],
    addressLine: [''],
    contactPhone: [''],
    notes: ['']
  });

  constructor() {
    effect(() => {
      this.languageService.language();

      this.seoService.setPageSeo({
        title: `${this.translateService.instant('CART.EYEBROW')} | Novara Book Store`,
        description: this.translateService.instant('CART.COPY'),
        canonicalPath: '/cart',
        language: this.languageService.language(),
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });

    void this.loadCartItems();
    void this.loadQuantitySetting();
  }

  governorateLabel(item: { value: string; en: string }) {
    return this.languageService.language() === 'ar' ? item.value : item.en;
  }

  async loadCartItems() {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await this.cartFacade.refresh();
      const cart = this.cartFacade.cart();

      if (!cart?.bookIds.length) {
        this.items.set([]);
        this.step.set(1);
        return;
      }

      const books = await this.booksRepository.getBookDetailsByIds(cart.bookIds);
      const byId = new Map(books.map((book) => [book.id, book]));

      this.items.set(
        cart.bookIds
          .map((bookId) => {
            const book = byId.get(bookId);

            if (!book) {
              return null;
            }

            const requestedQuantity = cart.amount[bookId] ?? 0;
            return {
              id: book.id,
              title: book.title,
              authorName: book.authorName,
              coverImage: book.coverImage,
              currency: book.currency,
              price: book.price,
              hasPrice: hasDisplayPrice(book.price),
              availableQuantity: book.quantity,
              requestedQuantity,
              lineTotal: book.price * requestedQuantity
            } satisfies CartItemView;
          })
          .filter((item): item is CartItemView => Boolean(item))
      );
    } catch {
      this.errorMessage.set(this.translateService.instant('CART.LOAD_ERROR'));
    } finally {
      this.loading.set(false);
    }
  }

  async updateQuantity(item: CartItemView, rawValue: string) {
    const nextQuantity = Number(rawValue);

    if (!Number.isFinite(nextQuantity)) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.updatingBookId.set(item.id);

    try {
      if (this.shouldCheckQuantity() && nextQuantity > item.availableQuantity) {
        throw new Error('insufficient-stock');
      }

      await this.cartFacade.updateQuantity(item.id, nextQuantity);
      await this.loadCartItems();
      this.successMessage.set(
        nextQuantity > 0
          ? this.translateService.instant('CART.UPDATE_SUCCESS')
          : this.translateService.instant('CART.REMOVE_SUCCESS')
      );
    } catch (error) {
      this.errorMessage.set(this.resolveCartError(error));
    } finally {
      this.updatingBookId.set(null);
    }
  }

  async removeItem(bookId: string) {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.updatingBookId.set(bookId);

    try {
      await this.cartFacade.removeItem(bookId);
      await this.loadCartItems();
      this.successMessage.set(this.translateService.instant('CART.REMOVE_SUCCESS'));
    } catch {
      this.errorMessage.set(this.translateService.instant('CART.REMOVE_ERROR'));
    } finally {
      this.updatingBookId.set(null);
    }
  }

  goToStep(step: CartStep) {
    if (step === 2 && !this.canContinue()) {
      return;
    }

    this.step.set(step);
  }

  async submitOrder() {
    if (this.checkoutForm.invalid || !this.hasItems()) {
      this.checkoutForm.markAllAsTouched();
      return;
    }

    const user = this.authFacade.appUser();
    const firebaseUser = this.authFacade.firebaseUser();

    if (!user || !firebaseUser) {
      await this.router.navigate(['/auth/login']);
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    try {
      const orderId = await this.ordersRepository.createOrderFromCart(
        firebaseUser.uid,
        user.fullName,
        this.checkoutForm.getRawValue()
      );
      await this.cartFacade.refresh();
      await this.router.navigate(['/orders/success', orderId]);
    } catch (error) {
      this.errorMessage.set(this.resolveCheckoutError(error));
    } finally {
      this.saving.set(false);
    }
  }

  private resolveCartError(error: unknown) {
    if (error instanceof Error && error.message === 'insufficient-stock') {
      return this.translateService.instant('CART.STOCK_ERROR');
    }

    return this.translateService.instant('CART.UPDATE_ERROR');
  }

  private resolveCheckoutError(error: unknown) {
    if (error instanceof Error) {
      switch (error.message) {
        case 'cart-empty':
          return this.translateService.instant('CART.EMPTY_ERROR');
        case 'book-not-active':
          return this.translateService.instant('CART.BOOK_INACTIVE_ERROR');
        case 'insufficient-stock':
          return this.translateService.instant('CART.CHECKOUT_STOCK_ERROR');
      }
    }

    return this.translateService.instant('CART.CHECKOUT_ERROR');
  }

  private async loadQuantitySetting() {
    this.shouldCheckQuantity.set(await this.storeSettingsRepository.shouldCheckQuantity());
  }
}
