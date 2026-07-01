import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../core/services/language.service';

@Component({
  selector: 'app-orders-page',
  imports: [RouterLink],
  templateUrl: './orders-page.component.html',
  styleUrl: './orders-page.component.css'
})
export class OrdersPageComponent {
  readonly languageService = inject(LanguageService);
  readonly isArabic = computed(() => this.languageService.language() === 'ar');

  text(arabic: string, english: string) {
    return this.isArabic() ? arabic : english;
  }
}
