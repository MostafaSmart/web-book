import { Component, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { AuthFacade } from '../../auth.facade';

@Component({
  selector: 'app-complete-profile-page',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './complete-profile-page.component.html',
  styleUrl: './complete-profile-page.component.css'
})
export class CompleteProfilePageComponent {
  readonly authFacade = inject(AuthFacade);
  private readonly formBuilder = inject(FormBuilder);
  private readonly seoService = inject(SeoService);
  private readonly languageService = inject(LanguageService);
  readonly form = this.formBuilder.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    phone: ['', [Validators.required, Validators.minLength(7)]]
  });

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'استكمال الحساب | متجر نوفارا بوك' : 'Complete Profile | Novara Book Store',
        description: isArabic
          ? 'أكمل بيانات حسابك في متجر نوفارا بوك لإتمام التسجيل ومتابعة تجربة الشراء.'
          : 'Complete your Novara Book Store profile to finish registration and continue the shopping experience.',
        canonicalPath: '/auth/complete-profile',
        language,
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });
  }

  async submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    await this.authFacade.completeProfile(this.form.getRawValue());
  }
}
