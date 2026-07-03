import { Component, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LanguageService } from '../../../core/services/language.service';
import { SeoService } from '../../../core/services/seo.service';
import { AuthFacade } from '../auth.facade';

@Component({
  selector: 'app-account-page',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './account-page.component.html',
  styleUrl: './account-page.component.css'
})
export class AccountPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly seoService = inject(SeoService);
  private readonly translateService = inject(TranslateService);
  readonly authFacade = inject(AuthFacade);
  readonly languageService = inject(LanguageService);
  readonly saving = signal(false);
  readonly saveMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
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
      this.languageService.language();

      this.seoService.setPageSeo({
        title: `${this.translateService.instant('ACCOUNT.DETAILS_EYEBROW')} | Novara Book Store`,
        description: this.translateService.instant('ACCOUNT.DETAILS_TITLE'),
        canonicalPath: '/account',
        language: this.languageService.language(),
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });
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
      this.saveMessage.set(this.translateService.instant('ACCOUNT.SAVE_SUCCESS'));
    } catch {
      this.errorMessage.set(this.translateService.instant('ACCOUNT.SAVE_ERROR'));
    } finally {
      this.saving.set(false);
    }
  }
}
