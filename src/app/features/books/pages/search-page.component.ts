import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { sortBooksByOption } from '../../../core/utils/book-sort';
import { normalizeSearchTerm } from '../../../core/utils/search-term';
import { BooksRepository } from '../../../data-access/repositories/books.repository';
import { CategoriesRepository } from '../../../data-access/repositories/categories.repository';
import { BookListItem } from '../../../shared/models/book-list-item.model';
import { BookSortOption } from '../../../shared/models/book-sort-option.type';
import { Category } from '../../../shared/models/category.model';
import { SearchSuggestion } from '../../../shared/models/search-suggestion.model';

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
  private readonly categoriesRepository = inject(CategoriesRepository);
  private readonly booksRepository = inject(BooksRepository);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly loadingCategories = signal(true);
  readonly searching = signal(false);
  readonly suggestionsLoading = signal(false);
  readonly filtersOpen = signal(false);
  readonly categories = signal<Category[]>([]);
  readonly suggestions = signal<SearchSuggestion[]>([]);
  readonly rawResults = signal<BookListItem[]>([]);
  readonly executedTerm = signal('');
  readonly availableSorts: BookSortOption[] = ['newest', 'topRated', 'priceLow', 'priceHigh'];
  readonly results = computed(() => sortBooksByOption(this.rawResults(), this.form.controls.sort.getRawValue()));
  readonly hasSearched = computed(() => this.executedTerm().length >= 2);
  readonly selectedCategoryName = computed(() => {
    const categoryId = this.form.controls.categoryId.getRawValue();
    return this.categories().find((category) => category.id === categoryId)?.name ?? '';
  });
  readonly form = this.formBuilder.nonNullable.group({
    term: '',
    categoryId: '',
    sort: 'newest' as BookSortOption
  });

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const term = this.executedTerm();
      const categoryName = this.selectedCategoryName();
      const isArabic = language === 'ar';
      const suffix = term ? `${term}${categoryName ? ` - ${categoryName}` : ''}` : '';

      this.seoService.setPageSeo({
        title: isArabic
          ? `البحث عن الكتب${suffix ? `: ${suffix}` : ''} | متجر نوفارا بوك`
          : `Book Search${suffix ? `: ${suffix}` : ''} | Novara Book Store`,
        description: isArabic
          ? 'ابحث عن الكتب في متجر نوفارا بوك باستخدام العنوان والقسم، ثم استعرض النتائج المناسبة لك.'
          : 'Search books at Novara Book Store by title and category, then browse the matching results.',
        canonicalPath: '/search',
        language,
        robots: 'noindex,follow'
      });
    });

    void this.loadCategories();
    const initialTerm = normalizeSearchTerm(this.route.snapshot.queryParamMap.get('q') ?? '');

    if (initialTerm.length >= 2) {
      this.form.controls.term.setValue(initialTerm, { emitEvent: false });
      void this.submitSearch(initialTerm);
    }

    this.form.controls.term.valueChanges
      .pipe(
        map((value) => normalizeSearchTerm(value ?? '')),
        debounceTime(400),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((term) => {
        void this.loadSuggestions(term);
      });
  }

  async submitSearch(forcedTerm?: string) {
    const term = normalizeSearchTerm(forcedTerm ?? this.form.controls.term.getRawValue());

    if (term.length < 2) {
      this.executedTerm.set('');
      this.rawResults.set([]);
      this.suggestions.set([]);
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

    try {
      await this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { q: term },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
      const results = await this.booksRepository.searchBooks(term, this.form.controls.categoryId.getRawValue());
      this.rawResults.set(results);
      this.executedTerm.set(term);
      this.filtersOpen.set(false);
    } finally {
      this.searching.set(false);
    }
  }

  async applyFilters() {
    this.filtersOpen.set(false);

    if (normalizeSearchTerm(this.form.controls.term.getRawValue()).length >= 2 && this.hasSearched()) {
      await this.submitSearch();
    }
  }

  async chooseSuggestion(suggestion: SearchSuggestion) {
    this.form.controls.term.setValue(suggestion.title);
    this.suggestions.set([]);
    await this.submitSearch();
  }

  onSearchFocus() {
    const term = normalizeSearchTerm(this.form.controls.term.getRawValue());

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

  private async loadCategories() {
    this.loadingCategories.set(true);

    try {
      this.categories.set(await this.categoriesRepository.getCategories());
    } finally {
      this.loadingCategories.set(false);
    }
  }

  private async loadSuggestions(term: string) {
    if (term.length < 2) {
      this.suggestions.set([]);
      return;
    }

    this.suggestionsLoading.set(true);

    try {
      const suggestions = await this.booksRepository.searchBookSuggestions(
        term,
        this.form.controls.categoryId.getRawValue()
      );
      this.suggestions.set(suggestions);
    } finally {
      this.suggestionsLoading.set(false);
    }
  }
}
