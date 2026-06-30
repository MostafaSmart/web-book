import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ThemeMode } from '../models/theme-mode.type';

const THEME_STORAGE_KEY = 'novara-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  readonly themeMode = signal<ThemeMode>(
    (localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null) ?? 'system'
  );
  readonly resolvedTheme = computed<'light' | 'dark'>(() => {
    const mode = this.themeMode();

    if (mode === 'system') {
      return this.mediaQuery.matches ? 'dark' : 'light';
    }

    return mode === 'dark' ? 'dark' : 'light';
  });

  constructor() {
    effect(() => {
      const theme = this.resolvedTheme();
      this.document.documentElement.dataset['theme'] = theme;
    });

    this.mediaQuery.addEventListener('change', () => {
      if (this.themeMode() === 'system') {
        this.themeMode.update((value) => value);
      }
    });
  }

  setTheme(mode: ThemeMode) {
    this.themeMode.set(mode);
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  }
}
