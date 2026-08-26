import { SlicePipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { hasDisplayPrice } from '../../../../core/utils/display-price';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { BooksRepository } from '../../../../data-access/repositories/books.repository';
import { StoreSettingsRepository } from '../../../../data-access/repositories/store-settings.repository';
import { BookDetails } from '../../../../shared/models/book-details.model';
import { AuthFacade } from '../../../auth/auth.facade';
import { CartFacade } from '../../cart.facade';

@Component({
  selector: 'app-book-details-page',
  imports: [TranslatePipe, SlicePipe, RouterLink],
  templateUrl: './book-details-page.component.html',
  styleUrl: './book-details-page.component.css'
})
export class BookDetailsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly booksRepository = inject(BooksRepository);
  private readonly seoService = inject(SeoService);
  private readonly cartFacade = inject(CartFacade);
  private readonly storeSettingsRepository = inject(StoreSettingsRepository);
  private readonly translateService = inject(TranslateService);
  readonly languageService = inject(LanguageService);
  readonly authFacade = inject(AuthFacade);
  readonly book = signal<BookDetails | null>(null);
  readonly loading = signal(true);
  readonly favoriteLoading = signal(false);
  readonly cartLoading = signal(false);
  readonly showFullDescription = signal(false);
  readonly quantity = signal(1);
  readonly shouldCheckQuantity = signal(true);
  readonly cartMessage = signal<string | null>(null);
  readonly cartError = signal<string | null>(null);
  readonly hasDisplayPrice = hasDisplayPrice;
  readonly isFavorite = computed(() => {
    const book = this.book();
    return book ? this.authFacade.favoriteIds().includes(book.id) : false;
  });
  readonly gallery = computed(() => {
    const book = this.book();
    if (!book) {
      return [];
    }

    return [book.coverImage, ...book.images.filter((image) => image !== book.coverImage)];
  });

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const book = this.book();
      const bookId = this.route.snapshot.paramMap.get('id') ?? '';
      const isArabic = language === 'ar';

      if (!book && !this.loading()) {
        this.seoService.setPageSeo({
          title: isArabic ? 'كتاب غير موجود | متجر نوفارا بوك' : 'Book Not Found | Novara Book Store',
          description: isArabic
            ? 'الكتاب المطلوب غير متوفر حالياً في متجر نوفارا بوك.'
            : 'The requested book is not available right now at Novara Book Store.',
          canonicalPath: bookId ? `/books/${bookId}` : '/books/recent',
          language,
          robots: 'noindex,nofollow'
        });
        return;
      }

      if (!book) {
        this.seoService.setPageSeo({
          title: isArabic ? 'تفاصيل الكتاب | متجر نوفارا بوك' : 'Book Details | Novara Book Store',
          description: isArabic
            ? 'اكتشف تفاصيل الكتاب من متجر نوفارا بوك.'
            : 'Discover detailed information about the selected book at Novara Book Store.',
          canonicalPath: bookId ? `/books/${bookId}` : '/books/recent',
          language
        });
        return;
      }

      this.seoService.setPageSeo({
        title: isArabic ? `${book.title} | متجر نوفارا بوك` : `${book.title} | Novara Book Store`,
        description: this.seoService.truncateDescription(
          isArabic
            ? `${book.description} الكاتب: ${book.authorName}.`
            : `${book.description} Author: ${book.authorName}.`
        ),
        canonicalPath: `/books/${book.id}`,
        language,
        ogType: 'book',
        image: book.coverImage || this.seoService.defaultOgImage,
        structuredData: [
          this.seoService.buildBookStructuredData(language, {
            id: book.id,
            title: book.title,
            description: book.description,
            authorName: book.authorName,
            categoryName: book.categoryName,
            coverImage: book.coverImage,
            price: book.price,
            currency: book.currency,
            rating: book.rating,
            ratingCount: book.ratingCount
          })
        ]
      });
    });

    void this.loadBook();
    void this.loadQuantitySetting();
  }

  async loadBook() {
    this.loading.set(true);
    const bookId = this.route.snapshot.paramMap.get('id');

    if (!bookId) {
      this.loading.set(false);
      return;
    }

    try {
      this.book.set(await this.booksRepository.getBookById(bookId));
    } finally {
      this.loading.set(false);
    }
  }

  async toggleFavorite() {
    const book = this.book();

    if (!book) {
      return;
    }

    if (!this.authFacade.isLoggedIn()) {
      await this.router.navigate(['/auth/login']);
      return;
    }

    this.favoriteLoading.set(true);

    try {
      await this.authFacade.toggleFavorite(book.id);
    } finally {
      this.favoriteLoading.set(false);
    }
  }

  updateQuantity(event: Event) {
    const target = event.target as HTMLInputElement | null;
    const nextValue = Number(target?.value ?? 1);
    this.quantity.set(Number.isFinite(nextValue) && nextValue > 0 ? Math.floor(nextValue) : 1);
  }

  async addToCart() {
    const book = this.book();
    const quantity = this.quantity();
    this.cartMessage.set(null);
    this.cartError.set(null);

    if (!book) {
      return;
    }

    if (!this.authFacade.isLoggedIn()) {
      await this.router.navigate(['/auth/login']);
      return;
    }

    if (quantity <= 0 || (this.shouldCheckQuantity() && quantity > book.quantity)) {
      this.cartError.set(this.translateService.instant('BOOKS.DETAILS.STOCK_ERROR'));
      return;
    }

    this.cartLoading.set(true);

    try {
      await this.cartFacade.addToCart(book.id, quantity);
      this.cartMessage.set(this.translateService.instant('BOOKS.DETAILS.CART_SUCCESS'));
    } catch {
      this.cartError.set(this.translateService.instant('BOOKS.DETAILS.CART_ERROR'));
    } finally {
      this.cartLoading.set(false);
    }
  }

  private async loadQuantitySetting() {
    this.shouldCheckQuantity.set(await this.storeSettingsRepository.shouldCheckQuantity());
  }
}
