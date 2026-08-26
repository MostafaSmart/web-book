import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { hasDisplayPrice } from '../../../../core/utils/display-price';
import { BooksRepository } from '../../../../data-access/repositories/books.repository';
import { BookListItem } from '../../../../shared/models/book-list-item.model';
import { BookCardComponent } from '../../../../shared/components/items/book-card/book-card.component';

@Component({
  selector: 'app-recent-books-page',
  imports: [TranslatePipe, BookCardComponent, RouterLink],
  templateUrl: './recent-books-page.component.html',
  styleUrl: './recent-books-page.component.css',
})
export class RecentBooksPageComponent {
  private readonly booksRepository = inject(BooksRepository);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly hasDisplayPrice = hasDisplayPrice;
  readonly books = signal<BookListItem[]>([]);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly nextCursor = signal<QueryDocumentSnapshot<DocumentData> | null>(null);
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
        language,
      });
    });

    void this.loadBooks();
  }

  async loadBooks(loadMore = false) {
    if (loadMore) {
      this.loadingMore.set(true);
    } else {
      this.loading.set(true);
    }

    try {
      const page = await this.booksRepository.getRecentBooks(loadMore ? this.nextCursor() : null);
      this.books.set(loadMore ? [...this.books(), ...page.items] : page.items);
      this.nextCursor.set(page.nextCursor);
      this.hasMore.set(page.hasMore);
    } finally {
      this.loading.set(false);
      this.loadingMore.set(false);
    }
  }
}
