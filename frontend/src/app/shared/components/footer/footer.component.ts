import { Component, signal, inject, PLATFORM_ID, OnInit } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <footer class="footer-wrapper">
      <!-- Modern Trust Badges Strip -->
      <div class="trust-strip">
        <div class="trust-container">
          <div class="trust-card">
            <div class="trust-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
            </div>
            <div class="trust-info">
              <span class="trust-title">Secure Checkout</span>
              <span class="trust-sub">Protected payment checkout</span>
            </div>
          </div>

          <div class="trust-separator"></div>

          <div class="trust-card">
            <div class="trust-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>
            </div>
            <div class="trust-info">
              <span class="trust-title">Reader Support</span>
              <span class="trust-sub">Contact our support team</span>
            </div>
          </div>

          <div class="trust-separator"></div>

          <div class="trust-card">
            <div class="trust-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
            </div>
            <div class="trust-info">
              <span class="trust-title">Delivery Choices</span>
              <span class="trust-sub">Review options and charges at checkout</span>
            </div>
          </div>

          <div class="trust-separator"></div>

          <div class="trust-card">
            <div class="trust-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
            </div>
            <div class="trust-info">
              <span class="trust-title">Book Catalogue</span>
              <span class="trust-sub">Browse by author, subject, language, and publisher</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Footer Body -->
      <div class="footer-main">
        <div class="footer-grid">
          <!-- Col 1: Brand & Literary Care -->
          <div class="footer-brand-col">
            <div class="footer-brand">
              <div class="brand-badge">ப</div>
              <span class="brand-text">Raga Books</span>
            </div>
            <p class="brand-tagline">Tamil Books & World Literature</p>
            <p class="brand-desc">
              Discover books across Tamil, English, Malayalam, and more. Search by title, author, publisher, subject, or language.
            </p>
          </div>

          <!-- Col 2: Explore Catalog -->
          <div class="footer-col">
            <h4 class="col-title">
              <span class="col-gold"></span> Explore
            </h4>
            <ul class="col-list">
              <li><a routerLink="/books" class="col-link">Browse Books</a></li>
              <li><a routerLink="/gift-cards" class="col-link">🎁 Literary Gift Cards</a></li>
              <li><a routerLink="/offers" class="col-link">🏷 Combo Offers & Packs</a></li>
              <li><a routerLink="/authors" class="col-link">Featured Authors</a></li>
              <li><a routerLink="/publishers" class="col-link">Publishing Houses</a></li>
              <li><a routerLink="/books" [queryParams]="{sort:'newest'}" class="col-link">New Arrivals</a></li>
            </ul>
          </div>

          <!-- Col 3: Customer Care & Policies -->
          <div class="footer-col">
            <h4 class="col-title">
              <span class="col-gold"></span> Reader Care
            </h4>
            <ul class="col-list">
              <li><a routerLink="/about" class="col-link">About Raga Books</a></li>
              <li><a routerLink="/delivery" class="col-link">Delivery & Postage Policy</a></li>
              <li><a routerLink="/returns" class="col-link">Returns & Refunds</a></li>
              <li><a routerLink="/international-shipping" class="col-link">Diaspora International Shipping</a></li>
              <li><a routerLink="/account" class="col-link">My Account & Shelf</a></li>
              <li><a routerLink="/account/orders" class="col-link">Track Your Order</a></li>
              <li><a routerLink="/contact" class="col-link">Keelkattalai Store Address</a></li>
              <li><a routerLink="/privacy" class="col-link">Privacy & Cookies</a></li>
              <li><a routerLink="/terms" class="col-link">Terms & Conditions</a></li>
            </ul>
          </div>

          <!-- Col 4: Newsletter & WhatsApp Support -->
          <div class="footer-col newsletter-panel">
            <h4 class="col-title">
              <span class="col-gold"></span> Weekly Gazette
            </h4>
            <p class="news-text">Get new releases, author spotlight articles, and exclusive seasonal offers.</p>

            <form class="news-form" (ngSubmit)="subscribe()">
              <div class="news-input-group">
                <input
                  type="email"
                  class="news-field"
                  placeholder="you@example.com"
                  [(ngModel)]="email"
                  name="email"
                  required
                />
                <button type="submit" class="news-submit-btn" [disabled]="subscribed() || !privacyConsent">
                  {{ subscribed() ? '✓ Joined' : 'Join' }}
                </button>
              </div>
              <label class="consent-label">
                <input type="checkbox" [(ngModel)]="privacyConsent" name="privacyConsent" />
                <span>I consent to reading updates per <a routerLink="/privacy">Privacy Policy</a></span>
              </label>
            </form>

            <div class="whatsapp-card">
              <div class="wa-left">
                <span class="wa-dot">●</span>
                <div>
                  <span class="wa-title">WhatsApp Curator Help</span>
                  <span class="wa-time">+91 91766 51806</span>
                </div>
              </div>
              <a href="https://wa.me/919176651806" target="_blank" rel="noopener" class="wa-btn">Chat ↗</a>
            </div>
            <div class="support-contact">
              <a href="tel:+919176651806">+91 91766 51806</a>
              <a href="mailto:support@ragabooks.in">support@ragabooks.in</a>
            </div>
          </div>
        </div>
      </div>

      <!-- Copyright Bottom Bar -->
      <div class="footer-bottom">
        <div class="bottom-container">
          <span class="bottom-copy">© 2027 Raga Books | Owned by Ashok | Developed by AS Tech Solutions.</span>
          <div class="bottom-links">
            <a routerLink="/about" class="bot-link">About</a>
            <span class="bot-sep">·</span>
            <a routerLink="/contact" class="bot-link">Contact</a>
            <span class="bot-sep">·</span>
            <a routerLink="/delivery" class="bot-link">Shipping</a>
            <span class="bot-sep">·</span>
            <a routerLink="/privacy" class="bot-link">Privacy</a>
            <span class="bot-sep">·</span>
            <a routerLink="/terms" class="bot-link">Terms</a>
            <span class="bot-sep">·</span>
            <a routerLink="/sitemap" class="bot-link">Sitemap</a>
          </div>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .footer-wrapper {
      background: #122820;
      color: #ede4d6;
      border-top: 1px solid rgba(201, 152, 82, 0.35);
      position: relative;
    }

    /* ── Trust Strip ── */
    .trust-strip {
      background: #173329;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding: 24px 0;
    }
    .trust-container {
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .trust-card {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .trust-icon-wrap {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      background: rgba(201, 152, 82, 0.15);
      border: 1px solid rgba(201, 152, 82, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--gold-light);
    }
    .trust-icon-wrap svg {
      width: 20px;
      height: 20px;
    }
    .trust-info {
      display: flex;
      flex-direction: column;
    }
    .trust-title {
      font-size: 13.5px;
      font-weight: 700;
      color: #ffffff;
    }
    .trust-sub {
      font-size: 11px;
      color: #b1b9b4;
    }
    .trust-separator {
      width: 1px;
      height: 36px;
      background: rgba(255, 255, 255, 0.1);
    }

    /* ── Footer Main Grid ── */
    .footer-main {
      padding: 60px 0 40px;
    }
    .footer-grid {
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 24px;
      display: grid;
      grid-template-columns: 1.3fr 1fr 1fr 1.2fr;
      gap: 40px;
    }

    /* Brand Col */
    .footer-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
    }
    .brand-badge {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: var(--gold);
      color: var(--forest);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 20px;
      font-family: 'Noto Sans Tamil', serif;
    }
    .brand-text {
      font: 700 24px 'Playfair Display', Georgia, serif;
      color: #ffffff;
      letter-spacing: -0.01em;
    }
    .brand-tagline {
      font-size: 11px;
      color: var(--gold-light);
      font-weight: 600;
      margin-bottom: 12px;
    }
    .brand-desc {
      font-size: 13px;
      line-height: 1.7;
      color: #b5beb8;
      margin-bottom: 20px;
      max-width: 320px;
    }
    .social-row {
      display: flex;
      gap: 10px;
    }
    .social-circle {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #f7eedf;
      display: flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      font-size: 13px;
      transition: all .25s ease;
    }
    .social-circle:hover {
      background: var(--gold);
      color: var(--forest);
      transform: translateY(-2px);
    }

    /* Col links */
    .col-title {
      font: 700 15px 'Playfair Display', serif;
      color: #ffffff;
      margin-bottom: 18px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .col-gold {
      width: 4px;
      height: 12px;
      background: var(--gold);
      border-radius: 2px;
    }
    .col-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .col-link {
      font-size: 12.5px;
      color: #bcc3be;
      text-decoration: none;
      transition: color .2s ease;
    }
    .col-link:hover {
      color: var(--gold-light);
      padding-left: 3px;
    }

    /* Newsletter Panel */
    .news-text {
      font-size: 12.5px;
      color: #bcc3be;
      line-height: 1.6;
      margin-bottom: 14px;
    }
    .news-input-group {
      display: flex;
      background: rgba(255, 255, 255, 0.08);
      border: 1.5px solid rgba(255, 255, 255, 0.15);
      border-radius: var(--radius-sm);
      padding: 3px;
      transition: border-color .2s;
    }
    .news-input-group:focus-within {
      border-color: var(--gold);
    }
    .news-field {
      flex: 1;
      background: transparent;
      border: none;
      padding: 8px 12px;
      font-size: 13px;
      color: #fff;
      outline: none;
    }
    .news-field::placeholder { color: #87928b; }
    .news-submit-btn {
      background: var(--gold);
      color: var(--forest);
      border: none;
      padding: 8px 16px;
      border-radius: var(--radius-xs);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .06em;
      cursor: pointer;
      transition: all .2s;
    }
    .news-submit-btn:hover {
      background: #dfb574;
    }
    .consent-label {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      color: #929d96;
      margin-top: 8px;
      cursor: pointer;
    }
    .consent-label a { color: var(--gold); text-decoration: underline; }

    /* WhatsApp Curator Card */
    .whatsapp-card {
      margin-top: 20px;
      background: rgba(22, 163, 74, 0.12);
      border: 1px solid rgba(22, 163, 74, 0.35);
      border-radius: var(--radius-sm);
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .wa-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .wa-dot { color: #22c55e; font-size: 10px; }
    .wa-title { font-size: 12px; font-weight: 700; color: #ffffff; display: block; }
    .wa-time { font-size: 10px; color: #86efac; display: block; }
    .wa-btn {
      background: #22c55e;
      color: #ffffff;
      padding: 5px 12px;
      border-radius: var(--radius-pill);
      font-size: 11px;
      font-weight: 700;
      text-decoration: none;
      transition: background .2s;
    }
    .wa-btn:hover { background: #16a34a; }
    .support-contact { display: flex; flex-direction: column; gap: 6px; margin-top: 14px; font-size: 12px; }
    .support-contact a { color: #ede4d6; text-decoration: none; }
    .support-contact a:hover { color: var(--gold-light); }

    /* Footer Bottom */
    .footer-bottom {
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      padding: 18px 0;
      font-size: 11.5px;
      color: #8c9891;
    }
    .bottom-container {
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }
    .bottom-links {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .bot-link {
      color: #8c9891;
      text-decoration: none;
      transition: color .2s;
    }
    .bot-link:hover { color: var(--gold-light); }
    .bot-sep { color: #4e5b53; }

    @media (max-width: 1024px) {
      .footer-grid { grid-template-columns: 1fr 1fr; gap: 36px; }
      .trust-container { justify-content: flex-start; }
      .trust-separator { display: none; }
    }
    @media (max-width: 600px) {
      .footer-grid { grid-template-columns: 1fr; }
      .bottom-container { flex-direction: column; align-items: flex-start; }
    }
  `]
})
export class FooterComponent {
  readonly currentYear = new Date().getFullYear();
  email = '';
  privacyConsent = true;
  subscribed = signal(false);

  subscribe() {
    if (this.email && this.privacyConsent) {
      this.subscribed.set(true);
      this.email = '';
    }
  }
}
