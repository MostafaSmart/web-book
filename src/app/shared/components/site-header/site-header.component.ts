import { NgClass } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthFacade } from '../../../features/auth/auth.facade';
import { LanguageService } from '../../../core/services/language.service';
import { ThemeService } from '../../../core/services/theme.service';
import { AppLanguage } from '../../../core/models/app-language.type';
import { ThemeMode } from '../../../core/models/theme-mode.type';

@Component({
  selector: 'app-site-header',
  imports: [NgClass, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './site-header.component.html',
  styleUrl: './site-header.component.css'
})
export class SiteHeaderComponent {
  readonly authFacade = inject(AuthFacade);
  readonly languageService = inject(LanguageService);
  readonly themeService = inject(ThemeService);
  readonly currentLogo = computed(() =>
    this.themeService.resolvedTheme() === 'dark' ? '/brand/logo_dark.png' : '/brand/logo_lite.png'
  );
  readonly navigationItems = [
    { key: 'NAV.HOME', link: '/', fragment: undefined },
    { key: 'NAV.NEW', link: '/books/recent', fragment: undefined },
    { key: 'NAV.CATEGORIES', link: '/', fragment: 'categories' }
  ];

  setLanguage(language: AppLanguage) {
    this.languageService.setLanguage(language);
  }

  setTheme(mode: ThemeMode) {
    this.themeService.setTheme(mode);
  }
}
