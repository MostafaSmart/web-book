import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { CategoriesRepository } from '../../../../data-access/repositories/categories.repository';
import { HomeRepository } from '../../../../data-access/repositories/home.repository';
import { Category } from '../../../../shared/models/category.model';
import { HomeContent } from '../../../../shared/models/home-content.model';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css'
})
export class HomePageComponent {
  private readonly homeRepository = inject(HomeRepository);
  private readonly categoriesRepository = inject(CategoriesRepository);
  private readonly destroyRef = inject(DestroyRef);
  private readonly heroTransitionDuration = 520;
  readonly languageService = inject(LanguageService);
  readonly loading = signal(true);
  readonly content = signal<HomeContent | null>(null);
  readonly homeCategories = signal<Category[]>([]);
  readonly activeBannerIndex = signal(0);
  readonly previousBannerIndex = signal<number | null>(null);
  readonly loadedBannerIndexes = signal<number[]>([0]);
  readonly isTransitioning = signal(false);
  readonly activeBanner = computed(() => {
    const banners = this.content()?.banners ?? [];
    return banners[this.activeBannerIndex()] ?? null;
  });
  readonly activeBannerText = computed(() => {
    const banner = this.activeBanner();
    if (!banner) {
      return '';
    }

    return this.languageService.language() === 'ar' ? banner.textAr : banner.textEn;
  });
  readonly localizedFeatures = computed(() => {
    const features = this.content()?.features;

    if (!features) {
      return [];
    }

    return this.languageService.language() === 'ar' ? features.ar : features.en;
  });
  constructor() {
    void this.loadContent();
    const intervalId = window.setInterval(() => {
      const banners = this.content()?.banners ?? [];
      if (banners.length > 1) {
        void this.setActiveBanner((this.activeBannerIndex() + 1) % banners.length);
      }
    }, 5000);
    this.destroyRef.onDestroy(() => window.clearInterval(intervalId));
  }

  isBannerLoaded(index: number) {
    return this.loadedBannerIndexes().includes(index);
  }

  async setActiveBanner(index: number) {
    const banners = this.content()?.banners ?? [];

    if (!banners.length || index === this.activeBannerIndex() || this.isTransitioning()) {
      return;
    }

    if (!this.isBannerLoaded(index)) {
      this.loadedBannerIndexes.set([...this.loadedBannerIndexes(), index]);
    }

    this.previousBannerIndex.set(this.activeBannerIndex());
    this.activeBannerIndex.set(index);
    this.isTransitioning.set(true);
    window.setTimeout(() => {
      this.previousBannerIndex.set(null);
      this.isTransitioning.set(false);
    }, this.heroTransitionDuration);
  }

  private async loadContent() {
    this.loading.set(true);

    try {
      const [content, categories] = await Promise.all([
        this.homeRepository.getHomeContent(),
        this.categoriesRepository.getHomeCategories()
      ]);
      this.content.set(content);
      this.homeCategories.set(categories);
      this.activeBannerIndex.set(0);
      this.previousBannerIndex.set(null);
      this.loadedBannerIndexes.set([0]);
    } finally {
      this.loading.set(false);
    }
  }
}
