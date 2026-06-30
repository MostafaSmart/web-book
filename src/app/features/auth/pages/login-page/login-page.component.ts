import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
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

  async signInWithGoogle() {
    try {
      const destination = await this.authFacade.signInWithGoogle();
      await this.router.navigate([destination === 'home' ? '/' : '/auth/complete-profile']);
    } catch {
      return;
    }
  }
}
