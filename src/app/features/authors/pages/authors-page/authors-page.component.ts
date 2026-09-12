import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { MAX_LIST_PAGES, canLoadMorePages } from '../../../../core/constants/pagination';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { AuthorsRepository } from '../../../../data-access/repositories/authors.repository';
import { Author } from '../../../../shared/models/author.model';
import { AuthorSearchSuggestion } from '../../../../shared/models/author-search-suggestion.model';

@Component({
  selector: 'app-authors-page',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './authors-page.component.html',
  styleUrl: './authors-page.component.css'
})
export class AuthorsPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authorsRepository = inject(AuthorsRepository);
  private readonly seoService = inject(SeoService);
  private readonly pageSize = 20;
  readonly languageService = inject(LanguageService);
  readonly loading = signal(true);
  readonly searching = signal(false);
  readonly loadingMore = signal(false);
  readonly suggestionsLoading = signal(false);
  readonly searchFocused = signal(false);
  readonly authors = signal<Author[]>([]);
  readonly suggestions = signal<AuthorSearchSuggestion[]>([]);
  readonly executedTerm = signal('');
  readonly page = signal(1);
  readonly hasMore = signal(false);
  readonly showSuggestions = computed(
    () => this.searchFocused() && (this.suggestionsLoading() || this.suggestions().length > 0)
  );
  readonly form = this.formBuilder.nonNullable.group({
    term: ''
  });
  readonly hasSearched = computed(() => this.executedTerm().length >= 2);
  readonly showEmptyState = computed(
    () => !this.loading() && !this.searching() && !this.authors().length
  );

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'الكتّاب | متجر نوفارا بوك' : 'Authors | Novara Book Store',
        description: isArabic
          ? 'تصفح أكثر الكتّاب إنتاجاً وابحث عن كاتب بالاسم في متجر نوفارا بوك.'
          : 'Browse the most productive authors and search by name at Novara Book Store.',
        canonicalPath: '/authors',
        language
      });
    });

    const initialTerm = this.sanitizeSearchTerm(this.route.snapshot.queryParamMap.get('q') ?? '');

    if (initialTerm.length >= 2) {
      this.form.controls.term.setValue(initialTerm, { emitEvent: false });
      void this.submitSearch(initialTerm);
    } else {
      void this.loadAuthors();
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

        if (term.length < 2 && this.hasSearched()) {
          void this.clearSearch();
        }
      });
  }

  async submitSearch(forcedTerm?: string) {
    const term = this.sanitizeSearchTerm(forcedTerm ?? this.form.controls.term.getRawValue());

    if (term.length < 2) {
      await this.clearSearch();
      return;
    }

    this.searching.set(true);
    this.hideSuggestions();
    this.page.set(1);
    this.hasMore.set(false);

    try {
      await this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { q: term },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
      const result = await this.authorsRepository.getAuthors(term, 1, this.pageSize);
      this.authors.set(result.items);
      this.page.set(result.page);
      this.hasMore.set(canLoadMorePages(result.page, result.hasMore));
      this.executedTerm.set(term);
    } finally {
      this.searching.set(false);
    }
  }

  async loadMoreAuthors() {
    const nextPage = this.page() + 1;

    if (nextPage > MAX_LIST_PAGES || this.loadingMore()) {
      return;
    }

    this.loadingMore.set(true);

    try {
      const query = this.hasSearched() ? this.executedTerm() : '';
      const result = await this.authorsRepository.getAuthors(query, nextPage, this.pageSize);
      this.authors.set([...this.authors(), ...result.items]);
      this.page.set(result.page);
      this.hasMore.set(canLoadMorePages(result.page, result.hasMore));
    } finally {
      this.loadingMore.set(false);
    }
  }

  async chooseSuggestion(suggestion: AuthorSearchSuggestion) {
    this.form.controls.term.setValue(suggestion.name);
    this.hideSuggestions();
    this.searchFocused.set(false);
    await this.submitSearch(suggestion.name);
  }

  onSearchFocus() {
    this.searchFocused.set(true);
    const term = this.sanitizeSearchTerm(this.form.controls.term.getRawValue());

    if (term.length >= 2 && !this.suggestions().length) {
      void this.loadSuggestions(term);
    }
  }

  onSearchBlur() {
    window.setTimeout(() => {
      this.searchFocused.set(false);
      this.hideSuggestions();
    }, 150);
  }

  authorInitial(name: string) {
    return name.trim().charAt(0) || 'A';
  }

  trackAuthor(_: number, author: Author) {
    return author.id;
  }

  trackSuggestion(_: number, suggestion: AuthorSearchSuggestion) {
    return suggestion.id;
  }

  private hideSuggestions() {
    this.suggestions.set([]);
    this.suggestionsLoading.set(false);
  }

  private async clearSearch() {
    this.executedTerm.set('');
    this.hideSuggestions();

    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: null },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });

    await this.loadAuthors();
  }

  private async loadAuthors() {
    this.loading.set(true);
    this.page.set(1);
    this.hasMore.set(false);

    try {
      const result = await this.authorsRepository.getAuthors('', 1, this.pageSize);
      this.authors.set(result.items);
      this.page.set(result.page);
      this.hasMore.set(canLoadMorePages(result.page, result.hasMore));
    } finally {
      this.loading.set(false);
    }
  }

  private async loadSuggestions(term: string) {
    const query = this.sanitizeSearchTerm(term);

    if (query.length < 2) {
      this.suggestions.set([]);
      return;
    }

    if (!this.searchFocused()) {
      return;
    }

    this.suggestionsLoading.set(true);

    try {
      const suggestions = await this.authorsRepository.searchAuthorSuggestions(query);

      if (this.searchFocused()) {
        this.suggestions.set(suggestions);
      }
    } finally {
      if (this.searchFocused()) {
        this.suggestionsLoading.set(false);
      }
    }
  }

  private sanitizeSearchTerm(term: string) {
    return term.trim().replace(/\s+/g, ' ');
  }
}
