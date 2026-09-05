import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { hasDisplayPrice } from '../../../../core/utils/display-price';
import { BooksRepository } from '../../../../data-access/repositories/books.repository';
import { BookListItem } from '../../../../shared/models/book-list-item.model';
import { BookCardComponent } from '../../../../shared/components/items/book-card/book-card.component';

@Component({
  selector: 'app-recent-books-page',
  imports: [TranslatePipe, BookCardComponent],
  templateUrl: './recent-books-page.component.html',
  styleUrl: './recent-books-page.component.css'
})
export class RecentBooksPageComponent {
  private readonly booksRepository = inject(BooksRepository);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly hasDisplayPrice = hasDisplayPrice;
  readonly books = signal<BookListItem[]>([]);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly page = signal(1);
  readonly hasMore = signal(false);

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic
          ? 'المضافة مؤخراً | متجر نوفارا بوك'
          : 'Recently Added Books | Novara Book Store',
        description: isArabic
          ? 'تصفح أحدث الكتب المضافة إلى متجر نوفارا بوك واكتشف الإصدارات الجديدة والروايات والعناوين المميزة.'
          : 'Browse the latest books added to Novara Book Store and discover fresh arrivals, standout novels, and new reading picks.',
        canonicalPath: '/books/recent',
        language
      });
    });

    void this.loadBooks();
  }

  async loadBooks(loadMore = false) {
    if (loadMore) {
      this.loadingMore.set(true);
    } else {
      this.loading.set(true);
      this.page.set(1);
    }

    try {
      const nextPage = loadMore ? this.page() + 1 : 1;
      const result = await this.booksRepository.getRecentBooks(nextPage);
      this.books.set(loadMore ? [...this.books(), ...result.items] : result.items);
      this.page.set(result.page);
      this.hasMore.set(result.hasMore);
    } finally {
      this.loading.set(false);
      this.loadingMore.set(false);
    }
  }
}
