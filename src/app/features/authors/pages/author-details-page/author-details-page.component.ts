import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { distinctUntilChanged, map } from 'rxjs';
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
  readonly nextCursor = signal<QueryDocumentSnapshot<DocumentData> | null>(null);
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
          description: isArabic
            ? 'تصفح نبذة الكاتب والكتب المرتبطة به في متجر نوفارا بوك.'
            : 'Browse the author biography and related books at Novara Book Store.',
          canonicalPath: authorId ? `/authors/${authorId}` : '/books/recent',
          language
        });
        return;
      }

      const description = author.about
        ? this.seoService.truncateDescription(author.about)
        : isArabic
          ? `اكتشف كتب الكاتب ${author.name} في متجر نوفارا بوك.`
          : `Discover books by ${author.name} at Novara Book Store.`;

      this.seoService.setPageSeo({
        title: isArabic ? `${author.name} | الكاتب | متجر نوفارا بوك` : `${author.name} | Author | Novara Book Store`,
        description,
        canonicalPath: `/authors/${author.id}`,
        language,
        ogType: 'profile',
        image: author.image || this.seoService.defaultOgImage,
        structuredData: [
          this.seoService.buildAuthorStructuredData(language, {
            id: author.id,
            name: author.name,
            about: author.about,
            image: author.image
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
    if (!authorId) {
      this.author.set(null);
      this.authorMissing.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.books.set([]);
    this.nextCursor.set(null);
    this.hasMore.set(false);
    this.authorMissing.set(false);

    try {
      const author = await this.authorsRepository.getAuthorById(authorId);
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
      this.nextCursor.set(null);
      this.hasMore.set(false);
    }

    try {
      const page = await this.booksRepository.getBooksByAuthor(
        authorId,
        this.selectedSort(),
        loadMore ? this.nextCursor() : null
      );
      this.books.set(loadMore ? [...this.books(), ...page.items] : page.items);
      this.nextCursor.set(page.nextCursor);
      this.hasMore.set(page.hasMore);
    } finally {
      this.loading.set(false);
      this.loadingMore.set(false);
    }
  }
}
