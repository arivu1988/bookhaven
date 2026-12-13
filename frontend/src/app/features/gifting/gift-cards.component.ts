import { Component, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-gift-cards',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, CurrencyPipe],
  template: `
<main class="container gift-cards-page">
  <!-- BREADCRUMB -->
  <div class="breadcrumb">
    <a routerLink="/">Home</a>
    <span class="sep">›</span>
    <span>Digital Literary Gift Cards</span>
  </div>

  <div class="gift-hero">
    <div class="eyebrow">FE-23 · FOR LITERARY GIFT BUYERS & DIASPORA</div>
    <h1 class="page-title">Give the joy of choosing a story.</h1>
    <p class="muted">Give someone the freedom to choose a book from Raga Books. Check the gift card terms before purchase.</p>
  </div>

  <div class="gift-grid">
    <!-- LEFT: INTERACTIVE LIVE GIFT CARD PREVIEW -->
    <div class="card-preview-col">
      <div class="digital-card" [class.theme-emerald]="selectedTheme === 'emerald'" [class.theme-maroon]="selectedTheme === 'maroon'" [class.theme-gold]="selectedTheme === 'gold'">
        <div class="card-glass-glow"></div>
        <div class="card-top">
          <div class="card-brand">
            <span class="card-glyph">ப</span>
            <span class="card-name">Raga Books</span>
          </div>
          <span class="card-badge">LITERARY GIFT VOUCHER</span>
        </div>

        <div class="card-value-display">
          <small>GIFT CARD VALUE</small>
          <h2>{{ selectedAmount | currency:'INR':'symbol':'1.0-0' }}</h2>
        </div>

        <div class="card-middle">
          <div class="recipient-display">
            <span>FOR:</span>
            <b>{{ form.recipientName || 'Dear Reader' }}</b>
          </div>
          <p class="card-message-preview">
            “{{ form.message || 'Happy reading! May these stories transport and inspire you.' }}”
          </p>
        </div>

        <div class="card-bottom">
          <div class="card-sender">
            <span>FROM:</span>
            <b>{{ form.senderName || 'A Thoughtful Friend' }}</b>
          </div>
          <div class="card-code-sim">BH-GIFT-****</div>
        </div>
      </div>

      <!-- CARD THEME PICKER -->
      <div class="theme-picker">
        <span>Select Card Styling:</span>
        <div class="theme-options">
          <button class="theme-btn gold" [class.active]="selectedTheme === 'gold'" (click)="selectedTheme = 'gold'">Royal Gold</button>
          <button class="theme-btn emerald" [class.active]="selectedTheme === 'emerald'" (click)="selectedTheme = 'emerald'">Forest Green</button>
          <button class="theme-btn maroon" [class.active]="selectedTheme === 'maroon'" (click)="selectedTheme = 'maroon'">Chola Terracotta</button>
        </div>
      </div>

      <!-- TRUST HIGHLIGHTS -->
      <div class="gift-perks">
        <div class="perk-item">
          <span class="p-icon">⚡</span>
          <div>
            <b>Instant Email Delivery</b>
            <small>Arrives in recipient’s inbox within 5 minutes or on your chosen date.</small>
          </div>
        </div>
        <div class="perk-item">
          <span class="p-icon">📅</span>
          <div>
            <b>Valid for 1 Full Year</b>
            <small>Usable for multiple split purchases until balance reaches ₹0.</small>
          </div>
        </div>
        <div class="perk-item">
          <span class="p-icon">🎁</span>
          <div>
            <b>Redeem at Checkout</b>
            <small>Enter the code in the Gift Card voucher field for instant deduction.</small>
          </div>
        </div>
      </div>
    </div>

    <!-- RIGHT: CONFIGURATION FORM -->
    <div class="gift-form-col">
      <div class="form-box">
        <h3>Customize Gift Card</h3>
        <p class="form-desc">Pick an amount and enter recipient details to send directly.</p>

        <!-- AMOUNT PRESETS -->
        <div class="amount-section">
          <label class="form-label">Select Amount *</label>
          <div class="amount-pills">
            @for (amt of presets; track amt) {
              <button
                type="button"
                class="amt-pill"
                [class.active]="selectedAmount === amt && !customMode"
                (click)="selectPreset(amt)">
                ₹{{ amt }}
              </button>
            }
            <button
              type="button"
              class="amt-pill"
              [class.active]="customMode"
              (click)="customMode = true">
              Custom Amount
            </button>
          </div>

          @if (customMode) {
            <div class="custom-amt-input">
              <span class="currency-prefix">₹</span>
              <input
                type="number"
                class="form-control"
                [(ngModel)]="customAmount"
                (input)="onCustomChange()"
                min="100"
                max="10000"
                placeholder="Enter amount between 100 and 10,000" />
            </div>
          }
        </div>

        <form (ngSubmit)="addToCart()">
          <div class="form-row">
            <label class="form-label">Recipient's Name *
              <input class="form-control" [(ngModel)]="form.recipientName" name="recipientName" required placeholder="e.g. Ananya Sundaram" />
            </label>
            <label class="form-label">Recipient's Email Address *
              <input class="form-control" type="email" [(ngModel)]="form.recipientEmail" name="recipientEmail" required placeholder="ananya@example.com" />
            </label>
          </div>

          <div class="form-row">
            <label class="form-label">Your Name (Sender) *
              <input class="form-control" [(ngModel)]="form.senderName" name="senderName" required placeholder="e.g. Srinivasan" />
            </label>
            <label class="form-label">Delivery Date
              <select class="form-control" [(ngModel)]="form.deliveryDate" name="deliveryDate">
                <option value="now">Send Immediately on Payment</option>
                <option value="scheduled">Schedule for Special Occasion (Next Day)</option>
              </select>
            </label>
          </div>

          <label class="form-label">Personal Greeting Message
            <textarea
              class="form-control"
              [(ngModel)]="form.message"
              name="message"
              rows="3"
              maxlength="200"
              placeholder="Write a sweet reading note or wish..."></textarea>
            <small class="char-count">{{ 200 - (form.message.length || 0) }} characters left</small>
          </label>

          <div class="gift-cta-wrap">
            <button class="btn btn-gold btn-add-gift" type="submit" [disabled]="!selectedAmount || !form.recipientName || !form.recipientEmail || !form.senderName">
              ADD GIFT CARD TO BAG — {{ selectedAmount | currency:'INR':'symbol':'1.0-0' }} 🛍
            </button>
            <button class="btn btn-outline" type="button" (click)="buyNow()">
              BUY NOW ⚡
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</main>
`,
  styles: [`
    .gift-cards-page { padding: 40px 0 75px; }
    .breadcrumb { font-size: 11px; color: var(--muted); margin-bottom: 24px; }
    .breadcrumb a { color: var(--forest); text-decoration: none; }
    .breadcrumb .sep { margin: 0 6px; }

    .gift-hero { margin-bottom: 36px; border-bottom: 1px solid var(--line); padding-bottom: 24px; }
    .page-title { font: 600 clamp(28px, 3.5vw, 42px) 'Playfair Display'; color: var(--forest); margin: 6px 0 10px; }

    .gift-grid { display: grid; grid-template-columns: 1fr 1.15fr; gap: 48px; align-items: flex-start; }

    /* ── Live Digital Gift Card Preview ── */
    .digital-card {
      width: 100%;
      aspect-ratio: 16/10;
      border-radius: 12px;
      padding: 24px 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      overflow: hidden;
      box-shadow: 0 16px 36px rgba(0,0,0,0.22);
      transition: all .3s ease;
      color: #fff;
    }
    .theme-gold {
      background: linear-gradient(135deg, #1f2c25 0%, #2f453a 50%, #15221b 100%);
      border: 2px solid #c69b62;
    }
    .theme-emerald {
      background: linear-gradient(135deg, #1b382b 0%, #295440 60%, #12271e 100%);
      border: 2px solid #52a27a;
    }
    .theme-maroon {
      background: linear-gradient(135deg, #451b1b 0%, #682626 60%, #2c1010 100%);
      border: 2px solid #df7b62;
    }
    .card-glass-glow {
      position: absolute;
      top: -50%;
      right: -20%;
      width: 300px;
      height: 300px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(198,155,98,0.25) 0%, transparent 70%);
      pointer-events: none;
    }
    .card-top { display: flex; justify-content: space-between; align-items: center; position: relative; z-index: 1; }
    .card-brand { display: flex; align-items: center; gap: 8px; }
    .card-glyph { font: 700 20px 'Noto Sans Tamil'; color: #c69b62; background: rgba(0,0,0,0.3); width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; border: 1px solid rgba(198,155,98,0.4); }
    .card-name { font: 600 18px 'Playfair Display'; letter-spacing: .08em; }
    .card-badge { font-size: 8px; font-weight: 800; letter-spacing: .14em; background: rgba(198,155,98,0.25); color: #e9cda7; padding: 4px 8px; border-radius: 2px; }

    .card-value-display { margin-top: 10px; position: relative; z-index: 1; }
    .card-value-display small { font-size: 9px; letter-spacing: .12em; color: #c69b62; font-weight: 700; display: block; }
    .card-value-display h2 { font: 700 36px 'Playfair Display'; margin: 2px 0 0; color: #fdfaf5; text-shadow: 0 2px 8px rgba(0,0,0,0.3); }

    .card-middle { position: relative; z-index: 1; margin: 8px 0; }
    .recipient-display span { font-size: 9px; letter-spacing: .1em; color: #c69b62; }
    .recipient-display b { font-size: 14px; margin-left: 6px; font-family: 'Playfair Display'; color: #fff; }
    .card-message-preview { font: italic 12px/1.5 'Playfair Display'; color: #ded6cb; margin: 6px 0 0; max-height: 48px; overflow: hidden; text-overflow: ellipsis; }

    .card-bottom { display: flex; justify-content: space-between; align-items: flex-end; position: relative; z-index: 1; border-top: 1px solid rgba(255,255,255,0.15); padding-top: 10px; }
    .card-sender span { font-size: 9px; letter-spacing: .1em; color: #c69b62; }
    .card-sender b { font-size: 12px; margin-left: 6px; }
    .card-code-sim { font-family: monospace; font-size: 11px; letter-spacing: .15em; color: rgba(255,255,255,0.7); background: rgba(0,0,0,0.25); padding: 2px 6px; border-radius: 3px; }

    .theme-picker { margin: 20px 0 28px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; font-size: 12px; font-weight: 600; color: var(--forest); }
    .theme-options { display: flex; gap: 8px; }
    .theme-btn { border: 1px solid var(--line); background: #fff; font-size: 11px; font-weight: 600; padding: 6px 12px; border-radius: 4px; cursor: pointer; transition: all .2s; }
    .theme-btn.active { background: var(--forest); color: #fff; border-color: var(--forest); }

    .gift-perks { display: flex; flex-direction: column; gap: 14px; background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 20px; }
    .perk-item { display: flex; gap: 14px; align-items: flex-start; }
    .p-icon { font-size: 20px; }
    .perk-item b { font-size: 12px; color: var(--forest); display: block; margin-bottom: 2px; }
    .perk-item small { font-size: 11px; color: var(--muted); line-height: 1.4; display: block; }

    /* ── Form Section ── */
    .form-box { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 32px; box-shadow: var(--shadow-sm); }
    .form-box h3 { font: 600 24px 'Playfair Display'; color: var(--forest); margin: 0 0 6px; }
    .form-desc { font-size: 12px; color: var(--muted); margin-bottom: 24px; }
    .amount-section { margin-bottom: 24px; border-bottom: 1px solid var(--line); padding-bottom: 20px; }
    .form-label { font-size: 11px; font-weight: 700; color: var(--forest); display: block; margin-bottom: 14px; }
    .amount-pills { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
    .amt-pill { border: 1px solid var(--line); background: #fdfaf5; font-size: 13px; font-weight: 700; color: var(--forest); padding: 10px 18px; border-radius: 4px; cursor: pointer; transition: all .2s; }
    .amt-pill:hover { border-color: var(--gold); }
    .amt-pill.active { background: var(--forest); color: #fff; border-color: var(--forest); }
    .custom-amt-input { display: flex; align-items: center; margin-top: 14px; position: relative; max-width: 280px; }
    .currency-prefix { position: absolute; left: 12px; font-weight: 700; color: var(--forest); }
    .custom-amt-input .form-control { padding-left: 28px; width: 100%; font-weight: 700; }

    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .form-box .form-control { margin-top: 6px; width: 100%; }
    .char-count { font-size: 10px; color: var(--muted); display: block; text-align: right; margin-top: 4px; }

    .gift-cta-wrap { display: flex; gap: 12px; margin-top: 24px; }
    .btn-add-gift { flex: 2; padding: 14px; font-weight: 700; letter-spacing: .06em; }
    .gift-cta-wrap .btn-outline { flex: 1; padding: 14px; }

    @media (max-width: 900px) {
      .gift-grid { grid-template-columns: 1fr; gap: 32px; }
      .form-row { grid-template-columns: 1fr; }
    }
  `]
})
export class GiftCardsComponent {
  private toast = inject(ToastService);

  presets = [250, 500, 1000, 2500, 5000];
  selectedAmount = 1000;
  customMode = false;
  customAmount: number | null = null;
  selectedTheme: 'gold' | 'emerald' | 'maroon' = 'gold';

  form = {
    recipientName: '',
    recipientEmail: '',
    senderName: '',
    deliveryDate: 'now',
    message: ''
  };

  selectPreset(amt: number) {
    this.selectedAmount = amt;
    this.customMode = false;
  }

  onCustomChange() {
    if (this.customAmount && this.customAmount >= 100) {
      this.selectedAmount = this.customAmount;
    }
  }

  addToCart() {
    this.toast.show('Digital gift cards are not yet enabled on the backend API.', 'info');
  }

  buyNow() {
    this.toast.show('Digital gift cards are not yet enabled on the backend API.', 'info');
  }
}
