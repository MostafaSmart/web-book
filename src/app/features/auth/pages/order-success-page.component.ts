import { Component, computed, effect, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-order-success-page',
  imports: [RouterLink],
  templateUrl: './order-success-page.component.html',
  styleUrl: './order-success-page.component.css'
})
export class OrderSuccessPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);
  readonly isArabic = computed(() => this.languageService.language() === 'ar');
  readonly orderId = this.route.snapshot.paramMap.get('id') ?? '';

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'تم الطلب بنجاح | متجر نوفارا بوك' : 'Order placed successfully | Novara Book Store',
        description: isArabic
          ? 'تم استلام طلبك بنجاح داخل متجر نوفارا بوك.'
          : 'Your order has been received successfully at Novara Book Store.',
        canonicalPath: this.orderId ? `/orders/success/${this.orderId}` : '/orders',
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
