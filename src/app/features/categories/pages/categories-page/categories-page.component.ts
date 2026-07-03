import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { CategoriesRepository } from '../../../../data-access/repositories/categories.repository';
import { Category } from '../../../../shared/models/category.model';

@Component({
  selector: 'app-categories-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './categories-page.component.html',
  styleUrl: './categories-page.component.css'
})
export class CategoriesPageComponent {
  private readonly categoriesRepository = inject(CategoriesRepository);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'أقسام الكتب | متجر نوفارا بوك' : 'Book Categories | Novara Book Store',
        description: isArabic
          ? 'استكشف أقسام الكتب المختلفة في متجر نوفارا بوك وانتقل سريعاً إلى الروايات، الأعمال، التاريخ، وبقية التصنيفات.'
          : 'Explore the book categories at Novara Book Store and jump quickly into fiction, business, history, and more.',
        canonicalPath: '/categories',
        language
      });
    });

    void this.loadCategories();
  }

  async loadCategories() {
    this.loading.set(true);

    try {
      this.categories.set(await this.categoriesRepository.getCategories());
    } finally {
      this.loading.set(false);
    }
  }
}
