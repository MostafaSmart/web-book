import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { distinctUntilChanged, map } from 'rxjs';
import { MAX_LIST_PAGES, canLoadMorePages } from '../../../../core/constants/pagination';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { hasDisplayPrice } from '../../../../core/utils/display-price';
import { AuthorsRepository } from '../../../../data-access/repositories/authors.repository';
import { BooksRepository } from '../../../../data-access/repositories/books.repository';
import { Author } from '../../../../shared/models/author.model';
import { BookListItem } from '../../../../shared/models/book-list-item.model';
import { BookSortOption } from '../../../../shared/models/book-sort-option.type';

@Component({
  selector: 'app-author-details-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './author-details-page.component.html',
  styleUrl: './author-details-page.component.css'
})
export class AuthorDetailsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authorsRepository = inject(AuthorsRepository);
  private readonly booksRepository = inject(BooksRepository);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly hasDisplayPrice = hasDisplayPrice;
  readonly author = signal<Author | null>(null);
  readonly books = signal<BookListItem[]>([]);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly authorMissing = signal(false);
  readonly hasMore = signal(false);
  readonly page = signal(1);
  readonly selectedSort = signal<BookSortOption>('newest');
  readonly availableSorts: BookSortOption[] = ['newest', 'topRated', 'priceLow', 'priceHigh'];
  readonly authorInitial = computed(() => this.author()?.name.trim().charAt(0) || 'A');

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const author = this.author();
      const missing = this.authorMissing();
      const authorId = this.route.snapshot.paramMap.get('id') ?? '';
      const isArabic = language === 'ar';

      if (missing) {
        this.seoService.setPageSeo({
          title: isArabic ? 'الكاتب غير موجود | متجر نوفارا بوك' : 'Author Not Found | Novara Book Store',
          description: isArabic
            ? 'تعذر العثور على الكاتب المطلوب حالياً في متجر نوفارا بوك.'
            : 'The requested author is not available right now at Novara Book Store.',
          canonicalPath: authorId ? `/authors/${authorId}` : '/books/recent',
          language,
          robots: 'noindex,nofollow'
        });
        return;
      }

      if (!author) {
        this.seoService.setPageSeo({
          title: isArabic ? 'تفاصيل الكاتب | متجر نوفارا بوك' : 'Author Details | Novara Book Store',
          description: '',
          canonicalPath: authorId ? `/authors/${authorId}` : '/books/recent',
          language
        });
        return;
      }

      const description = author.bio
        ? this.seoService.truncateDescription(author.bio)
        : isArabic
          ? `اكتشف كتب الكاتب ${author.name} في متجر نوفارا بوك.`
          : `Discover books by ${author.name} at Novara Book Store.`;

      this.seoService.setPageSeo({
        title: isArabic
          ? `${author.name} | الكاتب | متجر نوفارا بوك`
          : `${author.name} | Author | Novara Book Store`,
        description,
        canonicalPath: `/authors/${author.id}`,
        language,
        ogType: 'profile',
        image: author.photoUrl || this.seoService.defaultOgImage,
        structuredData: [
          this.seoService.buildAuthorStructuredData(language, {
            id: author.id,
            name: author.name,
            bio: author.bio,
            photoUrl: author.photoUrl
          })
        ]
      });
    });

    this.route.paramMap
      .pipe(
        map((params) => params.get('id') ?? ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((authorId) => {
        void this.loadAuthorState(authorId);
      });
  }

  async changeSort(sort: BookSortOption) {
    if (sort === this.selectedSort() || !this.author()) {
      return;
    }

    this.selectedSort.set(sort);
    await this.loadBooks(false);
  }

  async loadMore() {
    await this.loadBooks(true);
  }

  private async loadAuthorState(authorId: string) {
    const numericId = Number(authorId);

    if (!Number.isFinite(numericId)) {
      this.author.set(null);
      this.authorMissing.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.books.set([]);
    this.page.set(1);
    this.hasMore.set(false);
    this.authorMissing.set(false);

    try {
      const author = await this.authorsRepository.getAuthorById(numericId);
      this.author.set(author);
      this.authorMissing.set(!author);

      if (author) {
        await this.loadBooks(false);
      }
    } finally {
      this.loading.set(false);
    }
  }

  private async loadBooks(loadMore: boolean) {
    const authorId = this.author()?.id;

    if (!authorId) {
      return;
    }

    if (loadMore) {
      this.loadingMore.set(true);
    } else {
      this.loading.set(true);
      this.books.set([]);
      this.page.set(1);
      this.hasMore.set(false);
    }

    try {
      const nextPage = loadMore ? this.page() + 1 : 1;

      if (loadMore && nextPage > MAX_LIST_PAGES) {
        return;
      }

      const result = await this.booksRepository.getBooksByAuthor(
        authorId,
        nextPage,
        20,
        this.selectedSort()
      );
      this.books.set(loadMore ? [...this.books(), ...result.items] : result.items);
      this.page.set(result.page);
      this.hasMore.set(canLoadMorePages(result.page, result.hasMore));
    } finally {
      this.loading.set(false);
      this.loadingMore.set(false);
    }
  }
}
