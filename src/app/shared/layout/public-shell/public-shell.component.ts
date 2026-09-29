import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { StoreSettingsRepository } from '../../../data-access/repositories/store-settings.repository';
import { AndroidAppBannerComponent } from '../../components/android-app-banner/android-app-banner.component';
import { SiteFooterComponent } from '../../components/site-footer/site-footer.component';
import { SiteHeaderComponent } from '../../components/site-header/site-header.component';
import { ContactInfo } from '../../models/contact-info.model';

@Component({
  selector: 'app-public-shell',
  imports: [
    RouterOutlet,
    SiteHeaderComponent,
    SiteFooterComponent,
    AndroidAppBannerComponent,
  ],
  templateUrl: './public-shell.component.html',
  styleUrl: './public-shell.component.css'
})
export class PublicShellComponent {
  private readonly storeSettingsRepository = inject(StoreSettingsRepository);
  readonly contactInfo = signal<ContactInfo | null>(null);

  constructor() {
    void this.loadContactInfo();
  }

  private async loadContactInfo() {
    this.contactInfo.set(await this.storeSettingsRepository.getContactInfo());
  }
}
