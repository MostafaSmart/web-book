import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ContactInfoRepository } from '../../../data-access/repositories/contact-info.repository';
import { SiteFooterComponent } from '../../components/site-footer/site-footer.component';
import { SiteHeaderComponent } from '../../components/site-header/site-header.component';
import { ContactInfo } from '../../models/contact-info.model';

@Component({
  selector: 'app-public-shell',
  imports: [RouterOutlet, SiteHeaderComponent, SiteFooterComponent],
  templateUrl: './public-shell.component.html',
  styleUrl: './public-shell.component.css'
})
export class PublicShellComponent {
  private readonly contactInfoRepository = inject(ContactInfoRepository);
  readonly contactInfo = signal<ContactInfo | null>(null);

  constructor() {
    void this.loadContactInfo();
  }

  private async loadContactInfo() {
    this.contactInfo.set(await this.contactInfoRepository.getContactInfo());
  }
}
