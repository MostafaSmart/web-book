import { DOCUMENT, NgClass } from '@angular/common';
import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AppLanguage } from '../../../core/models/app-language.type';
import { ThemeMode } from '../../../core/models/theme-mode.type';
import { LanguageService } from '../../../core/services/language.service';
import { ThemeService } from '../../../core/services/theme.service';
import { AuthFacade } from '../../../features/auth/auth.facade';

@Component({
  selector: 'app-site-header',
  imports: [NgClass, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './site-header.component.html',
  styleUrl: './site-header.component.css'
})
export class SiteHeaderComponent {
  private readonly document = inject(DOCUMENT);
  private readonly mobileBreakpoint = 960;
  readonly authFacade = inject(AuthFacade);
  readonly languageService = inject(LanguageService);
  readonly themeService = inject(ThemeService);
  readonly drawerOpen = signal(false);
  readonly isMobileViewport = signal(window.innerWidth <= this.mobileBreakpoint);
  readonly currentLogo = computed(() =>
    this.themeService.resolvedTheme() === 'dark' ? '/brand/logo_dark.png' : '/brand/logo_lite.png'
  );
  readonly navigationItems = [
    { key: 'NAV.HOME', link: '/', fragment: undefined },
    { key: 'NAV.NEW', link: '/books/recent', fragment: undefined },
    { key: 'NAV.CATEGORIES', link: '/categories', fragment: undefined },
    { key: 'NAV.SEARCH', link: '/search', fragment: undefined }
  ];

  setLanguage(language: AppLanguage) {
    this.languageService.setLanguage(language);
  }

  setTheme(mode: ThemeMode) {
    this.themeService.setTheme(mode);
  }

  toggleDrawer() {
    this.drawerOpen.update((value) => !value);
    this.document.body.style.overflow = this.drawerOpen() ? 'hidden' : '';
  }

  closeDrawer() {
    this.drawerOpen.set(false);
    this.document.body.style.overflow = '';
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.closeDrawer();
  }

  @HostListener('window:resize')
  onResize() {
    const isMobile = window.innerWidth <= this.mobileBreakpoint;
    this.isMobileViewport.set(isMobile);

    if (!isMobile && this.drawerOpen()) {
      this.closeDrawer();
    }
  }
}
