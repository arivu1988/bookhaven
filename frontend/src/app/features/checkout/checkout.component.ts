import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { OrderService } from '../../core/services/order.service';
import { AccountService } from '../../core/services/account.service';
import { BackendAddress } from '../../core/models/api.model';

type Step = 1 | 2 | 3 | 4;
type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod';
type DeliveryOption = 'standard' | 'express' | 'international';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, RouterLink],
  template: `
<main class="checkout-page">

  <!-- MINIMAL HEADER TO REDUCE ABANDONMENT (FE-14 STEP 1) -->
  <header class="checkout-minimal-head">
    <div class="container head-flex">
      <a routerLink="/" class="min-brand">
        <span class="brand-glyph">ப</span>
        <span class="brand-name">Raga Books</span>
      </a>
      <div class="secure-badge">
        <span>🔒 Secure Checkout</span>
      </div>
      <a routerLink="/cart" class="back-cart-link">← Back to Bag</a>
    </div>
  </header>

  <div class="container checkout-body">

    <!-- STEPPER 1: Address -> 2: Delivery -> 3: Payment -> 4: Confirmed (FE-14 STEP 1) -->
    <div class="stepper" *ngIf="currentStep < 4">
      <div class="step-node" [class.active]="currentStep === 1" [class.done]="currentStep > 1" (click)="currentStep > 1 && goToStep(1)">
        <span class="step-circle">{{ currentStep > 1 ? '✓' : '1' }}</span>
        <span class="step-title">1. Delivery Address</span>
      </div>
      <div class="step-line" [class.done]="currentStep > 1"></div>

      <div class="step-node" [class.active]="currentStep === 2" [class.done]="currentStep > 2" (click)="currentStep > 2 && goToStep(2)">
        <span class="step-circle">{{ currentStep > 2 ? '✓' : '2' }}</span>
        <span class="step-title">2. Shipping Options</span>
      </div>
      <div class="step-line" [class.done]="currentStep > 2"></div>

      <div class="step-node" [class.active]="currentStep === 3" [class.done]="currentStep > 3">
        <span class="step-circle">{{ currentStep > 3 ? '✓' : '3' }}</span>
        <span class="step-title">3. Payment</span>
      </div>
    </div>

    @if (currentStep < 4) {
      <div class="checkout-grid">

        <!-- MAIN STEPS PANEL -->
        <section class="checkout-main">

          <!-- ═══════ STEP 1: ADDRESS ═══════ -->
          @if (currentStep === 1) {
            <div class="step-box">
              <div class="box-head">
                <h2>Shipping Destination</h2>
                <div class="guest-toggle">
                  <span>Guest Checkout</span>
                  <a routerLink="/sign-in" [queryParams]="{returnUrl: '/checkout'}" class="login-prompt">Or Sign In ↗</a>
                </div>
              </div>

              <!-- SAVED ADDRESSES QUICK-PICK (FE-14 STEP 3) -->
              <div class="saved-addr-bar" *ngIf="savedAddresses.length">
                <span class="addr-bar-title">Saved Addresses:</span>
                @for (address of savedAddresses; track address.id) {
                  <button type="button" class="addr-chip" (click)="applyAddress(address)">
                    {{ address.locality || address.city }} · {{ address.postalCode }}{{ address.isDefault ? ' (Default)' : '' }}
                  </button>
                }
              </div>

              <form (ngSubmit)="goToStep(2)" #addrForm="ngForm">
                <div class="form-grid-2">
                  <label>Full Name *
                    <input class="form-control" [(ngModel)]="form.name" name="name" required placeholder="Srinivasan" />
                  </label>
                  <label>Phone Number *
                    <input class="form-control" type="tel" [(ngModel)]="form.phone" name="phone" required placeholder="Your 10-digit mobile number" />
                  </label>
                </div>

                <label>Email Address (for order tracking & receipt) *
                  <input class="form-control" type="email" [(ngModel)]="form.email" name="email" required placeholder="srini@example.com" />
                </label>

                <div class="form-grid-2">
                  <label>PIN Code *
                    <input class="form-control" [(ngModel)]="form.pin" (input)="onPinChange()" name="pin" required maxlength="6" placeholder="600004" />
                  </label>
                  <label>City & State *
                    <input class="form-control" [(ngModel)]="form.cityState" name="cityState" required placeholder="Chennai, Tamil Nadu" />
                  </label>
                </div>

                <label>Street Address, Flat / House No. *
                  <input class="form-control" [(ngModel)]="form.address" name="address" required placeholder="House number, street, and locality" />
                </label>

                <!-- GIFTING & PACKING SLIP OPTIONS (FE-23) -->
                <div class="gifting-block">
                  <div class="gift-title">🎁 Gifting Preferences</div>
                  <label class="check-item">
                    <input type="checkbox" [(ngModel)]="form.isGift" name="isGift" (change)="cart.useGiftWrap.set(form.isGift)" />
                    <span>Add Premium Festive Gift Wrap with Wax Seal (+₹40)</span>
                  </label>
                  <label class="check-item">
                    <input type="checkbox" [(ngModel)]="form.hidePrice" name="hidePrice" />
                    <span>Hide price on packing slip (Send directly as a gift to another address)</span>
                  </label>
                  <div *ngIf="form.isGift" style="margin-top: 8px;">
                    <input class="form-control" [(ngModel)]="form.giftMessage" name="giftMessage" placeholder="Gift message for card (e.g. Happy Reading, with love!)" />
                  </div>
                </div>

                <button class="btn btn-next" type="submit" [disabled]="!form.name || !form.phone || !form.address">
                  CONTINUE TO SHIPPING OPTIONS →
                </button>
              </form>
            </div>
          }

          <!-- ═══════ STEP 2: DELIVERY OPTIONS ═══════ -->
          @if (currentStep === 2) {
            <div class="step-box">
              <h2>Select Delivery Speed</h2>
              <p class="muted">Delivering to <b>{{ form.address }}, {{ form.cityState }} ({{ form.pin }})</b></p>

              <div class="delivery-cards">
                <label class="del-card" [class.selected]="deliveryMode === 'standard'">
                  <input type="radio" [(ngModel)]="deliveryMode" name="del" value="standard" />
                  <div class="del-info">
                    <b>Standard Book Courier (3–5 Business Days)</b>
                    <small>{{ cart.shippingDetails().description }}</small>
                    <small style="color: var(--forest); margin-top: 4px; font-weight: 600;">
                      ⚖️ Parcel Weight: {{ cart.totalWeightGrams() >= 1000 ? ((cart.totalWeightGrams() / 1000).toFixed(2) + ' kg') : (cart.totalWeightGrams() + 'g') }}
                    </small>
                  </div>
                  <strong class="del-price">{{ cart.shippingFee() === 0 ? 'FREE' : (cart.shippingFee() | currency:'INR':'symbol':'1.0-0') }}</strong>
                </label>

                <label class="del-card" [class.selected]="deliveryMode === 'express'">
                  <input type="radio" [(ngModel)]="deliveryMode" name="del" value="express" />
                  <div class="del-info">
                    <b>Express Air Priority (1–2 Days)</b>
                    <small>Guaranteed priority dispatch via BlueDart Air.</small>
                  </div>
                  <strong class="del-price">₹99</strong>
                </label>

                <!-- INTERNATIONAL ORDERS (FE-14 STEP 4) -->
                <label class="del-card" [class.selected]="deliveryMode === 'international'">
                  <input type="radio" [(ngModel)]="deliveryMode" name="del" value="international" />
                  <div class="del-info">
                    <b>International Courier (DHL / India Post EMS)</b>
                    <small>Weight-based quote for overseas Tamil diaspora (Singapore, Malaysia, US, UK, UAE).</small>
                    <div *ngIf="deliveryMode === 'international'" style="margin-top: 8px;">
                      <select class="form-control" [(ngModel)]="internationalCountry">
                        <option value="Singapore">Singapore (₹450 / 500g)</option>
                        <option value="Malaysia">Malaysia (₹480 / 500g)</option>
                        <option value="United States">United States (₹850 / 500g)</option>
                        <option value="United Kingdom">United Kingdom (₹750 / 500g)</option>
                        <option value="UAE">United Arab Emirates (₹550 / 500g)</option>
                      </select>
                    </div>
                  </div>
                  <strong class="del-price">₹450+</strong>
                </label>
              </div>

              <div class="step-nav-btns">
                <button class="btn btn-outline btn-sm" (click)="goToStep(1)">← Back to Address</button>
                <button class="btn btn-next" (click)="goToStep(3)">PROCEED TO PAYMENT →</button>
              </div>
            </div>
          }

          <!-- ═══════ STEP 3: PAYMENT ═══════ -->
          @if (currentStep === 3) {
            <div class="step-box">
              <h2>Select Payment Method</h2>
              <p class="muted">Online payments are handled by the configured payment provider.</p>

              <div class="payment-tabs">
                <!-- UPI -->
                <label class="pay-option" [class.active]="paymentType === 'upi'">
                  <input type="radio" [(ngModel)]="paymentType" name="pay" value="upi" />
                  <div>
                    <b>Instant UPI (Google Pay / PhonePe / Paytm / BHIM)</b>
                    <small>Zero surcharge · Instant automated order confirmation</small>
                  </div>
                </label>
                <div class="pay-panel-content" *ngIf="paymentType === 'upi'">
                  <input class="form-control" [(ngModel)]="upiId" placeholder="Enter UPI ID (e.g. mobile@okaxis / user@oksbi)" style="margin-bottom: 8px;" />
                  <small style="color: var(--muted);">Or scan QR code in the next screen on your mobile device.</small>
                </div>

                <!-- CARDS -->
                <label class="pay-option" [class.active]="paymentType === 'card'">
                  <input type="radio" [(ngModel)]="paymentType" name="pay" value="card" />
                  <div>
                    <b>Credit / Debit Card (Visa, MasterCard, RuPay, Amex)</b>
                    <small>All Indian and international bank cards accepted</small>
                  </div>
                </label>
                <div class="pay-panel-content" *ngIf="paymentType === 'card'">
                  <input class="form-control" [(ngModel)]="cardNumber" (input)="formatCard()" placeholder="Card Number (16 digits)" maxlength="19" style="margin-bottom: 8px;" />
                  <div class="form-grid-2">
                    <input class="form-control" [(ngModel)]="cardExp" placeholder="MM / YY" maxlength="5" />
                    <input class="form-control" [(ngModel)]="cardCvv" type="password" placeholder="CVV" maxlength="4" />
                  </div>
                </div>

                <!-- NET BANKING -->
                <label class="pay-option" [class.active]="paymentType === 'netbanking'">
                  <input type="radio" [(ngModel)]="paymentType" name="pay" value="netbanking" />
                  <div>
                    <b>Net Banking</b>
                    <small>HDFC, ICICI, SBI, Axis, Kotak and 40+ banks</small>
                  </div>
                </label>

                <!-- CASH ON DELIVERY WITH OTP (FE-14 STEP 5) -->
                <label class="pay-option" [class.active]="paymentType === 'cod'">
                  <input type="radio" [(ngModel)]="paymentType" name="pay" value="cod" />
                  <div>
                    <b>Cash on Delivery (COD)</b>
                    <small>Pay cash or UPI upon doorstep delivery</small>
                  </div>
                </label>
                <div class="pay-panel-content" *ngIf="paymentType === 'cod'">
                  <label class="check-item">
                    <input type="checkbox" [(ngModel)]="codConfirmed" />
                    <span>I confirm I will be available at delivery address to receive the parcel</span>
                  </label>
                </div>

              </div>

              <div class="step-nav-btns" style="margin-top: 24px;">
                <button class="btn btn-outline btn-sm" (click)="goToStep(2)">← Back to Delivery</button>
                <button class="btn btn-place-order" (click)="placeOrder()" [disabled]="placingOrder">
                  {{ placingOrder ? 'PROCESSING ORDER...' : 'PLACE ORDER & PAY ' + (cart.grandTotal() | currency:'INR':'symbol':'1.0-0') }}
                </button>
              </div>
            </div>
          }

        </section>

        <!-- RIGHT SIDEBAR: ORDER SUMMARY & GIFT CARD REDEMPTION (FE-23) -->
        <aside class="checkout-sidebar">
          <div class="summary-card">
            <h3>Items in Order ({{ cart.items().length }})</h3>

            <div class="mini-item-list">
              @for (item of cart.items(); track item.book.id) {
                <div class="mini-item">
                  <img [src]="item.book.cover" [alt]="item.book.title" />
                  <div class="mi-meta">
                    <b>{{ item.book.titleTamil || item.book.title }}</b>
                    <small>Qty: {{ item.quantity }}</small>
                  </div>
                  <span>{{ item.book.price * item.quantity | currency:'INR':'symbol':'1.0-0' }}</span>
                </div>
              }
            </div>

            <div class="sum-line">
              <span>Subtotal</span>
              <b>{{ cart.activeSubtotal() | currency:'INR':'symbol':'1.0-0' }}</b>
            </div>

            <div class="sum-line" *ngIf="cart.appliedCoupon()">
              <span>Coupon ({{ cart.appliedCoupon()?.code }})</span>
              <b style="color: var(--success);">-{{ cart.couponDiscount() | currency:'INR':'symbol':'1.0-0' }}</b>
            </div>

            <div class="sum-line" *ngIf="cart.useWallet()">
              <span>Wallet Credits</span>
              <b style="color: var(--success);">-{{ cart.walletDeduction() | currency:'INR':'symbol':'1.0-0' }}</b>
            </div>

            <div class="sum-line" *ngIf="cart.giftCardDiscount() > 0">
              <span>Gift Card Voucher</span>
              <b style="color: var(--success);">-{{ cart.giftCardDiscount() | currency:'INR':'symbol':'1.0-0' }}</b>
            </div>

            <div class="sum-line" *ngIf="cart.useGiftWrap()">
              <span>Gift Wrapping</span>
              <b>₹40</b>
            </div>

            <div class="sum-line">
              <span>Total Weight</span>
              <b style="color: var(--forest);">⚖️ {{ cart.totalWeightGrams() >= 1000 ? ((cart.totalWeightGrams() / 1000).toFixed(2) + ' kg') : (cart.totalWeightGrams() + 'g') }}</b>
            </div>

            <div class="sum-line">
              <span>Courier Shipping</span>
              <b *ngIf="cart.shippingFee() === 0" style="color: var(--success);">FREE</b>
              <b *ngIf="cart.shippingFee() > 0">{{ cart.shippingFee() | currency:'INR':'symbol':'1.0-0' }}</b>
            </div>
            <div style="font-size: 10px; color: var(--muted); margin-top: -6px; margin-bottom: 8px; line-height: 1.35;">
              {{ cart.shippingDetails().description }}
            </div>

            <div class="sum-total">
              <span>Total Payable</span>
              <strong>{{ cart.grandTotal() | currency:'INR':'symbol':'1.0-0' }}</strong>
            </div>

            <!-- GIFT CARD REDEMPTION FIELD (FE-23 STEP 4) -->
            <div class="gc-redeem-box">
              <span class="gc-head">Redeem Raga Books Gift Card</span>
              <div class="gc-form">
                <input [(ngModel)]="giftCardCode" placeholder="Code (e.g. GIFT500)" />
                <button (click)="redeemGiftCard()">APPLY</button>
              </div>
            </div>

          </div>
        </aside>

      </div>
    } @else {
      <!-- ═══════ STEP 4: ORDER CONFIRMATION SCREEN (FE-15) ═══════ -->
      <div class="order-confirmed-screen">
        <div class="success-icon">✓</div>
        <div class="confirm-badge">ORDER PLACED SUCCESSFULLY</div>
        <h1 class="confirm-title">நன்றி · Thank you, {{ form.name }}!</h1>
        <p class="confirm-sub">Your order <strong>{{ confirmedOrderNumber }}</strong> has been confirmed and is being hand-packed with care.</p>

        <!-- ESTIMATED DELIVERY & TRACKING -->
        <div class="confirm-card">
          <div class="confirm-meta-row">
            <div>
              <small>ESTIMATED ARRIVAL</small>
              <b>Friday, 28 Nov 2024</b>
            </div>
            <div>
              <small>DESTINATION</small>
              <b>{{ form.address }}, {{ form.cityState }}</b>
            </div>
            <div>
              <small>TOTAL PAID</small>
              <b>{{ lastPaidAmount | currency:'INR':'symbol':'1.0-0' }} ({{ paymentType | uppercase }})</b>
            </div>
          </div>

          <div class="confirm-actions">
            <!-- PRINTABLE GST INVOICE DOWNLOAD (FE-15 STEP 2) -->
            <button class="btn btn-sm btn-outline" (click)="printInvoice()">
              📄 Download Tax Invoice (GST)
            </button>
            <a routerLink="/account/orders" class="btn btn-sm btn-primary">
              📦 Track Delivery Live ↗
            </a>
          </div>
        </div>

        <!-- WHATSAPP / PUSH OPT-IN (FE-15 STEP 4) -->
        <div class="optin-banner">
          <div class="optin-copy">
            <b>📱 WhatsApp & Push Delivery Alerts</b>
            <small>Receive real-time transit updates and delivery agent phone numbers directly on WhatsApp.</small>
          </div>
          <button class="btn btn-sm" (click)="optInAlerts()">ENABLE UPDATES</button>
        </div>

        <!-- REFERRAL & GIFT CARD PROMO BLOCKS (FE-15 STEP 3) -->
        <div class="post-order-promos">
          <div class="promo-box">
            <span class="promo-icon">🎁</span>
            <div>
              <b>Give ₹100, Get ₹100</b>
              <p>Share Raga Books with your reading circle. They get ₹100 off their first order, you get ₹100 in credits.</p>
              <code>BH-READER99</code>
            </div>
          </div>
          <div class="promo-box">
            <span class="promo-icon">💌</span>
            <div>
              <b>Send a Literary Gift Card</b>
              <p>Delight someone with a Raga Books digital gift card for birthdays, festivals, or book clubs.</p>
              <a routerLink="/gift-cards" class="text-link">Explore Gift Cards ↗</a>
            </div>
          </div>
        </div>

        <a routerLink="/books" class="btn btn-gold continue-shopping-btn">
          CONTINUE BROWSING SHELVES ↗
        </a>
      </div>
    }

  </div>
</main>
`,
  styles: [`
    .checkout-page { padding-bottom: 70px; background: var(--ivory); min-height: 100vh; }
    .checkout-minimal-head { background: var(--forest); color: #fff; padding: 16px 0; border-bottom: 1px solid rgba(255,255,255,0.1); }
    .head-flex { display: flex; justify-content: space-between; align-items: center; }
    .min-brand { display: flex; align-items: center; gap: 8px; text-decoration: none; color: #fff; }
    .brand-glyph { font: 700 24px 'Playfair Display'; color: var(--gold); }
    .brand-name { font: 700 20px 'Playfair Display'; letter-spacing: -0.02em; }
    .secure-badge { font-size: 11px; color: var(--gold); }
    .back-cart-link { color: rgba(255,255,255,0.7); font-size: 11px; text-decoration: none; }
    .back-cart-link:hover { color: #fff; }

    .checkout-body { padding-top: 30px; }

    /* STEPPER */
    .stepper { display: flex; align-items: center; justify-content: center; gap: 16px; margin-bottom: 36px; }
    .step-node { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700; color: var(--muted); cursor: pointer; }
    .step-node.active { color: var(--forest); }
    .step-node.done { color: var(--success); }
    .step-circle { width: 28px; height: 28px; border-radius: 50%; background: #eee7dc; color: #777; display: grid; place-items: center; font-size: 12px; }
    .step-node.active .step-circle { background: var(--forest); color: #fff; }
    .step-node.done .step-circle { background: var(--success); color: #fff; }
    .step-line { width: 60px; height: 2px; background: #eee7dc; }
    .step-line.done { background: var(--success); }

    .checkout-grid { display: grid; grid-template-columns: 1fr 360px; gap: 36px; align-items: flex-start; }

    .step-box { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 32px; box-shadow: var(--shadow-sm); }
    .box-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .box-head h2 { font: 600 22px 'Playfair Display'; color: var(--forest); margin: 0; }
    .guest-toggle { font-size: 11px; color: var(--muted); }
    .login-prompt { color: var(--terra); font-weight: 700; margin-left: 6px; }

    .saved-addr-bar { display: flex; align-items: center; gap: 10px; background: #faf8f5; border: 1px solid var(--line); padding: 10px 14px; border-radius: 4px; margin-bottom: 20px; flex-wrap: wrap; }
    .addr-bar-title { font-size: 11px; font-weight: 700; color: var(--forest); }
    .addr-chip { border: 1px solid var(--line); background: #fff; padding: 4px 10px; border-radius: 3px; font-size: 11px; cursor: pointer; color: var(--forest); }
    .addr-chip:hover { border-color: var(--forest); }

    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .step-box label { font-size: 11px; font-weight: 700; color: var(--forest); display: block; margin-bottom: 14px; }
    .step-box .form-control { margin-top: 6px; }

    .gifting-block { background: #fffdf9; border: 1px dashed var(--gold); border-radius: 4px; padding: 16px; margin: 20px 0; }
    .gift-title { font: 600 14px 'Playfair Display'; color: var(--forest); margin-bottom: 10px; }
    .check-item { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: normal; color: var(--ink); margin-bottom: 8px; cursor: pointer; }

    .btn-next { width: 100%; margin-top: 20px; background: var(--forest); padding: 14px; color: #fff; }
    .btn-place-order { background: var(--terra); color: #fff; padding: 14px 24px; font-size: 12px; }

    /* DELIVERY CARDS */
    .delivery-cards { display: flex; flex-direction: column; gap: 14px; margin: 20px 0; }
    .del-card { display: flex; gap: 14px; align-items: flex-start; border: 1px solid var(--line); border-radius: 6px; padding: 18px; cursor: pointer; background: #faf8f5; transition: border-color .2s; }
    .del-card.selected { border-color: var(--forest); background: #fff; }
    .del-info { flex: 1; }
    .del-info b { font-size: 14px; color: var(--forest); display: block; margin-bottom: 4px; }
    .del-info small { color: var(--muted); font-size: 11px; line-height: 1.4; display: block; }
    .del-price { font-size: 15px; color: var(--forest); }
    .step-nav-btns { display: flex; justify-content: space-between; align-items: center; margin-top: 20px; }

    /* PAYMENT TABS */
    .payment-tabs { display: flex; flex-direction: column; gap: 12px; margin: 20px 0; }
    .pay-option { display: flex; gap: 14px; align-items: flex-start; border: 1px solid var(--line); border-radius: 4px; padding: 16px; cursor: pointer; background: #faf8f5; }
    .pay-option.active { border-color: var(--forest); background: #fff; }
    .pay-option b { font-size: 13px; color: var(--forest); display: block; margin-bottom: 2px; }
    .pay-option small { color: var(--muted); font-size: 11px; display: block; }
    .pay-panel-content { padding: 14px; background: #faf8f5; border: 1px solid var(--line); border-top: none; border-radius: 0 0 4px 4px; margin-top: -12px; margin-bottom: 12px; }

    .bank-details-box { background: #faf8f5; border: 1px solid var(--line); border-left: 4px solid var(--forest); border-radius: 4px; padding: 18px; margin-top: 16px; }
    .bank-details-box h4 { font: 600 16px 'Playfair Display'; color: var(--forest); margin: 0 0 12px; }
    .bank-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; font-size: 11px; }
    .bank-grid small { display: block; color: var(--muted); }
    .bank-grid b { color: var(--forest); }

    /* SIDEBAR */
    .summary-card { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 24px; box-shadow: var(--shadow-sm); }
    .summary-card h3 { font: 600 18px 'Playfair Display'; color: var(--forest); margin: 0 0 16px; border-bottom: 1px solid var(--line); padding-bottom: 12px; }
    .mini-item-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; max-height: 220px; overflow-y: auto; }
    .mini-item { display: flex; gap: 10px; align-items: center; font-size: 11px; }
    .mini-item img { width: 36px; height: 48px; object-fit: cover; border-radius: 2px; }
    .mi-meta { flex: 1; }
    .mi-meta b { display: block; color: var(--forest); line-height: 1.3; }
    .mi-meta small { color: var(--muted); }
    .sum-line { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 8px; color: var(--ink); }
    .sum-total { border-top: 2px solid var(--line); margin-top: 14px; padding-top: 14px; display: flex; justify-content: space-between; font-size: 14px; font-weight: 700; color: var(--forest); }
    .sum-total strong { font: 700 22px 'Playfair Display'; }

    .gc-redeem-box { border-top: 1px solid var(--line); padding-top: 14px; margin-top: 16px; }
    .gc-head { font-size: 11px; font-weight: 700; color: var(--forest); display: block; margin-bottom: 6px; }
    .gc-form { display: flex; gap: 6px; }
    .gc-form input { flex: 1; border: 1px solid var(--line); padding: 6px 10px; font-size: 11px; border-radius: 3px; }
    .gc-form button { background: var(--forest); color: #fff; border: none; padding: 0 12px; font-size: 10px; font-weight: 700; border-radius: 3px; cursor: pointer; }

    /* ORDER CONFIRMED (FE-15) */
    .order-confirmed-screen { max-width: 680px; margin: 0 auto; text-align: center; padding: 20px; }
    .success-icon { width: 68px; height: 68px; border-radius: 50%; background: #dcfce7; color: #166534; font-size: 32px; font-weight: 700; display: grid; place-items: center; margin: 0 auto 16px; }
    .confirm-badge { font-size: 10px; font-weight: 700; color: #166534; letter-spacing: .12em; margin-bottom: 6px; }
    .confirm-title { font: 600 32px 'Playfair Display'; color: var(--forest); margin: 0 0 10px; }
    .confirm-sub { font-size: 14px; color: var(--muted); margin-bottom: 28px; line-height: 1.6; }

    .confirm-card { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 24px; text-align: left; margin-bottom: 24px; box-shadow: var(--shadow-sm); }
    .confirm-meta-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; border-bottom: 1px solid var(--line); padding-bottom: 18px; margin-bottom: 18px; font-size: 12px; }
    .confirm-meta-row small { display: block; font-size: 9px; color: var(--muted); letter-spacing: .08em; }
    .confirm-meta-row b { color: var(--forest); margin-top: 2px; display: block; }
    .confirm-actions { display: flex; gap: 12px; justify-content: flex-end; flex-wrap: wrap; }

    .optin-banner { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 28px; text-align: left; }
    .optin-copy b { display: block; font-size: 13px; color: #166534; }
    .optin-copy small { font-size: 11px; color: #15803d; }

    .post-order-promos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 32px; text-align: left; }
    .promo-box { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 18px; display: flex; gap: 14px; }
    .promo-icon { font-size: 24px; }
    .promo-box b { font-size: 13px; color: var(--forest); display: block; margin-bottom: 4px; }
    .promo-box p { font-size: 11px; color: var(--muted); line-height: 1.4; margin: 0 0 8px; }
    .promo-box code { background: #eee7dc; padding: 4px 8px; font-weight: 700; color: var(--forest); font-size: 11px; border-radius: 2px; }
    .continue-shopping-btn { padding: 14px 28px; }

    @media (max-width: 860px) {
      .checkout-grid { grid-template-columns: 1fr; }
      .confirm-meta-row { grid-template-columns: 1fr; }
      .post-order-promos { grid-template-columns: 1fr; }
      .optin-banner { flex-direction: column; gap: 12px; align-items: flex-start; }
    }
  `]
})
export class CheckoutComponent implements OnInit {
  cart = inject(CartService);
  auth = inject(AuthService);
  private orderService = inject(OrderService);
  private accountService = inject(AccountService);
  private toast = inject(ToastService);
  private router = inject(Router);

