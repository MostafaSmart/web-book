import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { distinctUntilChanged, map } from 'rxjs';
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
  readonly category = signal<Category | null>(null);
  readonly books = signal<BookListItem[]>([]);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly categoryMissing = signal(false);
  readonly hasMore = signal(false);
  readonly nextCursor = signal<QueryDocumentSnapshot<DocumentData> | null>(null);
  readonly selectedSort = signal<BookSortOption>('newest');
  readonly availableSorts: BookSortOption[] = ['newest', 'topRated', 'priceLow', 'priceHigh'];
  readonly headingCopy = computed(() => this.category()?.description ?? '');

  constructor() {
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
    if (!categoryId) {
      this.category.set(null);
      this.categoryMissing.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.books.set([]);
    this.nextCursor.set(null);
    this.hasMore.set(false);
    this.categoryMissing.set(false);

    try {
      const category = await this.categoriesRepository.getCategoryById(categoryId);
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
      this.nextCursor.set(null);
      this.hasMore.set(false);
    }

    try {
      const page = await this.booksRepository.getBooksByCategory(
        categoryId,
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
