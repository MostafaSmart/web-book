import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly seoService = inject(SeoService);
  private readonly heroTransitionDuration = 520;
  readonly languageService = inject(LanguageService);
  readonly loading = signal(true);
  readonly content = signal<HomeContent | null>(null);
  readonly homeCategories = computed(() => this.content()?.homeCategories ?? []);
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

    return this.languageService.language() === 'ar'
      ? banner.text || banner.textEn
      : banner.textEn || banner.text;
  });
  readonly localizedFeatures = computed(() => {
    const features = this.content()?.features ?? [];
    const isArabic = this.languageService.language() === 'ar';

    return features.map((feature) =>
      isArabic ? feature.textAr || feature.textEn : feature.textEn || feature.textAr
    );
  });

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic
          ? 'متجر نوفارا بوك | كتب ورقية وإضافات جديدة'
          : 'Novara Book Store | Printed Books & Fresh Arrivals',
        description: isArabic
          ? 'اكتشف عالماً من الكتب الورقية في متجر نوفارا بوك، مع أحدث الإضافات، الأقسام المنظمة، وتجربة تصفح أنيقة وسريعة.'
          : 'Discover printed books, curated categories, and fresh arrivals in a polished and reader-first experience at Novara Book Store.',
        canonicalPath: '/',
        language
      });
    });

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

  bannerText(banner: { text: string; textEn: string }) {
    return this.languageService.language() === 'ar'
      ? banner.text || banner.textEn
      : banner.textEn || banner.text;
  }

  trackCategory(_: number, category: Category) {
    return category.id;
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
      this.content.set(await this.homeRepository.getHomeContent());
      this.activeBannerIndex.set(0);
      this.previousBannerIndex.set(null);
      this.loadedBannerIndexes.set([0]);
    } finally {
      this.loading.set(false);
    }
  }
}