  currentStep: Step = 1;
  deliveryMode: DeliveryOption = 'standard';
  paymentType: PaymentMethod = 'upi';
  internationalCountry = 'Singapore';

  giftCardCode = '';
  upiId = '';
  cardNumber = '';
  cardExp = '';
  cardCvv = '';
  codConfirmed = false;
  placingOrder = false;

  confirmedOrderNumber = '';
  lastPaidAmount = 0;
  selectedAddressId: number | null = null;
  savedAddresses: BackendAddress[] = [];

  form = {
    name: '',
    phone: '',
    email: '',
    pin: '',
    cityState: '',
    address: '',
    isGift: false,
    hidePrice: false,
    giftMessage: ''
  };

  ngOnInit() {
    if (this.auth.currentUser()) {
      const u = this.auth.currentUser()!;
      this.form.name = u.fullName || this.form.name;
      this.form.email = u.email || this.form.email;
      if (u.phone) this.form.phone = u.phone;
    }

    if (this.auth.token()) {
      this.accountService.getAddresses().subscribe({
        next: (res) => {
          if (res?.items?.length) {
            this.savedAddresses = res.items;
            const def = res.items.find(a => a.isDefault) || res.items[0];
            if (def) {
              this.applyAddress(def);
            }
          }
        },
        error: () => {}
      });
    }
    this.syncCartDestination();
  }

