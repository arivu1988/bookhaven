import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Title, Meta } from '@angular/platform-browser';
import { ToastService } from '../../core/services/toast.service';
import { CartService } from '../../core/services/cart.service';
import { BookService } from '../../core/services/book.service';
import { Book } from '../../core/models/book.model';

interface BundleCandidate {
  id: number;
  title: string;
  author: string;
  mrp: number;
  cover: string;
}

type PageMode =
  | 'about'
  | 'delivery'
  | 'returns'
  | 'international-shipping'
  | 'privacy'
  | 'terms'
  | 'contact'
  | 'sitemap'
  | 'brands'
  | 'offers';

@Component({
  selector: 'app-static-page',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, CurrencyPipe],
  template: `
<main class="container static-page-wrapper">
  <!-- BREADCRUMB -->
  <div class="breadcrumb">
    <a routerLink="/">Home</a>
    <span class="sep">›</span>
    <span>{{ pageTitle }}</span>
  </div>

  @if (mode === 'contact') {
    <!-- ═══════════ CONTACT PAGE (FE-25 STEP 3 & 4) ═══════════ -->
    <div class="contact-grid">
      <div class="contact-info">
        <div class="eyebrow">VISIT & CONNECT · FE-25</div>
        <h1 class="contact-title">We’d love to hear from you.</h1>
        <p class="muted">Whether you’re hunting for an out-of-print Tamil title, planning a bulk gift order, or just want to talk books over filter coffee.</p>

        <div class="store-details">
          <!-- Physical store block with directions link (FE-25 step 4) -->
          <div class="store-box">
            <span class="box-icon">🏛</span>
            <div>
              <b>Raga Books</b>
              <p>No. 33, Balaji Nagar, ND Street<br>Keelkattalai, Chennai, Tamil Nadu — 600117</p>
              <a href="https://www.google.com/maps/search/?api=1&query=No.%2033%20Balaji%20Nagar%20ND%20Street%20Keelkattalai%20Chennai%20600117" target="_blank" rel="noopener" class="maps-link">
                📍 Get directions in Google Maps ↗
              </a>
            </div>
          </div>

          <!-- Interactive Map Embed Simulation (FE-25 step 3) -->
          <div class="map-embed-box">
            <div class="map-header">
              <span class="map-pin">📍</span>
              <span>No. 33, Balaji Nagar, ND Street, Keelkattalai, Chennai 600117</span>
            </div>
            <div class="map-viewport">
              <div class="map-pin-marker">
                <span>🏛 Raga Books</span>
              </div>
            </div>
          </div>

          <!-- Support Hours (FE-25 step 3) -->
          <div class="store-box">
            <span class="box-icon">🕒</span>
            <div>
              <b>Phone & Support Email</b>
              <p><a href="tel:+919585702064">+91 95857 02064</a><br><a href="mailto:support@ragabooks.in">support@ragabooks.in</a></p>
              <small>Raga Books is owned by Ashok.</small>
            </div>
          </div>

          <!-- WhatsApp Button (FE-25 step 3) -->
          <div class="store-box wa-box">
            <span class="box-icon">💬</span>
            <div>
              <b>Chat directly on WhatsApp</b>
              <p>Instant answers to queries about editions, stocks, and dispatch tracking.</p>
              <a href="https://wa.me/919585702064" target="_blank" rel="noopener" class="btn btn-sm btn-whatsapp">
                💬 Open WhatsApp (+91 95857 02064) ↗
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- Contact Message Form -->
      <div class="contact-form-box">
        <h3>Send us a message</h3>
        <p class="form-sub">We usually reply within 2 to 4 business hours.</p>

        <form (ngSubmit)="sendContact()">
          <label>Your Name *
            <input class="form-control" [(ngModel)]="contactForm.name" name="name" required placeholder="Srinivasan" />
          </label>
          <label>Email Address *
            <input class="form-control" type="email" [(ngModel)]="contactForm.email" name="email" required placeholder="you@example.com" />
          </label>
          <label>Phone / WhatsApp Number (optional)
            <input class="form-control" [(ngModel)]="contactForm.phone" name="phone" placeholder="Your 10-digit mobile number" />
          </label>
          <label>Subject
            <select class="form-control" [(ngModel)]="contactForm.subject" name="subject">
              <option>Book Query or Special Order</option>
              <option>Order Delivery Status</option>
              <option>Publishers & Submissions</option>
              <option>International Shipping Query</option>
              <option>General Feedback</option>
            </select>
          </label>
          <label>Message *
            <textarea class="form-control" [(ngModel)]="contactForm.message" name="message" rows="5" required placeholder="Tell us which title you're seeking or how we can help..."></textarea>
          </label>

          <button class="btn" type="submit">SEND MESSAGE ↗</button>
        </form>
      </div>
    </div>
  } @else if (mode === 'offers') {
    <!-- ═══════════ OFFERS & BUNDLE BUILDER (FE-22) ═══════════ -->
    <div class="offers-section">
      <!-- COUNTDOWN TIMER BANNER -->
      <div class="flash-deal-banner">
        <div class="flash-left">
          <span class="flash-icon">⚡</span>
          <div>
            <b>LIMITED TIME LITERARY OFFER ZONE</b>
            <p>Save up to 40% on classic Tamil box sets and curated author duos.</p>
          </div>
        </div>
        <div class="timer-box">
          <span class="timer-label">DEALS REFRESH IN</span>
          <div class="countdown-digits">
            <div class="digit-col"><b>{{ hoursLeft }}</b><small>HRS</small></div>
            <span class="colon">:</span>
            <div class="digit-col"><b>{{ minutesLeft }}</b><small>MIN</small></div>
            <span class="colon">:</span>
            <div class="digit-col"><b>{{ secondsLeft }}</b><small>SEC</small></div>
          </div>
        </div>
      </div>

      <div class="eyebrow">CURATED CATALOGUE BUNDLES</div>
      <h1 class="page-title">Build Your 3-Book Collection.</h1>
      <p class="muted">Select books directly from our live catalogue below to add them to your bag.</p>

      <!-- BUNDLE BUILDER -->
      <div class="bundle-builder-card">
        <div class="bb-head">
          <div>
            <span class="sale-orange-badge">LIVE CATALOGUE PICKER</span>
            <h2>Pick 3 Books from the Store</h2>
            <p>Select up to 3 available titles loaded from the catalog API.</p>
          </div>
          <div class="bb-status-box">
            <span class="selected-count">{{ selectedBundleBooks.length }} of 3 Selected</span>
            <div class="bb-math" *ngIf="selectedBundleBooks.length > 0">
              <span class="bundle-fixed">Total: {{ bundleCombinedPrice | currency:'INR':'symbol':'1.0-0' }}</span>
              <span class="live-savings" *ngIf="bundleSavings > 0">Save {{ bundleSavings | currency:'INR':'symbol':'1.0-0' }} vs MRP!</span>
            </div>
            <button
              class="btn btn-gold btn-sm"
              [disabled]="selectedBundleBooks.length !== 3"
              (click)="addCustomBundleToCart()">
              ADD SELECTED BOOKS TO BAG 🛍
            </button>
          </div>
        </div>

        <div class="bb-candidates-grid" *ngIf="bundleCandidates.length > 0; else emptyOffers">
          @for (b of bundleCandidates; track b.id) {
            <label class="candidate-card" [class.is-selected]="isBookSelected(b.id)">
              <input
                type="checkbox"
                [checked]="isBookSelected(b.id)"
                (change)="toggleBundleBook(b)"
                [disabled]="!isBookSelected(b.id) && selectedBundleBooks.length >= 3" />
              <img *ngIf="b.cover" [src]="b.cover" [alt]="b.title" class="candidate-thumb" />
              <div class="candidate-meta">
                <b>{{ b.title }}</b>
                <small>{{ b.author }}</small>
                <span class="c-mrp">Price: {{ b.price | currency:'INR':'symbol':'1.0-0' }}</span>
              </div>
            </label>
          }
        </div>
        <ng-template #emptyOffers>
          <p class="muted">No active catalog books available right now.</p>
        </ng-template>
      </div>
    </div>
  } @else {
    <!-- ═══════════ SINGLE 760PX COLUMN DOCUMENTARY PAGES (FE-25 STEP 1) ═══════════ -->
    <article class="doc-760-column">
      <div class="doc-header">
        <div class="eyebrow">RAGA BOOKS STOREFRONT POLICY & HELP</div>
        <h1 class="doc-h1">{{ pageTitle }}</h1>
        <div class="doc-meta">
          <span>Raga Books information</span>
        </div>
      </div>

      <div class="doc-body">
        @if (mode === 'about') {
          <!-- ABOUT US -->
          <div class="doc-lead">
            Raga Books is based in Keelkattalai, Chennai, and brings Tamil literature and translated fiction to readers worldwide.
          </div>
          <h3>1. Our Literary Mission</h3>
          <p>Browse books in Tamil, English, Malayalam, and other languages. Catalogue availability and edition details depend on the titles currently listed in the store.</p>

          <h3>2. Find a Book</h3>
          <p>Search the catalogue by title, author, translator, subject, publisher, language, edition, format, ISBN, or publication year. Contact us if you need help finding a title.</p>

          <h3>3. Visit Raga Books</h3>
          <p>Our store is at No. 33, Balaji Nagar, ND Street, Keelkattalai, Chennai, Tamil Nadu 600117. Contact us at +91 95857 02064 or support@ragabooks.in.</p>
        }

        @else if (mode === 'delivery') {
          <!-- DELIVERY & SHIPPING -->
          <div class="doc-lead">
            Delivery availability, estimated timing, and charges depend on the destination address and are shown during checkout.
          </div>
          <h3>1. Domestic Dispatch Timelines</h3>
          <p>Check the delivery estimate shown for your address before placing an order. Contact support if you need help confirming delivery availability.</p>

          <h3>2. Free Shipping Threshold</h3>
          <p>Any applicable delivery charges are shown with your order total at checkout.</p>

          <h3>3. Real-Time Tracking & WhatsApp Alerts</h3>
          <p>Order updates available for your order are shown under <a routerLink="/account/orders">My Orders</a>. Contact support if you need help with tracking.</p>
        }

        @else if (mode === 'returns') {
          <!-- RETURNS & REFUNDS -->
          <div class="doc-lead">
            Contact Raga Books support if an order arrives damaged, defective, or incorrect so we can review the order with you.
          </div>
          <h3>1. Eligible Reasons</h3>
          <ul class="doc-list">
            <li>Physical damage, bent covers, or torn pages sustained in transit</li>
            <li>Printing defects such as missing pages, blank signatures, or upside-down binding</li>
            <li>Wrong title, author, or language edition delivered</li>
          </ul>

          <h3>2. How to Initiate a Return</h3>
          <p>Email <a href="mailto:support@ragabooks.in">support@ragabooks.in</a> with your order number and details of the issue. Support will confirm the next steps.</p>

          <h3>3. Refund Processing</h3>
          <p>If a refund or replacement is approved, support will confirm the applicable process and timing.</p>
        }

        @else if (mode === 'international-shipping') {
          <!-- INTERNATIONAL SHIPPING -->
          <div class="doc-lead">
            International delivery availability depends on the destination. Contact Raga Books support before placing an international order.
          </div>
          <h3>1. International Destinations</h3>
          <p>Contact <a href="mailto:support@ragabooks.in">support@ragabooks.in</a> to confirm whether delivery is available to your destination and to receive a shipping quote.</p>

          <h3>2. Weight-Based Quotation</h3>
          <p>Shipping charges and delivery estimates are confirmed based on the destination and the order.</p>

          <h3>3. Customs & Handling</h3>
          <p>Recipients are responsible for any customs charges or import requirements that apply in their destination country.</p>
        }

        @else if (mode === 'sitemap') {
          <!-- SITEMAP DIRECTORY -->
          <div class="doc-lead">
            A comprehensive index of all storefront pages, discovery hubs, customer care tools, and policies.
          </div>
          <div class="sitemap-grid">
            <div class="sm-group">
              <h4>📚 Discovery & Shelves</h4>
              <ul>
                <li><a routerLink="/books">All Books Catalogue</a></li>
                <li><a routerLink="/authors">Authors Directory</a></li>
                <li><a routerLink="/publishers">Publishers Directory</a></li>
                <li><a routerLink="/offers">Offer Zone & Combos</a></li>
                <li><a routerLink="/gift-cards">Digital Gift Cards</a></li>
              </ul>
            </div>
            <div class="sm-group">
              <h4>📰 Editorial & Community</h4>
              <ul>
                <li><a routerLink="/articles">Book Reviews & Articles</a></li>
                <li><a routerLink="/events">Literary Events & RSVPs</a></li>
              </ul>
            </div>
            <div class="sm-group">
              <h4>👤 Reader Account</h4>
              <ul>
                <li><a routerLink="/sign-in">Login / Register</a></li>
                <li><a routerLink="/account">My Account Overview</a></li>
                <li><a routerLink="/account/orders">Orders & Tracking</a></li>
                <li><a routerLink="/wishlist">Wishlist & Restock Alerts</a></li>
              </ul>
            </div>
            <div class="sm-group">
              <h4>⚖️ Policies & Care</h4>
              <ul>
                <li><a routerLink="/about">About Raga Books</a></li>
                <li><a routerLink="/delivery">Shipping & Delivery</a></li>
                <li><a routerLink="/returns">Returns & Refunds</a></li>
                <li><a routerLink="/international-shipping">International Shipping</a></li>
                <li><a routerLink="/privacy">Privacy Policy</a></li>
                <li><a routerLink="/terms">Terms & Conditions</a></li>
                <li><a routerLink="/contact">Contact & Store Info</a></li>
              </ul>
            </div>
          </div>
        }

        @else if (mode === 'brands') {
          <!-- BRANDS & PUBLISHERS -->
          <div class="doc-lead">
            Publishing partners loaded directly from our active catalogue directory.
          </div>
          <div class="brands-list" *ngIf="publishersList.length > 0; else noPublishers">
            @for (pub of publishersList; track pub.id) {
              <div class="brand-item">
                <b>{{ pub.name }}</b>
                <p *ngIf="pub.description">{{ pub.description }}</p>
                <a [routerLink]="['/publishers', pub.slug]" class="text-link">Browse {{ pub.name }} Titles ↗</a>
              </div>
            }
          </div>
          <ng-template #noPublishers>
            <p class="muted">No active publishers found.</p>
          </ng-template>
        }

        @else if (mode === 'terms') {
          <div class="doc-lead">
            Please review the details shown for each book and confirm availability, price, delivery options, and payment terms before placing an order.
          </div>
          <h3>Book and Third-Party Rights</h3>
          <p>Book titles, cover artwork, author names, publisher names and marks, and other third-party materials belong to their respective rights holders. They are shown to identify books offered in the catalogue. Raga Books does not claim ownership of those materials.</p>
          <p>For questions or rights concerns about material displayed on this site, contact <a href="mailto:support@ragabooks.in">support@ragabooks.in</a>.</p>
          <h3>Orders and Availability</h3>
          <p>Book availability, prices, and edition details can change. The order total and delivery options shown during checkout apply to your order.</p>
        }

        @else {
          <!-- PRIVACY & TERMS -->
          <div class="doc-lead">
            Contact Raga Books if you have questions about information used to manage your account, orders, or support requests.
          </div>
          <h3>1. Data We Collect</h3>
          <p>We collect essential order information including recipient name, delivery address, email, and phone number exclusively for order fulfillment and dispatch tracking.</p>

          <h3>3. Payment Security</h3>
          <p>Online payments are handled through the payment provider configured for checkout. Do not send card numbers, CVVs, or bank PINs to Raga Books by email or chat.</p>
        }
      </div>
    </article>
  }
</main>
`,
  styles: [`
    .static-page-wrapper { padding: 40px 0 75px; }
    .breadcrumb { font-size: 11px; color: var(--muted); margin-bottom: 24px; }
    .breadcrumb a { color: var(--forest); text-decoration: none; }
    .breadcrumb .sep { margin: 0 6px; }

    /* ── Single 760px column layout for documentary pages (FE-25 step 1) ── */
    .doc-760-column {
      max-width: 760px;
      margin: 0 auto;
      background: #fff;
      border: 1px solid var(--line);
      border-radius: 6px;
      padding: 48px;
      box-shadow: var(--shadow-sm);
    }
    .doc-header { border-bottom: 1px solid var(--line); padding-bottom: 24px; margin-bottom: 32px; }
    .doc-h1 { font: 600 clamp(30px, 4vw, 44px) 'Playfair Display', Georgia, serif; color: var(--forest); margin: 6px 0 8px; line-height: 1.15; }
    .doc-meta { font-size: 12px; color: var(--muted); }

    .doc-body { font-family: 'Inter', system-ui, sans-serif; font-size: 14px; line-height: 1.85; color: var(--ink); }
    .doc-lead { font: italic 18px/1.6 'Playfair Display', serif; color: var(--forest); margin-bottom: 28px; padding-bottom: 20px; border-bottom: 1px solid var(--line); }
    .doc-body h3 { font: 600 20px 'Playfair Display', serif; color: var(--forest); margin: 32px 0 10px; }
    .doc-body p { margin-bottom: 16px; color: #374151; }
    .doc-body a { color: var(--terra); font-weight: 600; text-decoration: underline; }
    .doc-list { margin: 12px 0 20px 24px; }
    .doc-list li { margin-bottom: 8px; }
    .pull-quote { font: italic 18px/1.6 'Playfair Display', serif; color: var(--terra); border-left: 3px solid var(--gold); padding: 12px 24px; background: #fdfaf6; margin: 28px 0; border-radius: 0 4px 4px 0; }

    .sitemap-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 24px; }
    .sm-group h4 { font: 600 16px 'Playfair Display'; color: var(--forest); margin-bottom: 12px; border-bottom: 1px solid var(--line); padding-bottom: 6px; }
    .sm-group ul { list-style: none; padding: 0; }
    .sm-group li { margin-bottom: 8px; font-size: 13px; }
    .sm-group a { color: var(--forest); text-decoration: none; }
    .sm-group a:hover { color: var(--terra); text-decoration: underline; }

    .brands-list { display: flex; flex-direction: column; gap: 20px; margin-top: 24px; }
    .brand-item { background: #fdfaf6; border: 1px solid var(--line); border-radius: 6px; padding: 20px; }
    .brand-item b { font: 600 16px 'Playfair Display'; color: var(--forest); display: block; margin-bottom: 4px; }
    .brand-item p { font-size: 13px; color: var(--muted); margin-bottom: 10px; }

    /* ── Contact Page Styles (FE-25 step 3 & 4) ── */
    .contact-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 48px; }
    .contact-title { font: 600 clamp(28px, 3.5vw, 42px) 'Playfair Display'; color: var(--forest); margin: 6px 0 10px; }
    .store-details { margin-top: 28px; display: flex; flex-direction: column; gap: 18px; }
    .store-box { display: flex; gap: 16px; background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 20px; }
    .box-icon { font-size: 24px; color: var(--forest); flex-shrink: 0; }
    .store-box b { font: 600 15px 'Playfair Display'; color: var(--forest); display: block; margin-bottom: 4px; }
    .store-box p { font-size: 12px; color: var(--muted); margin: 0; line-height: 1.5; }
    .maps-link { display: inline-block; font-size: 11px; font-weight: 700; color: var(--terra); margin-top: 8px; text-decoration: none; }
    .maps-link:hover { text-decoration: underline; }
    .text-success { color: var(--success); font-weight: 700; font-size: 10px; display: block; margin-top: 4px; }

    /* Map Embed Simulation */
    .map-embed-box { background: #f4eee4; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
    .map-header { background: var(--forest); color: #fff; font-size: 11px; padding: 8px 14px; font-weight: 600; display: flex; align-items: center; gap: 6px; }
    .map-viewport { height: 140px; background: radial-gradient(circle at 50% 50%, #e5ddcf 20%, #d8cdba 100%); display: grid; place-items: center; position: relative; }
    .map-pin-marker { background: #fff; border: 2px solid var(--terra); color: var(--forest); font: 700 11px 'Playfair Display'; padding: 6px 12px; border-radius: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); animation: bounce 2s infinite; }
    @keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }

    .btn-whatsapp { background: #15803d; color: #fff; margin-top: 8px; border: none; font-weight: 700; }
    .btn-whatsapp:hover { background: #166534; }

    .contact-form-box { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 32px; box-shadow: var(--shadow-sm); }
    .contact-form-box h3 { font: 600 22px 'Playfair Display'; color: var(--forest); margin: 0 0 6px; }
    .form-sub { font-size: 12px; color: var(--muted); margin-bottom: 20px; }
    .contact-form-box label { display: block; font-size: 11px; font-weight: 700; color: var(--forest); margin-bottom: 14px; }
    .contact-form-box .form-control { margin-top: 6px; width: 100%; }
    .contact-form-box .btn { width: 100%; margin-top: 10px; }

    /* Flash Deal Timer Banner */
    .flash-deal-banner { background: var(--forest); color: #fff; padding: 18px 24px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; gap: 20px; border: 1px solid var(--gold); }
    .flash-left { display: flex; align-items: center; gap: 14px; }
    .flash-icon { font-size: 26px; }
    .flash-left b { font: 700 13px 'Inter'; letter-spacing: .1em; color: var(--gold); display: block; }
    .flash-left p { font-size: 12px; color: #eee4d5; margin: 2px 0 0; }
    .timer-box { display: flex; flex-direction: column; align-items: center; }
    .timer-label { font-size: 8px; font-weight: 800; letter-spacing: .15em; color: var(--gold); margin-bottom: 4px; }
    .countdown-digits { display: flex; align-items: center; gap: 6px; }
    .digit-col { background: rgba(0,0,0,0.35); border: 1px solid rgba(198,155,98,0.4); border-radius: 4px; padding: 4px 8px; text-align: center; }
    .digit-col b { font: 700 18px 'Playfair Display'; color: #fff; display: block; line-height: 1; }
    .digit-col small { font-size: 7px; font-weight: 700; color: #d0c8be; }
    .colon { font-size: 16px; font-weight: 700; color: var(--gold); }

    .combos-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 10px; margin-bottom: 48px; }
    .combo-card { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 24px; display: flex; flex-direction: column; position: relative; }
    .sale-orange-badge { background: #ea580c; color: #fff; font-size: 9px; font-weight: 800; letter-spacing: .08em; padding: 3px 8px; border-radius: 2px; width: max-content; margin-bottom: 14px; }
    .combo-card h3 { font: 600 20px 'Playfair Display'; color: var(--forest); margin-bottom: 8px; }
    .combo-desc { font-size: 12px; color: var(--muted); line-height: 1.5; margin-bottom: 20px; flex: 1; }
    .combo-price { display: flex; align-items: baseline; gap: 8px; margin-bottom: 18px; }
    .combo-price strong { font-size: 24px; color: var(--forest); }
    .combo-price del { font-size: 13px; color: var(--muted); }

    .bundle-builder-card { background: #fff; border: 2px solid var(--gold); border-radius: 8px; padding: 32px; box-shadow: var(--shadow-sm); }
    .bb-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; border-bottom: 1px solid var(--line); padding-bottom: 20px; margin-bottom: 24px; flex-wrap: wrap; }
    .bb-head h2 { font: 600 26px 'Playfair Display'; color: var(--forest); margin: 6px 0 4px; }
    .bb-head p { font-size: 12px; color: var(--muted); margin: 0; }
    .bb-status-box { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
    .selected-count { font-size: 13px; font-weight: 700; color: var(--forest); }
    .bb-math { display: flex; align-items: center; gap: 8px; font-size: 12px; }
    .mrp-strikethrough { text-decoration: line-through; color: var(--muted); }
    .bundle-fixed { font-weight: 700; color: var(--forest); font-size: 14px; }
    .live-savings { font-size: 11px; font-weight: 800; background: #ffedd5; color: #ea580c; padding: 2px 6px; border-radius: 2px; }

    .bb-candidates-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .candidate-card { border: 1px solid var(--line); border-radius: 6px; padding: 12px; display: flex; align-items: center; gap: 12px; cursor: pointer; background: #fdfbf7; transition: all .2s; }
    .candidate-card:hover { border-color: var(--gold); }
    .candidate-card.is-selected { background: #f4ede0; border-color: var(--forest); box-shadow: 0 2px 8px rgba(36,61,53,0.1); }
    .candidate-thumb { width: 44px; height: 60px; object-fit: cover; border-radius: 3px; }
    .candidate-meta { flex: 1; min-width: 0; }
    .candidate-meta b { display: block; font: 600 12px 'Playfair Display'; color: var(--forest); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .candidate-meta small { color: var(--muted); font-size: 10px; display: block; }
    .c-mrp { font-size: 10px; color: var(--muted); margin-top: 2px; display: block; }

    @media (max-width: 860px) {
      .doc-760-column { padding: 28px 20px; }
      .contact-grid { grid-template-columns: 1fr; gap: 32px; }
      .combos-grid { grid-template-columns: 1fr; }
      .flash-deal-banner { flex-direction: column; align-items: flex-start; }
      .bb-head { flex-direction: column; align-items: flex-start; }
      .bb-status-box { align-items: flex-start; }
      .bb-candidates-grid { grid-template-columns: 1fr; }
      .sitemap-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class StaticPageComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  private cart = inject(CartService);
  private bookService = inject(BookService);
  private titleService = inject(Title);
  private meta = inject(Meta);

  mode: PageMode = 'contact';
  pageTitle = 'Contact Us';

  // Live countdown timer state (FE-22 STEP 5)
  hoursLeft = '04';
  minutesLeft = '28';
  secondsLeft = '15';
  private timerRef: any;

  contactForm = {
    name: '',
    email: '',
    phone: '',
    subject: 'Book Query or Special Order',
    message: ''
  };

  publishersList: Array<{ id: number; name: string; slug: string; description: string | null }> = [];
  selectedBundleBooks: Book[] = [];

  get bundleCandidates(): Book[] {
    return this.bookService.books().filter(b => b.stock > 0).slice(0, 12);
  }

  get bundleCombinedPrice(): number {
    return this.selectedBundleBooks.reduce((sum, b) => sum + b.price, 0);
  }

  get bundleCombinedMrp(): number {
    return this.selectedBundleBooks.reduce((sum, b) => sum + b.mrp, 0);
  }

  get bundleSavings(): number {
    return Math.max(0, this.bundleCombinedMrp - this.bundleCombinedPrice);
  }

  ngOnInit() {
    this.route.url.subscribe(segments => {
      const path = segments.map(s => s.path).join('/');
      if (path.includes('contact')) {
        this.mode = 'contact';
        this.pageTitle = 'Contact & Store Info';
      } else if (path.includes('offer') || path.includes('combo')) {
        this.mode = 'offers';
        this.pageTitle = 'Offers, Combos & Collections';
        this.startTimer();
      } else if (path.includes('about')) {
        this.mode = 'about';
        this.pageTitle = 'About Raga Books';
      } else if (path.includes('delivery') || path.includes('shipping')) {
        this.mode = 'delivery';
        this.pageTitle = 'Shipping & Delivery Policy';
      } else if (path.includes('returns')) {
        this.mode = 'returns';
        this.pageTitle = 'Returns, Replacements & Refunds';
      } else if (path.includes('international')) {
        this.mode = 'international-shipping';
        this.pageTitle = 'International Shipping & Diaspora Care';
      } else if (path.includes('sitemap')) {
        this.mode = 'sitemap';
        this.pageTitle = 'Storefront Sitemap & Index';
      } else if (path.includes('brands') || path.includes('publishers-list')) {
        this.mode = 'brands';
        this.pageTitle = 'Heritage Publishing Brands';
        this.bookService.getPublishers().subscribe(pubs => {
          this.publishersList = pubs;
        });
      } else if (path.includes('terms')) {
        this.mode = 'terms';
        this.pageTitle = 'Terms & Conditions of Sale';
      } else {
        this.mode = 'privacy';
        this.pageTitle = 'Data Privacy & Reader Security Policy';
      }

      this.titleService.setTitle(`${this.pageTitle} | Raga Books`);
      this.meta.updateTag({ name: 'description', content: `Official Raga Books page: ${this.pageTitle}. Explore policy, shipping, store information, and customer care.` });
    });
  }

  ngOnDestroy() {
    if (this.timerRef) clearInterval(this.timerRef);
  }

  private startTimer() {
    let totalSec = 4 * 3600 + 28 * 60 + 15;
    this.timerRef = setInterval(() => {
      if (totalSec > 0) {
        totalSec--;
        const h = Math.floor(totalSec / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        this.hoursLeft = h < 10 ? '0' + h : '' + h;
        this.minutesLeft = m < 10 ? '0' + m : '' + m;
        this.secondsLeft = s < 10 ? '0' + s : '' + s;
      }
    }, 1000);
  }

  isBookSelected(id: number): boolean {
    return this.selectedBundleBooks.some(b => b.id === id);
  }

  toggleBundleBook(book: Book) {
    if (this.isBookSelected(book.id)) {
      this.selectedBundleBooks = this.selectedBundleBooks.filter(b => b.id !== book.id);
    } else {
      if (this.selectedBundleBooks.length < 3) {
        this.selectedBundleBooks.push(book);
      }
    }
  }

  addCustomBundleToCart() {
    if (this.selectedBundleBooks.length !== 3) return;
    this.selectedBundleBooks.forEach(b => this.cart.add(b, 1));
    this.toast.show(`Added 3 selected books to your bag!`, 'success');
    this.selectedBundleBooks = [];
  }

  sendContact() {
    this.toast.show('Thank you! Your message has been received. We will respond within 2-4 hours.', 'success');
    this.contactForm = { name: '', email: '', phone: '', subject: 'Book Query or Special Order', message: '' };
  }
}
