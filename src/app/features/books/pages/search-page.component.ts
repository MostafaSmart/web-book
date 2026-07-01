import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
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
  private readonly categoriesRepository = inject(CategoriesRepository);
  private readonly booksRepository = inject(BooksRepository);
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
    void this.loadCategories();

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

  async submitSearch() {
    const term = normalizeSearchTerm(this.form.controls.term.getRawValue());

    if (term.length < 2) {
      this.executedTerm.set('');
      this.rawResults.set([]);
      this.suggestions.set([]);
      return;
    }

    this.searching.set(true);
    this.suggestions.set([]);

    try {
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
