import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { hasDisplayPrice } from '../../../core/utils/display-price';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { FavoritesRepository } from '../../../data-access/repositories/favorites.repository';
import { BookListItem } from '../../../shared/models/book-list-item.model';
import { AuthFacade } from '../../auth/auth.facade';
import { BookCardComponent } from '../../../shared/components/items/book-card/book-card.component';
import { canLoadMorePages, MAX_LIST_PAGES } from '../../../core/constants/pagination';

@Component({
  selector: 'app-favorites-page',
  imports: [RouterLink, TranslatePipe, BookCardComponent],
  templateUrl: './favorites-page.component.html',
  styleUrl: './favorites-page.component.css'
})
export class FavoritesPageComponent {
  private readonly favoritesRepository = inject(FavoritesRepository);
  private readonly seoService = inject(SeoService);
  private readonly translateService = inject(TranslateService);
  readonly authFacade = inject(AuthFacade);
  readonly languageService = inject(LanguageService);
  readonly hasDisplayPrice = hasDisplayPrice;
  readonly books = signal<BookListItem[]>([]);
  readonly loading = signal(true);
  readonly updatingBookId = signal<number | null>(null);
  readonly loadingMore = signal(false);
  readonly page = signal(1);
  readonly hasMore = signal(false);

  constructor() {
    effect(() => {
      this.languageService.language();

      this.seoService.setPageSeo({
        title: `${this.translateService.instant('FAVORITES.TITLE')} | Novara Book Store`,
        description: this.translateService.instant('FAVORITES.COPY'),
        canonicalPath: '/favorites',
        language: this.languageService.language(),
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });

    void this.loadFavorites();
  }

  async removeFavorite(bookId: number, event?: Event) {
    event?.preventDefault();
    this.updatingBookId.set(bookId);

    try {
      await this.favoritesRepository.addFavorite(bookId);
      this.books.update((items) => items.filter((item) => item.id !== bookId));
    } finally {
      this.updatingBookId.set(null);
    }
  }

  async loadFavorites(loadMore = false) {
    const nextPage = loadMore ? this.page() + 1 : 1;

    if (loadMore && nextPage > MAX_LIST_PAGES) {
      return;
    }

    if (loadMore) {
      this.loadingMore.set(true);
    } else {
      this.loading.set(true);
      this.page.set(1);
    }

    try {
      const result = await this.favoritesRepository.listFavorites(nextPage);
      this.books.set(loadMore ? [...this.books(), ...result.items] : result.items);
      this.page.set(result.page);
      this.hasMore.set(canLoadMorePages(result.page, result.hasMore));
    } finally {
      this.loading.set(false);
      this.loadingMore.set(false);
    }
  }
}
