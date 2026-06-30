import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { HomeRepository } from '../../../../data-access/repositories/home.repository';
import { HomeContent } from '../../../../shared/models/home-content.model';

const STATIC_SERVICE_KEYS = ['HOME.SERVICES.CURATED', 'HOME.SERVICES.SHIPPING', 'HOME.SERVICES.SUPPORT'];

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css'
})
export class HomePageComponent {
  private readonly homeRepository = inject(HomeRepository);
  private readonly destroyRef = inject(DestroyRef);
  readonly languageService = inject(LanguageService);
  readonly loading = signal(true);
  readonly content = signal<HomeContent | null>(null);
  readonly activeBannerIndex = signal(0);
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
  readonly serviceKeys = STATIC_SERVICE_KEYS;

  constructor() {
    void this.loadContent();
    const intervalId = window.setInterval(() => {
      const banners = this.content()?.banners ?? [];
      if (banners.length > 1) {
        this.activeBannerIndex.set((this.activeBannerIndex() + 1) % banners.length);
      }
    }, 5000);
    this.destroyRef.onDestroy(() => window.clearInterval(intervalId));
  }

  private async loadContent() {
    this.loading.set(true);

    try {
      const content = await this.homeRepository.getHomeContent();
      this.content.set(content);
    } finally {
      this.loading.set(false);
    }
  }
}
