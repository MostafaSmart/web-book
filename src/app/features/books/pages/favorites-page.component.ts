import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../core/services/language.service';
import { BooksRepository } from '../../../data-access/repositories/books.repository';
import { BookListItem } from '../../../shared/models/book-list-item.model';
import { AuthFacade } from '../../auth/auth.facade';

@Component({
  selector: 'app-favorites-page',
  imports: [RouterLink],
  templateUrl: './favorites-page.component.html',
  styleUrl: './favorites-page.component.css'
})
export class FavoritesPageComponent {
  private readonly booksRepository = inject(BooksRepository);
  readonly authFacade = inject(AuthFacade);
  readonly languageService = inject(LanguageService);
  readonly books = signal<BookListItem[]>([]);
  readonly loading = signal(true);
  readonly updatingBookId = signal<string | null>(null);
  readonly isArabic = computed(() => this.languageService.language() === 'ar');
  readonly pageTitle = computed(() => (this.isArabic() ? 'مفضلتي' : 'My favorites'));
  readonly pageCopy = computed(() =>
    this.isArabic()
      ? 'احتفظ بالكتب التي نالت إعجابك في مكان واحد للعودة إليها بسرعة.'
      : 'Keep the books you love in one polished place and return to them quickly.'
  );

  constructor() {
    void this.loadFavorites();
  }

  text(arabic: string, english: string) {
    return this.isArabic() ? arabic : english;
  }

  async removeFavorite(bookId: string, event?: Event) {
    event?.preventDefault();
    this.updatingBookId.set(bookId);

    try {
      await this.authFacade.toggleFavorite(bookId);
      this.books.update((items) => items.filter((item) => item.id !== bookId));
    } finally {
      this.updatingBookId.set(null);
    }
  }

  private async loadFavorites() {
    this.loading.set(true);

    try {
      const ids = this.authFacade.favoriteIds();
      this.books.set(await this.booksRepository.getBooksByIds(ids));
    } finally {
      this.loading.set(false);
    }
  }
}
