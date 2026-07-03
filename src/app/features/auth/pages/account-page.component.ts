import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { AuthFacade } from '../auth.facade';

@Component({
  selector: 'app-account-page',
  imports: [ReactiveFormsModule],
  templateUrl: './account-page.component.html',
  styleUrl: './account-page.component.css'
})
export class AccountPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly seoService = inject(SeoService);
  readonly authFacade = inject(AuthFacade);
  readonly languageService = inject(LanguageService);
  readonly saving = signal(false);
  readonly saveMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly isArabic = computed(() => this.languageService.language() === 'ar');
  readonly form = this.formBuilder.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    phone: ['', [Validators.required, Validators.minLength(6)]]
  });

  constructor() {
    effect(() => {
      const user = this.authFacade.appUser();

      if (!user) {
        return;
      }

      this.form.patchValue(
        {
          fullName: user.fullName,
          phone: user.phone
        },
        { emitEvent: false }
      );
    });

    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'حسابي | متجر نوفارا بوك' : 'My Account | Novara Book Store',
        description: isArabic
          ? 'إدارة بيانات حسابك الشخصية في متجر نوفارا بوك.'
          : 'Manage your personal account details at Novara Book Store.',
        canonicalPath: '/account',
        language,
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });
  }

  text(arabic: string, english: string) {
    return this.isArabic() ? arabic : english;
  }

  async save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.saveMessage.set(null);
    this.errorMessage.set(null);

    try {
      await this.authFacade.updateAccount(this.form.getRawValue());
      this.saveMessage.set(this.text('تم حفظ بياناتك بنجاح.', 'Your account details were saved.'));
    } catch {
      this.errorMessage.set(this.text('تعذر حفظ البيانات حالياً.', 'We could not save your details right now.'));
    } finally {
      this.saving.set(false);
    }
  }
}
