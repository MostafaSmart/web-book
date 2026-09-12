import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { Author } from '../../../shared/models/author.model';
import { MAX_LIST_PAGES, canLoadMorePages } from '../../../core/constants/pagination';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { sortBooksByOption } from '../../../core/utils/book-sort';
import { hasDisplayPrice } from '../../../core/utils/display-price';
import { AuthorsRepository } from '../../../data-access/repositories/authors.repository';
import { BooksRepository } from '../../../data-access/repositories/books.repository';
import { CategoriesRepository } from '../../../data-access/repositories/categories.repository';
import { BookListItem } from '../../../shared/models/book-list-item.model';
import { BookSortOption } from '../../../shared/models/book-sort-option.type';
import { Category } from '../../../shared/models/category.model';
import { SearchSuggestion } from '../../../shared/models/search-suggestion.model';

type SearchFilterMode = 'category' | 'author';

@Component({
  selector: 'app-search-page',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './search-page.component.html',
  styleUrl: './search-page.component.css'
})
export class SearchPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authorsRepository = inject(AuthorsRepository);
  private readonly categoriesRepository = inject(CategoriesRepository);
  private readonly booksRepository = inject(BooksRepository);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly hasDisplayPrice = hasDisplayPrice;
  readonly loadingCategories = signal(true);
  readonly loadingAuthors = signal(true);
  readonly searching = signal(false);
  readonly loadingMore = signal(false);
  readonly suggestionsLoading = signal(false);
  readonly filtersOpen = signal(false);
  readonly categories = signal<Category[]>([]);
  readonly authors = signal<Author[]>([]);
  readonly suggestions = signal<SearchSuggestion[]>([]);
  readonly rawResults = signal<BookListItem[]>([]);
  readonly executedTerm = signal('');
  readonly page = signal(1);
  readonly hasMore = signal(false);
  readonly filterMode = signal<SearchFilterMode>('category');
  readonly selectedCategoryId = signal('');
  readonly selectedAuthorId = signal<number | ''>('');
  readonly authorQuery = signal('');
  readonly availableSorts: BookSortOption[] = ['newest', 'topRated', 'priceLow', 'priceHigh'];
  readonly results = computed(() =>
    sortBooksByOption(this.rawResults(), this.form.controls.sort.getRawValue())
  );
  readonly hasSearched = computed(() => this.executedTerm().length >= 2);
  readonly isAuthorMode = computed(() => this.filterMode() === 'author');
  readonly selectedCategoryName = computed(() => {
    const categoryId = Number(this.selectedCategoryId());
    return this.categories().find((category) => category.id === categoryId)?.name ?? '';
  });
  readonly selectedAuthorName = computed(() => {
    const authorId = this.selectedAuthorId();
    return this.authors().find((author) => author.id === authorId)?.name ?? '';
  });
  readonly filteredAuthorSuggestions = computed(() => {
    const term = this.normalizeAuthorTerm(this.authorQuery());
    const selectedAuthor = this.authors().find((author) => author.id === this.selectedAuthorId());

    if (this.filterMode() !== 'author' || !term) {
      return [];
    }

    if (selectedAuthor && this.normalizeAuthorTerm(selectedAuthor.name) === term) {
      return [];
    }

    return this.authors()
      .filter((author) => this.normalizeAuthorTerm(author.name).includes(term))
      .slice(0, 8);
  });
  readonly form = this.formBuilder.nonNullable.group({
    term: '',
    filterMode: 'category' as SearchFilterMode,
    categoryId: '',
    authorId: '' as string | number,
    authorQuery: '',
    sort: 'newest' as BookSortOption
  });

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const term = this.executedTerm();
      const categoryName = this.selectedCategoryName();
      const authorName = this.selectedAuthorName();
      const isArabic = language === 'ar';
      const activeFilterLabel = this.isAuthorMode() ? authorName : categoryName;
      const suffix = term ? `${term}${activeFilterLabel ? ` - ${activeFilterLabel}` : ''}` : '';

      this.seoService.setPageSeo({
        title: isArabic
          ? `البحث عن الكتب${suffix ? `: ${suffix}` : ''} | متجر نوفارا بوك`
          : `Book Search${suffix ? `: ${suffix}` : ''} | Novara Book Store`,
        description: isArabic
          ? 'ابحث عن الكتب في متجر نوفارا بوك باستخدام العنوان ثم ضيق النتائج بالقسم أو الكاتب ورتبها بالطريقة المناسبة لك.'
          : 'Search books at Novara Book Store by title, then narrow results by category or author and sort them the way you like.',
        canonicalPath: '/search',
        language,
        robots: 'noindex,follow'
      });
    });

    void Promise.all([this.loadCategories(), this.loadAuthors()]);
    const initialTerm = this.sanitizeSearchTerm(this.route.snapshot.queryParamMap.get('q') ?? '');

    if (initialTerm.length >= 2) {
      this.form.controls.term.setValue(initialTerm, { emitEvent: false });
      void this.submitSearch(initialTerm);
    }

    this.form.controls.term.valueChanges
      .pipe(
        map((value) => this.sanitizeSearchTerm(value ?? '')),
        debounceTime(400),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((term) => {
        void this.loadSuggestions(term);
      });

    this.form.controls.filterMode.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.filterMode.set(value ?? 'category');
      });

    this.form.controls.categoryId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.selectedCategoryId.set(value ?? '');
      });

    this.form.controls.authorId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const numeric = Number(value);
        this.selectedAuthorId.set(Number.isFinite(numeric) && numeric > 0 ? numeric : '');
      });

    this.form.controls.authorQuery.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.authorQuery.set(value ?? '');
      });
  }

  async submitSearch(forcedTerm?: string) {
    const term = this.sanitizeSearchTerm(forcedTerm ?? this.form.controls.term.getRawValue());

    if (term.length < 2) {
      this.executedTerm.set('');
      this.rawResults.set([]);
      this.suggestions.set([]);
      this.page.set(1);
      this.hasMore.set(false);
      await this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { q: null },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
      return;
    }

    this.searching.set(true);
    this.suggestions.set([]);
    this.page.set(1);
    this.hasMore.set(false);

    try {
      await this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { q: term },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
      const result = await this.booksRepository.searchBooks({
        q: term,
        categoryId: this.activeCategoryId(),
        authorId: this.activeAuthorId(),
        sort: this.form.controls.sort.getRawValue(),
        limit: 20,
        page: 1
      });
      this.rawResults.set(result.items);
      this.page.set(result.page);
      this.hasMore.set(canLoadMorePages(result.page, result.hasMore));
      this.executedTerm.set(term);
      this.filtersOpen.set(false);
    } finally {
      this.searching.set(false);
    }
  }

  async loadMoreResults() {
    const term = this.executedTerm();
    const nextPage = this.page() + 1;

    if (!this.hasSearched() || nextPage > MAX_LIST_PAGES || this.loadingMore()) {
      return;
    }

    this.loadingMore.set(true);

    try {
      const result = await this.booksRepository.searchBooks({
        q: term,
        categoryId: this.activeCategoryId(),
        authorId: this.activeAuthorId(),
        sort: this.form.controls.sort.getRawValue(),
        limit: 20,
        page: nextPage
      });
      this.rawResults.set([...this.rawResults(), ...result.items]);
      this.page.set(result.page);
      this.hasMore.set(canLoadMorePages(result.page, result.hasMore));
    } finally {
      this.loadingMore.set(false);
    }
  }

  async applyFilters() {
    this.filtersOpen.set(false);

    if (this.sanitizeSearchTerm(this.form.controls.term.getRawValue()).length >= 2 && this.hasSearched()) {
      await this.submitSearch();
    }
  }

  async chooseSuggestion(suggestion: SearchSuggestion) {
    this.form.controls.term.setValue(suggestion.title);
    this.suggestions.set([]);
    await this.submitSearch();
  }

  chooseAuthor(author: Author) {
    this.form.controls.authorId.setValue(author.id);
    this.form.controls.authorQuery.setValue(author.name);
    this.selectedAuthorId.set(author.id);
    this.authorQuery.set(author.name);
  }

  setFilterMode(mode: SearchFilterMode) {
    if (mode === this.filterMode()) {
      return;
    }

    this.filterMode.set(mode);
    this.form.controls.filterMode.setValue(mode);

    if (mode === 'author') {
      this.selectedCategoryId.set('');
      this.form.controls.categoryId.setValue('');
    } else {
      this.selectedAuthorId.set('');
      this.authorQuery.set('');
      this.form.controls.authorId.setValue('');
      this.form.controls.authorQuery.setValue('');
    }
  }

  onAuthorQueryInput(value: string) {
    this.authorQuery.set(value);
    this.form.controls.authorQuery.setValue(value);
    const currentAuthor = this.authors().find((author) => author.id === this.selectedAuthorId());

    if (currentAuthor && this.normalizeAuthorTerm(currentAuthor.name) !== this.normalizeAuthorTerm(value)) {
      this.selectedAuthorId.set('');
      this.form.controls.authorId.setValue('');
    }
  }

  onSearchFocus() {
    const term = this.sanitizeSearchTerm(this.form.controls.term.getRawValue());

    if (term.length >= 2 && !this.suggestions().length) {
      void this.loadSuggestions(term);
    }
  }

  toggleFilters() {
    this.filtersOpen.update((value) => !value);
  }

  trackCategory(_: number, category: Category) {
    return category.id;
  }

  trackAuthor(_: number, author: Author) {
    return author.id;
  }

  private activeCategoryId(): number | '' {
    if (this.filterMode() !== 'category') {
      return '';
    }

    const numeric = Number(this.selectedCategoryId());
    return Number.isFinite(numeric) && numeric > 0 ? numeric : '';
  }

  private activeAuthorId(): number | '' {
    return this.filterMode() === 'author' ? this.selectedAuthorId() : '';
  }

  private async loadCategories() {
    this.loadingCategories.set(true);

    try {
      this.categories.set(await this.categoriesRepository.getCategories());
    } finally {
      this.loadingCategories.set(false);
    }
  }

  private async loadAuthors() {
    this.loadingAuthors.set(true);

    try {
      const result = await this.authorsRepository.getAuthors('', 1, 100);
      this.authors.set(result.items);
    } finally {
      this.loadingAuthors.set(false);
    }
  }

  private async loadSuggestions(term: string) {
    const query = this.sanitizeSearchTerm(term);

    if (query.length < 2) {
      this.suggestions.set([]);
      return;
    }

    this.suggestionsLoading.set(true);

    try {
      const suggestions = await this.booksRepository.searchBookSuggestions(
        query,
        this.activeCategoryId(),
        this.activeAuthorId()
      );
      this.suggestions.set(suggestions);
    } finally {
      this.suggestionsLoading.set(false);
    }
  }

  private sanitizeSearchTerm(term: string) {
    return term.trim().replace(/\s+/g, ' ');
  }

  private normalizeAuthorTerm(term: string) {
    return term
      .trim()
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ');
  }
}
