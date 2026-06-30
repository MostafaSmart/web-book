import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CategoriesRepository } from '../../../../data-access/repositories/categories.repository';
import { Category } from '../../../../shared/models/category.model';

@Component({
  selector: 'app-category-placeholder-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './category-placeholder-page.component.html',
  styleUrl: './category-placeholder-page.component.css'
})
export class CategoryPlaceholderPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly categoriesRepository = inject(CategoriesRepository);
  readonly category = signal<Category | null>(null);
  readonly loading = signal(true);

  constructor() {
    void this.loadCategory();
  }

  async loadCategory() {
    this.loading.set(true);
    const categoryId = this.route.snapshot.paramMap.get('id');

    if (!categoryId) {
      this.loading.set(false);
      return;
    }

    try {
      this.category.set(await this.categoriesRepository.getCategoryById(categoryId));
    } finally {
      this.loading.set(false);
    }
  }
}