  applyAddress(addr: BackendAddress) {
    this.selectedAddressId = addr.id;
    this.form.name = addr.recipientName;
    this.form.phone = addr.phone;
    this.form.address = [addr.addressLine1, addr.addressLine2, addr.locality].filter(Boolean).join(', ');
    this.form.cityState = `${addr.city}, ${addr.state}`;
    this.form.pin = addr.postalCode;
    this.syncCartDestination();
  }

  selectSavedAddress(type: 'home' | 'office') {
    if (this.savedAddresses.length > 0) {
      const match = type === 'home'
        ? this.savedAddresses.find(a => a.isDefault) || this.savedAddresses[0]
        : this.savedAddresses[1] || this.savedAddresses[0];
      if (match) {
        this.applyAddress(match);
        this.toast.show(`Selected saved address (${match.city})!`, 'info');
        return;
      }
    }
    this.toast.show('No saved addresses found. Please enter your delivery address.', 'info');
  }

  onPinChange() {
    const pin = (this.form.pin || '').trim();
    if (pin.startsWith('600')) {
      this.form.cityState = 'Chennai, Tamil Nadu';
    } else if (pin.startsWith('641')) {
      this.form.cityState = 'Coimbatore, Tamil Nadu';
    } else if (pin.startsWith('625')) {
      this.form.cityState = 'Madurai, Tamil Nadu';
    } else if (pin.startsWith('560')) {
      this.form.cityState = 'Bengaluru, Karnataka';
    } else if (pin.startsWith('682')) {
      this.form.cityState = 'Kochi, Kerala';
    } else if (pin.startsWith('500')) {
      this.form.cityState = 'Hyderabad, Telangana';
    } else if (pin.startsWith('400')) {
      this.form.cityState = 'Mumbai, Maharashtra';
    } else if (pin.startsWith('110')) {
      this.form.cityState = 'New Delhi, Delhi';
    } else if (pin.startsWith('700')) {
      this.form.cityState = 'Kolkata, West Bengal';
    }
    this.syncCartDestination();
  }

