import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-orders-page',
  imports: [RouterLink],
  templateUrl: './orders-page.component.html',
  styleUrl: './orders-page.component.css'
})
export class OrdersPageComponent {
  readonly languageService = inject(LanguageService);
  private readonly seoService = inject(SeoService);
  readonly isArabic = computed(() => this.languageService.language() === 'ar');

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'طلباتي | متجر نوفارا بوك' : 'My Orders | Novara Book Store',
        description: isArabic
          ? 'إدارة الطلبات ستتوفر قريباً داخل متجر نوفارا بوك.'
          : 'Order management will be available soon at Novara Book Store.',
        canonicalPath: '/orders',
        language,
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });
  }

  text(arabic: string, english: string) {
    return this.isArabic() ? arabic : english;
  }
}
