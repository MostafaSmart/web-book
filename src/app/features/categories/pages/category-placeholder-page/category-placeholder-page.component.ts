import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { distinctUntilChanged, map } from 'rxjs';
import { MAX_LIST_PAGES, canLoadMorePages } from '../../../../core/constants/pagination';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { hasDisplayPrice } from '../../../../core/utils/display-price';
import { BooksRepository } from '../../../../data-access/repositories/books.repository';
import { CategoriesRepository } from '../../../../data-access/repositories/categories.repository';
import { BookListItem } from '../../../../shared/models/book-list-item.model';
import { BookSortOption } from '../../../../shared/models/book-sort-option.type';
import { Category } from '../../../../shared/models/category.model';

@Component({
  selector: 'app-category-placeholder-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './category-placeholder-page.component.html',
  styleUrl: './category-placeholder-page.component.css'
})
export class CategoryPlaceholderPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly categoriesRepository = inject(CategoriesRepository);
  private readonly booksRepository = inject(BooksRepository);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly hasDisplayPrice = hasDisplayPrice;
  readonly category = signal<Category | null>(null);
  readonly books = signal<BookListItem[]>([]);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly categoryMissing = signal(false);
  readonly hasMore = signal(false);
  readonly page = signal(1);
  readonly selectedSort = signal<BookSortOption>('newest');
  readonly availableSorts: BookSortOption[] = ['newest', 'topRated', 'priceLow', 'priceHigh'];
  readonly headingCopy = computed(() => this.category()?.description ?? '');

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const category = this.category();
      const missing = this.categoryMissing();
      const categoryId = this.route.snapshot.paramMap.get('id') ?? '';
      const isArabic = language === 'ar';

      if (missing) {
        this.seoService.setPageSeo({
          title: isArabic ? 'قسم غير موجود | متجر نوفارا بوك' : 'Category Not Found | Novara Book Store',
          description: isArabic
            ? 'القسم المطلوب غير متوفر حالياً في متجر نوفارا بوك.'
            : 'The requested category is not available right now at Novara Book Store.',
          canonicalPath: categoryId ? `/categories/${categoryId}` : '/categories',
          language,
          robots: 'noindex,nofollow'
        });
        return;
      }

      if (!category) {
        this.seoService.setPageSeo({
          title: isArabic ? 'تفاصيل القسم | متجر نوفارا بوك' : 'Category Details | Novara Book Store',
          description: isArabic
            ? 'تصفح كتب القسم المختار في متجر نوفارا بوك.'
            : 'Browse books that belong to the selected category at Novara Book Store.',
          canonicalPath: categoryId ? `/categories/${categoryId}` : '/categories',
          language
        });
        return;
      }

      this.seoService.setPageSeo({
        title: isArabic
          ? `${category.name} | أقسام الكتب | متجر نوفارا بوك`
          : `${category.name} | Book Category | Novara Book Store`,
        description: this.seoService.truncateDescription(
          isArabic
            ? `${category.description}. تصفح الكتب التابعة لهذا القسم في متجر نوفارا بوك.`
            : `${category.description}. Browse books in this category at Novara Book Store.`
        ),
        canonicalPath: `/categories/${category.id}`,
        language
      });
    });

    this.route.paramMap
      .pipe(
        map((params) => params.get('id') ?? ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((categoryId) => {
        void this.loadCategoryState(categoryId);
      });
  }

  async changeSort(sort: BookSortOption) {
    if (sort === this.selectedSort() || !this.category()) {
      return;
    }

    this.selectedSort.set(sort);
    await this.loadBooks(false);
  }

  async loadMore() {
    await this.loadBooks(true);
  }

  private async loadCategoryState(categoryId: string) {
    const numericId = Number(categoryId);

    if (!Number.isFinite(numericId)) {
      this.category.set(null);
      this.categoryMissing.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.books.set([]);
    this.page.set(1);
    this.hasMore.set(false);
    this.categoryMissing.set(false);

    try {
      const category = await this.categoriesRepository.getCategoryById(numericId);
      this.category.set(category);
      this.categoryMissing.set(!category);

      if (category) {
        await this.loadBooks(false);
      }
    } finally {
      this.loading.set(false);
    }
  }

  private async loadBooks(loadMore: boolean) {
    const categoryId = this.category()?.id;

    if (!categoryId) {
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

      const result = await this.booksRepository.getBooksByCategory(
        categoryId,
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
