import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { SeoService } from  '../../../core/services/seo.service'
import { LanguageService } from '../../../core/services/language.service';

@Component({
  selector: 'app-privacy-policy',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './privacy-policy.component.html',
  styleUrl: './privacy-policy.component.css'
})
export class PrivacyPolicyComponent implements OnInit {
  private readonly seoService = inject(SeoService);
  readonly languageService = inject(LanguageService);

  ngOnInit(): void {
    const isArabic = this.languageService.language() === 'ar';

    this.seoService.setPageSeo({
      title: isArabic ? 'سياسة الخصوصية | متجر نوفارا بوك' : 'Privacy Policy | Novara Book Store',
      description: isArabic
        ? 'اطّلع على سياسة الخصوصية لمتجر نوفارا بوك وكيفية حمايتنا لبياناتك الشخصية.'
        : 'Read Novara Book Store privacy policy and how we protect your personal data.',
      canonicalPath: '/privacy-policy',
      language: this.languageService.language()
    });
  }
}
