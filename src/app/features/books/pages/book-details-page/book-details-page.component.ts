import { SlicePipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { BooksRepository } from '../../../../data-access/repositories/books.repository';
import { CartFacade } from '../../cart.facade';
import { BookDetails } from '../../../../shared/models/book-details.model';
import { AuthFacade } from '../../../auth/auth.facade';

@Component({
  selector: 'app-book-details-page',
  imports: [TranslatePipe, SlicePipe],
  templateUrl: './book-details-page.component.html',
  styleUrl: './book-details-page.component.css'
})
export class BookDetailsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly booksRepository = inject(BooksRepository);
  private readonly seoService = inject(SeoService);
  private readonly cartFacade = inject(CartFacade);
  readonly languageService = inject(LanguageService);
  readonly authFacade = inject(AuthFacade);
  readonly book = signal<BookDetails | null>(null);
  readonly loading = signal(true);
  readonly favoriteLoading = signal(false);
  readonly cartLoading = signal(false);
  readonly showFullDescription = signal(false);
  readonly quantity = signal(1);
  readonly cartMessage = signal<string | null>(null);
  readonly cartError = signal<string | null>(null);
  readonly isArabic = computed(() => this.languageService.language() === 'ar');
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
            ? `${book.description} الكاتب: ${book.author}.`
            : `${book.description} Author: ${book.author}.`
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
            author: book.author,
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

    if (quantity <= 0 || quantity > book.quantity) {
      this.cartError.set(
        this.isArabic() ? 'الكمية المطلوبة غير متاحة حالياً.' : 'The requested quantity is not available.'
      );
      return;
    }

    this.cartLoading.set(true);

    try {
      await this.cartFacade.addToCart(book.id, quantity);
      this.cartMessage.set(
        this.isArabic() ? 'تمت إضافة الكتاب إلى السلة بنجاح.' : 'The book was added to your cart successfully.'
      );
    } catch {
      this.cartError.set(
        this.isArabic() ? 'تعذر إضافة الكتاب إلى السلة حالياً.' : 'We could not add the book to your cart right now.'
      );
    } finally {
      this.cartLoading.set(false);
    }
  }

  favoriteLabel() {
    if (this.isFavorite()) {
      return this.isArabic() ? 'إزالة من المفضلة' : 'Remove favorite';
    }

    return this.isArabic() ? 'إضافة للمفضلة' : 'Add to favorites';
  }
}
