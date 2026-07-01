import { SlicePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { BooksRepository } from '../../../../data-access/repositories/books.repository';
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
  readonly languageService = inject(LanguageService);
  readonly authFacade = inject(AuthFacade);
  readonly book = signal<BookDetails | null>(null);
  readonly loading = signal(true);
  readonly favoriteLoading = signal(false);
  readonly showFullDescription = signal(false);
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

  favoriteLabel() {
    if (this.isFavorite()) {
      return this.isArabic() ? 'إزالة من المفضلة' : 'Remove favorite';
    }

    return this.isArabic() ? 'إضافة للمفضلة' : 'Add to favorites';
  }
}
