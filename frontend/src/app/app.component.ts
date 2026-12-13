import { Component, signal, OnInit, inject, PLATFORM_ID, HostListener } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterOutlet, RouterLink } from '@angular/router';
import { HeaderComponent } from './shared/components/header/header.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { ToastComponent } from './shared/components/toast/toast.component';
import { BookLoaderComponent } from './shared/components/book-loader/book-loader.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, HeaderComponent, FooterComponent, ToastComponent, BookLoaderComponent],
  template: `
    <!-- SKIP LINK FOR ACCESSIBILITY (FE-27) -->
    <a href="#main-content" class="skip-link">Skip to main content</a>

    <!-- OFFLINE INDICATOR BANNER (FE-26) -->
    @if (isOffline()) {
      <div class="offline-banner" role="alert">
        <span>⚡ You are currently offline. Showing cached catalog and reading lists.</span>
      </div>
    }

    <app-header />

    <main id="main-content" tabindex="-1">
      <router-outlet />
    </main>

    <app-footer />
    <app-book-loader />
    <app-toast />

    <!-- COOKIE / PRIVACY CONSENT BANNER (FE-01 STEP 9, FE-27) -->
    @if (showCookieBanner()) {
      <div class="cookie-banner" role="dialog" aria-label="Cookie consent">
        <div class="cookie-text">
          <span class="cookie-icon">🍪</span>
          <p>
            We use cookies to remember your Tamil/English preferences, shopping bag, and deliver personalised book recommendations.
            <a routerLink="/privacy" class="cookie-policy">Privacy policy</a>
          </p>
        </div>
        <div class="cookie-actions">
          <button class="btn btn-gold btn-sm" (click)="acceptCookies()">ACCEPT ALL</button>
          <button class="btn-dismiss" (click)="dismissCookies()">ESSENTIAL ONLY</button>
        </div>
      </div>
    }
  `,
  styles: [`
    .skip-link {
      position: absolute;
      top: -40px;
      left: 10px;
      background: var(--forest);
      color: #fff;
      padding: 8px 16px;
      z-index: 10000;
      font-size: 12px;
      font-weight: 700;
      transition: top .2s;
      border-radius: 0 0 4px 4px;
    }
    .skip-link:focus { top: 0; }
    #main-content { min-height: calc(100vh - 280px); outline: none; }

    /* Offline Banner (FE-26) */
    .offline-banner {
      background: #78350f;
      color: #fef3c7;
      text-align: center;
      padding: 8px 16px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .06em;
      position: sticky;
      top: 0;
      z-index: 10001;
      border-bottom: 1px solid #f59e0b;
    }

    .cookie-banner {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      background: var(--forest);
      color: #fff;
      padding: 16px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      z-index: 9998;
      box-shadow: 0 -4px 20px rgba(0,0,0,0.15);
      border-top: 1px solid rgba(198,155,98,0.3);
      animation: bannerSlideUp .3s ease;
    }
    @keyframes bannerSlideUp {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
    .cookie-text { display: flex; align-items: center; gap: 14px; font-size: 12px; line-height: 1.5; }
    .cookie-icon { font-size: 20px; }
    .cookie-text p { margin: 0; color: #eee6d8; }
    .cookie-policy { color: var(--gold); text-decoration: underline; }
    .cookie-actions { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
    .btn-dismiss {
      background: transparent;
      border: 1px solid rgba(255,255,255,0.3);
      color: #fff;
      padding: 8px 14px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .08em;
      cursor: pointer;
      border-radius: 3px;
    }
    .btn-dismiss:hover { background: rgba(255,255,255,0.1); }

    @media (max-width: 760px) {
      .cookie-banner {
        flex-direction: column;
        align-items: flex-start;
        padding: 14px;
      }
      .cookie-actions { width: 100%; justify-content: flex-end; }
    }
  `]
})
export class AppComponent implements OnInit {
  private platformId = inject(PLATFORM_ID);
  showCookieBanner = signal<boolean>(false);
  isOffline = signal<boolean>(false);

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      // Cookies & GTM Consent Gating (FE-27 STEP 7)
      const consent = localStorage.getItem('bh_cookie_consent');
      if (!consent) {
        this.showCookieBanner.set(true);
      } else {
        this.initGtmConsent(consent === 'true');
      }

      // Offline listener (FE-26 STEP 4)
      if (typeof navigator !== 'undefined') {
        this.isOffline.set(!navigator.onLine);
        window.addEventListener('online', () => this.isOffline.set(false));
        window.addEventListener('offline', () => this.isOffline.set(true));
      }

    }
  }

  private initGtmConsent(granted: boolean) {
    if (typeof window !== 'undefined') {
      (window as any).dataLayer = (window as any).dataLayer || [];
      (window as any).dataLayer.push({
        event: 'consent_updated',
        analytics_storage: granted ? 'granted' : 'denied',
        ad_storage: granted ? 'granted' : 'denied',
        user_consent: granted
      });
    }
  }

  acceptCookies() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('bh_cookie_consent', 'true');
      this.initGtmConsent(true);
    }
    this.showCookieBanner.set(false);
  }

  dismissCookies() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('bh_cookie_consent', 'essential');
      this.initGtmConsent(false);
    }
    this.showCookieBanner.set(false);
  }
}
