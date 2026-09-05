import { DOCUMENT, NgClass } from '@angular/common';
import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AppLanguage } from '../../../core/models/app-language.type';
import { ThemeMode } from '../../../core/models/theme-mode.type';
import { LanguageService } from '../../../core/services/language.service';
import { ThemeService } from '../../../core/services/theme.service';
import { AuthFacade } from '../../../features/auth/auth.facade';
import { CartFacade } from '../../../features/books/cart.facade';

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
  readonly cartFacade = inject(CartFacade);
  readonly languageService = inject(LanguageService);
  readonly themeService = inject(ThemeService);
  readonly drawerOpen = signal(false);
  readonly profileMenuOpen = signal(false);
  readonly isMobileViewport = signal(window.innerWidth <= this.mobileBreakpoint);
  readonly currentLogo = computed(() =>
    this.themeService.resolvedTheme() === 'dark' ? '/brand/logo_dark.png' : '/brand/logo_lite.png'
  );
  readonly userInitial = computed(
    () =>
      this.authFacade.appUser()?.fullName?.charAt(0) ||
      this.authFacade.appUser()?.displayName?.charAt(0) ||
      'N'
  );
  readonly drawerDisplayName = computed(
    () => this.authFacade.appUser()?.fullName || this.authFacade.appUser()?.displayName || ''
  );
  readonly drawerSubline = computed(() => this.authFacade.appUser()?.email || '');
  readonly navigationItems = [
    { key: 'NAV.HOME', link: '/', fragment: undefined },
    { key: 'NAV.NEW', link: '/books/recent', fragment: undefined },
    { key: 'NAV.CATEGORIES', link: '/categories', fragment: undefined },
    { key: 'NAV.AUTHORS', link: '/authors', fragment: undefined },
    { key: 'NAV.SEARCH', link: '/search', fragment: undefined }
  ];

  setLanguage(language: AppLanguage) {
    this.languageService.setLanguage(language);
  }

  setTheme(mode: ThemeMode) {
    this.themeService.setTheme(mode);
  }

  toggleProfileMenu() {
    this.profileMenuOpen.update((value) => !value);
  }

  closeProfileMenu() {
    this.profileMenuOpen.set(false);
  }

  toggleDrawer() {
    const nextValue = !this.drawerOpen();
    this.drawerOpen.set(nextValue);
    this.document.body.style.overflow = nextValue ? 'hidden' : '';
  }

  closeDrawer() {
    this.drawerOpen.set(false);
    this.closeProfileMenu();
    this.document.body.style.overflow = '';
  }

  async handleLogout() {
    this.closeDrawer();
    this.closeProfileMenu();
    await this.authFacade.logout();
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.closeDrawer();
    this.closeProfileMenu();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (!target.closest('.profile-menu')) {
      this.closeProfileMenu();
    }

    if (!target.closest('.drawer') && !target.closest('.menu-toggle')) {
      this.closeDrawer();
    }
  }

  @HostListener('window:resize')
  onResize() {
    const isMobile = window.innerWidth <= this.mobileBreakpoint;
    this.isMobileViewport.set(isMobile);

    if (!isMobile && this.drawerOpen()) {
      this.closeDrawer();
    }

    if (isMobile) {
      this.closeProfileMenu();
    }
  }
}
