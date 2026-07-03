import { Component, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/services/language.service';
import { SeoService } from '../../../../core/services/seo.service';
import { AuthFacade } from '../../auth.facade';

@Component({
  selector: 'app-login-page',
  imports: [TranslatePipe],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.css'
})
export class LoginPageComponent {
  readonly authFacade = inject(AuthFacade);
  private readonly router = inject(Router);
  private readonly seoService = inject(SeoService);
  private readonly languageService = inject(LanguageService);

  constructor() {
    effect(() => {
      const language = this.languageService.language();
      const isArabic = language === 'ar';

      this.seoService.setPageSeo({
        title: isArabic ? 'تسجيل الدخول | متجر نوفارا بوك' : 'Sign In | Novara Book Store',
        description: isArabic
          ? 'سجل الدخول إلى متجر نوفارا بوك عبر حساب Google للوصول إلى حسابك وطلباتك ومفضلتك.'
          : 'Sign in to Novara Book Store with Google to access your account, orders, and favorites.',
        canonicalPath: '/auth/login',
        language,
        robots: 'noindex,nofollow',
        includeSiteSchemas: false
      });
    });
  }

  async signInWithGoogle() {
    try {
      const destination = await this.authFacade.signInWithGoogle();
      await this.router.navigate([destination === 'home' ? '/' : '/auth/complete-profile']);
    } catch {
      return;
    }
  }
}
