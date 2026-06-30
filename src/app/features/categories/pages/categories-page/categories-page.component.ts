import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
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
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);

  constructor() {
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
