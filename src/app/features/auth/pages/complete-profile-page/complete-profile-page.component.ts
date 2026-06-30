import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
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
  readonly form = this.formBuilder.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    phone: ['', [Validators.required, Validators.minLength(7)]]
  });

  async submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    await this.authFacade.completeProfile(this.form.getRawValue());
  }
}