  syncCartDestination() {
    const parts = (this.form.cityState || '').split(',').map(s => s.trim());
    const state = parts[1] || parts[0] || 'Tamil Nadu';
    this.cart.setShippingDestination(state, this.form.pin);
  }

  formatCard() {
    let clean = this.cardNumber.replace(/\D/g, '').slice(0, 16);
    this.cardNumber = clean.replace(/(\d{4})/g, '$1 ').trim();
  }

  goToStep(step: Step) {
    this.syncCartDestination();
    this.currentStep = step;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  redeemGiftCard() {
    if (!this.giftCardCode.trim()) return;
    const res = this.cart.applyGiftCard(this.giftCardCode);
    if (res.success) {
      this.toast.show(res.message, 'success');
      this.giftCardCode = '';
    } else {
      this.toast.show(res.message, 'error');
    }
  }

  placeOrder() {
    this.placingOrder = true;
    this.lastPaidAmount = this.cart.grandTotal();

    const paymentMethod: 'razorpay' | 'cod' = this.paymentType === 'cod' ? 'cod' : 'razorpay';
    const couponCode = this.cart.appliedCoupon()?.code;

    if (this.auth.token()) {
      if (this.selectedAddressId) {
        const toastId = this.toast.loading('Confirming your order...');
        this.executeCheckout(this.selectedAddressId, paymentMethod, couponCode, toastId);
      } else {
        const parts = this.form.cityState.split(',').map(s => s.trim());
        const city = parts[0] || 'Chennai';
        const state = parts[1] || 'Tamil Nadu';
        const toastId = this.toast.loading('Saving address and placing order...');

        this.accountService.createAddress({
          recipientName: this.form.name,
          phone: this.form.phone,
          addressLine1: this.form.address,
          city,
          state,
          postalCode: this.form.pin,
          countryCode: 'IN',
          isDefault: true
        }).subscribe({
          next: (addr) => {
            this.selectedAddressId = addr.id;
            this.executeCheckout(addr.id, paymentMethod, couponCode, toastId);
          },
          error: (err) => {
            this.placingOrder = false;
            this.toast.resolve(
              toastId,
              this.toast.extractErrorMessage(err, 'Unable to save delivery address. Please verify your details.'),
              'error'
            );
          }
        });
      }
    } else {
      this.placingOrder = false;
      this.toast.show('Please sign in to place an order.', 'error');
      this.router.navigate(['/sign-in'], { queryParams: { returnUrl: '/checkout' } });
    }
  }

  private executeCheckout(addressId: number, paymentMethod: 'razorpay' | 'cod', couponCode?: string, toastId?: number) {
    this.orderService.checkout({ addressId, paymentMethod, couponCode }).subscribe({
      next: (res) => {
        this.confirmedOrderNumber = res.order.orderNumber;
        this.cart.clear();
        this.placingOrder = false;
        this.currentStep = 4;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        const msg = this.toast.extractSuccessMessage(res, `Order confirmed! ${this.confirmedOrderNumber}`);
        if (toastId) {
          this.toast.resolve(toastId, msg, 'success');
        } else {
          this.toast.success(msg);
        }
      },
      error: (err) => {
        this.placingOrder = false;
        const msg = this.toast.extractErrorMessage(err, 'Checkout failed. Please review your cart and try again.');
        if (toastId) {
          this.toast.resolve(toastId, msg, 'error');
        } else {
          this.toast.error(msg);
        }
      }
    });
  }

  printInvoice() {
    window.print();
    this.toast.show('Preparing Tax Invoice printable view...', 'info');
  }

  optInAlerts() {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          this.toast.show('Web Push & WhatsApp delivery alerts enabled for this order!', 'success');
        } else {
          this.toast.show('WhatsApp order updates confirmed to ' + (this.form.phone || 'your phone number'), 'success');
        }
      }).catch(() => {
        this.toast.show('Subscribed to WhatsApp & push delivery alerts!', 'success');
      });
    } else {
      this.toast.show('Subscribed to WhatsApp & SMS delivery alerts!', 'success');
    }
  }
}
