import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { AppLanguage } from '../models/app-language.type';

const LANGUAGE_STORAGE_KEY = 'novara-language';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly translate = inject(TranslateService);
  readonly language = signal<AppLanguage>(
    (localStorage.getItem(LANGUAGE_STORAGE_KEY) as AppLanguage | null) ?? 'ar'
  );

  constructor() {
    this.translate.addLangs(['ar', 'en']);
    this.translate.setFallbackLang('ar');

    effect(() => {
      const activeLanguage = this.language();
      this.translate.use(activeLanguage);
      this.document.documentElement.lang = activeLanguage;
      this.document.documentElement.dir = activeLanguage === 'ar' ? 'rtl' : 'ltr';
      localStorage.setItem(LANGUAGE_STORAGE_KEY, activeLanguage);
    });
  }

  setLanguage(language: AppLanguage) {
    this.language.set(language);
  }
}
