import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { normalizeSearchTerm } from '../../../../core/utils/search-term';
import { AuthorsRepository } from '../../../../data-access/repositories/authors.repository';
import { Author } from '../../../../shared/models/author.model';

@Component({
  selector: 'app-authors-page',
  imports: [RouterLink, TranslatePipe, FormsModule],
  templateUrl: './authors-page.component.html',
  styleUrl: './authors-page.component.css'
})
export class AuthorsPageComponent {
  private readonly authorsRepository = inject(AuthorsRepository);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly loading = signal(true);
  readonly query = signal('');
  readonly authors = signal<Author[]>([]);
  readonly filteredAuthors = computed(() => {
    const term = normalizeSearchTerm(this.query());

    if (!term) {
      return this.authors();
    }

    return this.authors().filter((author) => normalizeSearchTerm(author.name).includes(term));
  });

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'الكتّاب | متجر نوفارا بوك' : 'Authors | Novara Book Store',
        description: isArabic
          ? 'تصفح قائمة الكتّاب واكتشف نبذة كل كاتب والكتب المرتبطة به في متجر نوفارا بوك.'
          : 'Browse authors and discover each author profile and related books at Novara Book Store.',
        canonicalPath: '/authors',
        language
      });
    });

    void this.loadAuthors();
  }

  authorInitial(author: Author) {
    return author.name.trim().charAt(0) || 'A';
  }

  trackAuthor(_: number, author: Author) {
    return author.id;
  }

  private async loadAuthors() {
    this.loading.set(true);

    try {
      this.authors.set(await this.authorsRepository.getAuthors());
    } finally {
      this.loading.set(false);
    }
  }
}
