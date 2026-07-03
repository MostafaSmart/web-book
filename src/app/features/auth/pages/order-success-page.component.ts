import { Component, effect, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-order-success-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './order-success-page.component.html',
  styleUrl: './order-success-page.component.css'
})
export class OrderSuccessPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly seoService = inject(SeoService);
  private readonly translateService = inject(TranslateService);
  readonly languageService = inject(LanguageService);
  readonly orderId = this.route.snapshot.paramMap.get('id') ?? '';

  constructor() {
    effect(() => {
      this.languageService.language();

      this.seoService.setPageSeo({
        title: `${this.translateService.instant('ORDERS.SUCCESS.TITLE')} | Novara Book Store`,
        description: this.translateService.instant('ORDERS.SUCCESS.COPY'),
        canonicalPath: this.orderId ? `/orders/success/${this.orderId}` : '/orders',
        language: this.languageService.language(),
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });
  }
}
