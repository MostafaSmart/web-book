import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

const DISMISS_STORAGE_KEY = 'novara.androidAppBanner.dismissedAt';
const DISMISS_TTL_MS = 3 * 24 * 60 * 60 * 1000;
const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.tahawal.novara';

@Component({
  selector: 'app-android-app-banner',
  imports: [TranslatePipe],
  templateUrl: './android-app-banner.component.html',
  styleUrl: './android-app-banner.component.css',
})
export class AndroidAppBannerComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly playStoreUrl = PLAY_STORE_URL;
  readonly visible = signal(false);
  readonly leaving = signal(false);

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (this.shouldShow()) {
      this.visible.set(true);
    }
  }

  dismiss() {
    if (!this.visible() || this.leaving()) {
      return;
    }

    this.leaving.set(true);
    this.persistDismiss();

    window.setTimeout(() => {
      this.visible.set(false);
      this.leaving.set(false);
    }, 200);
  }

  private shouldShow(): boolean {
    if (!this.isAndroidBrowser()) {
      return false;
    }

    if (this.isDismissedRecently()) {
      return false;
    }

    return true;
  }

  private isAndroidBrowser(): boolean {
    const userAgent = navigator.userAgent;

    if (!/Android/i.test(userAgent)) {
      return false;
    }

    // Skip in-app WebViews (including our own app shell).
    if (/; wv\)/i.test(userAgent) || /WebView/i.test(userAgent)) {
      return false;
    }

    return true;
  }

  private isDismissedRecently(): boolean {
    try {
      const raw = localStorage.getItem(DISMISS_STORAGE_KEY);

      if (!raw) {
        return false;
      }

      const dismissedAt = Number(raw);

      if (!Number.isFinite(dismissedAt)) {
        return false;
      }

      return Date.now() - dismissedAt < DISMISS_TTL_MS;
    } catch {
      return false;
    }
  }

  private persistDismiss() {
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage failures (private mode, quota, etc.).
    }
  }
}
