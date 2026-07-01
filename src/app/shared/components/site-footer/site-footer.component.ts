import { Component, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../core/services/language.service';
import { ContactInfo } from '../../models/contact-info.model';

@Component({
  selector: 'app-site-footer',
  imports: [TranslatePipe],
  templateUrl: './site-footer.component.html',
  styleUrl: './site-footer.component.css'
})
export class SiteFooterComponent {
  readonly currentYear = new Date().getFullYear();
  readonly contactInfo = input<ContactInfo | null>(null);
  readonly languageService = inject(LanguageService);
}
