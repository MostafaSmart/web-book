import { Component, effect, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { AuthFacade } from '../auth.facade';

@Component({
  selector: 'app-account-page',
  imports: [TranslatePipe],
  templateUrl: './account-page.component.html',
  styleUrl: './account-page.component.css'
})
export class AccountPageComponent {
  private readonly seoService = inject(SeoService);
  readonly authFacade = inject(AuthFacade);
  readonly languageService = inject(LanguageService);
  readonly user = this.authFacade.appUser;

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'حسابي | متجر نوفارا بوك' : 'My Account | Novara Book Store',
        description: isArabic
          ? 'عرض بيانات حسابك في متجر نوفارا بوك.'
          : 'View your Novara Book Store account details.',
        canonicalPath: '/account',
        language,
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });
  }
}
