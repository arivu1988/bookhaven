import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { CartService } from '../../core/services/cart.service';
import { BookService } from '../../core/services/book.service';
import { ToastService } from '../../core/services/toast.service';
import { ShelfCarouselComponent } from '../../shared/components/shelf-carousel/shelf-carousel.component';
import { Book } from '../../core/models/book.model';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, RouterLink, ShelfCarouselComponent],
  template: `
<main class="cart-page">
  <div class="container">
    <div class="cart-header">
      <div class="eyebrow">YOUR READING SELECTION</div>
      <h1 class="page-title">Shopping Bag</h1>
      <p class="cart-subtitle">Review your books, manage quantities, and unlock complimentary shipping across India.</p>
    </div>

    <!-- FREE SHIPPING PROGRESS BANNER -->
    <div class="shipping-progress-banner modern-card" *ngIf="cart.items().length > 0">
      <div class="sp-text">
        <span *ngIf="cart.freeShippingRemaining() > 0" class="sp-locked">
          🚚 Add <strong>{{ cart.freeShippingRemaining() | currency:'INR':'symbol':'1.0-0' }}</strong> more to unlock <strong>FREE Delivery</strong> across India! (Free on orders above ₹2,000)
        </span>
        <span *ngIf="cart.freeShippingRemaining() === 0" class="sp-unlocked">
          🎉 You've unlocked <strong>FREE Standard Delivery</strong> on this order! (Order exceeds ₹2,000)
        </span>
      </div>
      <div class="sp-bar-bg">
        <div class="sp-bar-fill" [style.width]="cart.freeShippingProgress() + '%'"></div>
      </div>
    </div>

    <!-- MAIN CART LAYOUT -->
    @if (cart.items().length > 0) {
      <div class="cart-layout">

        <!-- LEFT COLUMN: LINE ITEMS & SAVED FOR LATER -->
        <section class="items-col">
          <div class="items-header">
            <span class="items-count">{{ cart.items().length }} title{{ cart.items().length !== 1 ? 's' : '' }} in bag</span>
            <a routerLink="/books" class="continue-link">← Continue Browsing Books</a>
          </div>

          <div class="lines-list">
            @for (item of cart.items(); track item.book.id) {
              <div class="cart-line modern-card">
                <div class="book-thumb">
                  <img [src]="item.book.cover || fallbackCover" [alt]="item.book.title" class="thumb-img" (error)="onImgError($event)" />
                </div>

                <div class="book-info">
                  <div class="book-meta">
                    <h3 class="book-title">{{ item.book.titleTamil || item.book.title }}</h3>
                    <div class="book-title-en" *ngIf="item.book.titleTamil">{{ item.book.title }}</div>
                    <p class="book-author">{{ item.book.author }} · {{ item.book.publisher }}</p>
                    <span class="format-badge">Paperback · {{ item.book.language }} · ⚖️ {{ item.book.weight || (item.book.weightGrams ? item.book.weightGrams + 'g' : '300g') }}</span>
                  </div>

                  <div class="price-stepper-row">
                    <div class="book-price">{{ item.book.price | currency:'INR':'symbol':'1.0-0' }}</div>

                    <!-- QUANTITY STEPPER -->
                    <div class="qty-stepper">
                      <button (click)="decrement(item)" [disabled]="item.quantity <= 1" aria-label="Decrease quantity">−</button>
                      <span>{{ item.quantity }}</span>
                      <button (click)="increment(item)" [disabled]="item.quantity >= item.book.stock" aria-label="Increase quantity">+</button>
                    </div>

                    <button class="action-link" (click)="saveForLater(item.book.id)">Save for Later</button>
                    <button class="action-link remove-link" (click)="cart.remove(item.book.id)">Remove</button>
                  </div>

                  <div class="stock-note" *ngIf="item.quantity >= item.book.stock">
                    ⚠️ Max stock ({{ item.book.stock }} copies) reached
                  </div>

                  <p class="delivery-est">📦 Dispatched in 24 hours · Estimated delivery 3–5 days</p>
                </div>

                <div class="line-total">
                  <strong class="total-sale">{{ item.book.price * item.quantity | currency:'INR':'symbol':'1.0-0' }}</strong>
                  <del class="total-mrp" *ngIf="item.book.mrp > item.book.price">{{ item.book.mrp * item.quantity | currency:'INR':'symbol':'1.0-0' }}</del>
                </div>
              </div>
            }
          </div>

          <!-- SAVED FOR LATER SECTION -->
          <div class="saved-for-later-section" *ngIf="cart.savedItems().length > 0">
            <h3 class="saved-title">Saved for Later ({{ cart.savedItems().length }})</h3>
            <div class="saved-grid">
              @for (b of cart.savedItems(); track b.id) {
                <div class="saved-card modern-card">
                  <img [src]="b.cover" [alt]="b.title" class="saved-cover" (error)="onImgError($event)" />
                  <div class="saved-meta">
                    <b>{{ b.titleTamil || b.title }}</b>
                    <small>{{ b.author }}</small>
                    <span class="saved-price">{{ b.price | currency:'INR':'symbol':'1.0-0' }}</span>
                    <div class="saved-btns">
                      <button class="btn btn-sm btn-primary" (click)="cart.moveToCartFromSaved(b)">Move to Bag</button>
                      <button class="text-link" (click)="cart.removeFromSaved(b.id)">Remove</button>
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>

        </section>

        <!-- RIGHT COLUMN: STICKY ORDER SUMMARY -->
        <aside class="summary-col">
          <div class="summary-card modern-card">
            <h3 class="summary-title">Order Summary</h3>

            <div class="summary-line">
              <span>Books Subtotal</span>
              <b>{{ cart.activeSubtotal() | currency:'INR':'symbol':'1.0-0' }}</b>
            </div>

            <!-- COUPON DISCOUNT -->
            <div class="summary-line discount-line" *ngIf="cart.appliedCoupon()">
              <span>Coupon ({{ cart.appliedCoupon()?.code }})</span>
              <b>− {{ cart.couponDiscount() | currency:'INR':'symbol':'1.0-0' }}</b>
            </div>

            <!-- WALLET TOGGLE -->
            <div class="wallet-toggle-card">
              <label class="toggle-row">
                <input type="checkbox" [checked]="cart.useWallet()" (change)="cart.useWallet.set(!cart.useWallet())" />
                <div>
                  <b>Use Raga Books Wallet</b>
                  <small>Available Credits: {{ cart.walletBalance() | currency:'INR':'symbol':'1.0-0' }}</small>
                </div>
              </label>
              <span class="wallet-deduct" *ngIf="cart.useWallet()">− {{ cart.walletDeduction() | currency:'INR':'symbol':'1.0-0' }}</span>
            </div>

            <!-- GIFT WRAP OPTION -->
            <div class="giftwrap-card">
              <label class="toggle-row">
                <input type="checkbox" [checked]="cart.useGiftWrap()" (change)="cart.useGiftWrap.set(!cart.useGiftWrap())" />
                <div>
                  <b>Add Festive Literary Gift Wrap</b>
                  <small>Wax seal & bookmark greeting card (+₹40)</small>
                </div>
              </label>
            </div>

            <!-- TOTAL SHIPMENT WEIGHT -->
            <div class="summary-line">
              <span>Total Shipment Weight</span>
              <b style="color: var(--forest);">
                ⚖️ {{ cart.totalWeightGrams() >= 1000 ? ((cart.totalWeightGrams() / 1000).toFixed(2) + ' kg') : (cart.totalWeightGrams() + 'g') }}
              </b>
            </div>

            <!-- DELIVERY DESTINATION SELECTOR -->
            <div class="shipping-dest-calc">
              <div class="calc-label">Destination (Pincode & State):</div>
              <div class="calc-inputs">
                <select class="dest-select" [ngModel]="cart.shippingState()" (ngModelChange)="cart.shippingState.set($event)">
                  <option value="Tamil Nadu">Tamil Nadu (Base flat <= 500g)</option>
                  <option value="Karnataka">Karnataka (South Zone)</option>
                  <option value="Kerala">Kerala (South Zone)</option>
                  <option value="Andhra Pradesh">Andhra / Telangana</option>
                  <option value="Maharashtra">Maharashtra (West Zone)</option>
                  <option value="Delhi">Delhi / NCR (North Zone)</option>
                  <option value="West Bengal">West Bengal (East Zone)</option>
                  <option value="Other">Other State</option>
                </select>
                <input class="dest-pin" [ngModel]="cart.shippingPin()" (ngModelChange)="cart.shippingPin.set($event)" placeholder="PIN" maxlength="6" />
              </div>
            </div>

            <!-- DELIVERY COURIER FEE -->
            <div class="summary-line">
              <span>Courier Charges</span>
              <b *ngIf="cart.shippingFee() === 0" class="free-text">FREE</b>
              <b *ngIf="cart.shippingFee() > 0">{{ cart.shippingFee() | currency:'INR':'symbol':'1.0-0' }}</b>
            </div>
            <div class="shipping-fee-hint">
              {{ cart.shippingDetails().description }}
            </div>

            <!-- ESTIMATED TOTAL -->
            <div class="summary-total">
              <span>Total Amount</span>
              <strong class="total-grand">{{ cart.grandTotal() | currency:'INR':'symbol':'1.0-0' }}</strong>
            </div>

            <!-- PROCEED TO CHECKOUT BUTTON -->
            <a routerLink="/checkout" class="btn btn-checkout">
              PROCEED TO CHECKOUT ↗
            </a>

            <!-- COUPON CODE FIELD -->
            <div class="coupon-box">
              <span class="cpn-head">Have a voucher or coupon?</span>
              <div class="cpn-form" *ngIf="!cart.appliedCoupon()">
                <input [(ngModel)]="couponInput" placeholder="Try BOOKS10 or TAMIL20" />
                <button (click)="applyCoupon()">APPLY</button>
              </div>
              <div class="coupon-active-badge" *ngIf="cart.appliedCoupon()">
                <span>✓ {{ cart.appliedCoupon()?.code }} applied</span>
                <button (click)="cart.removeCoupon()" title="Remove coupon">✕</button>
              </div>
            </div>

            <!-- TRUST GUARANTEES -->
            <div class="summary-trust">
              <div class="trust-point">🔒 Payment is handled through the configured checkout provider</div>
              <div class="trust-point">↩️ Contact support for order and return questions</div>
              <div class="trust-point">📚 Book edition details are shown on each listing</div>
            </div>

          </div>
        </aside>

      </div>
    } @else {
      <!-- EMPTY STATE -->
      <div class="cart-empty-state modern-card">
        <div class="empty-icon">📖</div>
        <h2 class="empty-tamil">உங்கள் பை காலியாக உள்ளது.</h2>
        <p class="empty-en">Your shopping bag is waiting for a story worth keeping.</p>
        <a routerLink="/books" class="btn btn-gold btn-pill">EXPLORE BOOK SHELVES ↗</a>
      </div>

      <div class="popular-shelf-wrap">
        <app-shelf-carousel title="Popular titles to start with" [books]="popularBooks" viewAllLink="/books" />
      </div>
    }

  </div>
</main>
`,
  styles: [`
    .cart-page { padding: 36px 0 72px; background: var(--ivory); }
    .cart-header { margin-bottom: 24px; }
    .cart-subtitle { font-size: 14px; color: var(--muted); margin-top: 4px; }

    /* Free shipping banner */
    .shipping-progress-banner {
      background: #fffdf9;
      border: 1.5px solid var(--gold);
      border-radius: var(--radius-md);
      padding: 16px 22px;
      margin-bottom: 30px;
    }
    .sp-text { font-size: 13.5px; color: var(--forest); margin-bottom: 10px; font-weight: 500; }
    .sp-unlocked { color: var(--success); font-weight: 700; }
    .sp-bar-bg { height: 8px; background: #eee7dc; border-radius: 4px; overflow: hidden; }
    .sp-bar-fill { height: 100%; background: linear-gradient(90deg, var(--gold) 0%, #16a34a 100%); border-radius: 4px; transition: width .35s; }

    .cart-layout { display: grid; grid-template-columns: 1fr 380px; gap: 40px; align-items: flex-start; }

    /* Items */
    .items-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--line); padding-bottom: 14px; margin-bottom: 20px; }
    .items-count { font-size: 13px; font-weight: 700; color: var(--forest); }
    .continue-link { color: var(--terra); font-weight: 700; font-size: 12px; text-decoration: none; }
    .lines-list { display: flex; flex-direction: column; gap: 18px; }
    .cart-line { display: flex; gap: 20px; background: #fff; padding: 22px; border-radius: var(--radius-md); }
    .book-thumb { flex-shrink: 0; }
    .thumb-img { width: 88px; height: 122px; object-fit: cover; border-radius: 4px; box-shadow: -2px 6px 14px rgba(23, 51, 41, 0.12); }
    .book-info { flex: 1; display: flex; flex-direction: column; gap: 6px; }
    .book-title { font: 700 16.5px 'Playfair Display', serif; color: var(--forest); margin: 0; line-height: 1.35; }
    .book-title-en { font-size: 12.5px; color: var(--muted); font-style: italic; }
    .book-author { font-size: 12px; color: #666a62; margin: 0; }
    .format-badge { display: inline-block; font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; background: #fbf8f2; border: 1px solid var(--line); padding: 3px 8px; border-radius: 4px; width: max-content; }

    .price-stepper-row { display: flex; align-items: center; gap: 18px; margin-top: 10px; flex-wrap: wrap; }
    .book-price { font-size: 16px; font-weight: 800; color: var(--forest); }
    .qty-stepper { display: flex; align-items: center; border: 1.5px solid var(--line); border-radius: var(--radius-xs); background: #ffffff; }
    .qty-stepper button { width: 32px; height: 32px; border: none; background: transparent; font-size: 16px; font-weight: 700; cursor: pointer; color: var(--forest); }
    .qty-stepper button:disabled { opacity: 0.3; cursor: not-allowed; }
    .qty-stepper span { width: 30px; text-align: center; font-size: 13px; font-weight: 700; color: var(--forest); }

    .action-link { border: none; background: transparent; color: var(--forest); font-size: 12px; font-weight: 600; cursor: pointer; text-decoration: underline; padding: 0; }
    .remove-link { color: var(--terra); }
    .stock-note { font-size: 11px; color: #b45309; font-weight: 700; margin-top: 4px; }
    .delivery-est { font-size: 11.5px; color: var(--muted); margin: 6px 0 0; }

    .line-total { text-align: right; min-width: 90px; }
    .total-sale { display: block; font: 700 20px 'Playfair Display', serif; color: var(--forest); }
    .total-mrp { font-size: 12px; color: var(--muted-light); }

    /* Saved for later */
    .saved-for-later-section { margin-top: 44px; border-top: 1px solid var(--line); padding-top: 32px; }
    .saved-title { font: 700 22px 'Playfair Display', serif; color: var(--forest); margin-bottom: 20px; }
    .saved-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 18px; }
    .saved-card { display: flex; gap: 14px; background: #fff; padding: 16px; border-radius: var(--radius-sm); }
    .saved-cover { width: 64px; height: 88px; object-fit: cover; border-radius: 4px; }
    .saved-meta { flex: 1; }
    .saved-meta b { font: 700 13.5px 'Playfair Display', serif; color: var(--forest); display: block; }
    .saved-meta small { color: var(--muted); font-size: 11.5px; display: block; margin: 2px 0 6px; }
    .saved-price { font-weight: 800; color: var(--forest); font-size: 14px; display: block; margin-bottom: 8px; }
    .saved-btns { display: flex; align-items: center; gap: 10px; }

    /* Summary Sidebar */
    .summary-card { background: #fff; padding: 26px; border-radius: var(--radius-md); position: sticky; top: 100px; }
    .summary-title { font: 700 22px 'Playfair Display', serif; color: var(--forest); margin: 0 0 20px; border-bottom: 1px solid var(--line); padding-bottom: 14px; }
    .summary-line { display: flex; justify-content: space-between; margin-bottom: 14px; font-size: 13.5px; color: var(--ink); }
    .discount-line { color: var(--success); font-weight: 700; }
    .free-text { color: var(--success); font-weight: 700; }

    .wallet-toggle-card, .giftwrap-card { background: #fbf7ee; border: 1px solid var(--line); border-radius: 6px; padding: 12px 14px; margin-bottom: 14px; }
    .toggle-row { display: flex; gap: 10px; align-items: flex-start; cursor: pointer; }
    .toggle-row input { margin-top: 3px; accent-color: var(--forest); }
    .toggle-row b { display: block; font-size: 12px; color: var(--forest); }
    .toggle-row small { font-size: 10.5px; color: var(--muted); }
    .wallet-deduct { display: block; text-align: right; color: var(--success); font-weight: 700; font-size: 12px; margin-top: 4px; }

    .summary-total { border-top: 2px solid var(--line); margin-top: 18px; padding-top: 18px; display: flex; justify-content: space-between; align-items: baseline; font-size: 15px; font-weight: 700; color: var(--forest); }
    .total-grand { font: 700 26px 'Playfair Display', serif; color: var(--forest); }

    .btn-checkout { width: 100%; margin: 20px 0 16px; background: var(--terra); text-align: center; padding: 15px; font-size: 12px; font-weight: 800; border-radius: var(--radius-sm); color: #fff; text-decoration: none; display: block; }
    .btn-checkout:hover { background: var(--terra-hover); }

    .coupon-box { border-top: 1px solid var(--line); padding-top: 16px; margin-top: 12px; }
    .cpn-head { font-size: 11.5px; font-weight: 700; color: var(--forest); display: block; margin-bottom: 8px; }
    .cpn-form { display: flex; gap: 6px; }
    .cpn-form input { flex: 1; border: 1.5px solid var(--line); padding: 8px 12px; font-size: 12px; border-radius: 4px; text-transform: uppercase; outline: none; }
    .cpn-form input:focus { border-color: var(--forest); }
    .cpn-form button { background: var(--forest); color: #fff; border: none; padding: 0 16px; font-size: 11.5px; font-weight: 700; border-radius: 4px; cursor: pointer; }
    .coupon-active-badge { display: flex; justify-content: space-between; align-items: center; background: #dcfce7; color: #166534; padding: 8px 12px; border-radius: 4px; font-size: 12px; font-weight: 700; }
    .coupon-active-badge button { border: none; background: transparent; color: #166534; cursor: pointer; font-size: 14px; font-weight: 700; }

    .summary-trust { margin-top: 24px; border-top: 1px solid var(--line); padding-top: 16px; display: flex; flex-direction: column; gap: 8px; }
    .trust-point { font-size: 10.5px; color: var(--muted); line-height: 1.4; }

    .shipping-dest-calc { background: #faf8f5; border: 1px solid var(--line); border-radius: 4px; padding: 10px; margin: 10px 0; }
    .calc-label { font-size: 10.5px; font-weight: 700; color: var(--forest); margin-bottom: 6px; }
    .calc-inputs { display: flex; gap: 6px; }
    .dest-select { flex: 1; border: 1px solid var(--line); background: #fff; padding: 5px 8px; font-size: 11px; border-radius: 3px; color: var(--forest); outline: none; }
    .dest-pin { width: 70px; border: 1px solid var(--line); background: #fff; padding: 5px 8px; font-size: 11px; border-radius: 3px; text-align: center; outline: none; }
    .shipping-fee-hint { font-size: 10.5px; color: var(--muted); line-height: 1.35; margin-top: -4px; margin-bottom: 12px; font-style: italic; }

    /* Empty state */
    .cart-empty-state { text-align: center; padding: 70px 24px; background: #fff; border-radius: var(--radius-md); margin-bottom: 40px; }
    .empty-icon { font-size: 52px; margin-bottom: 14px; }
    .empty-tamil { font: 700 30px 'Playfair Display', serif; color: var(--forest); margin: 0 0 6px; }
    .empty-en { font-size: 14.5px; color: var(--muted); margin: 0 0 24px; }
    .popular-shelf-wrap { margin-top: 24px; }

    @media (max-width: 900px) {
      .cart-layout { grid-template-columns: 1fr; }
      .saved-grid { grid-template-columns: 1fr; }
      .summary-card { position: static; }
    }
  `]
})
export class CartComponent implements OnInit {
  cart = inject(CartService);
  private bookService = inject(BookService);
  private toast = inject(ToastService);

  couponInput = '';
  popularBooks: Book[] = [];

  ngOnInit() {
    this.popularBooks = this.bookService.books().slice(0, 5);
  }

  readonly fallbackCover = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='420' viewBox='0 0 300 420'%3E%3Crect width='300' height='420' fill='%23173329'/%3E%3Crect x='18' y='18' width='264' height='384' fill='none' stroke='%23c69b62' stroke-width='2'/%3E%3Ctext x='150' y='210' fill='%23c69b62' font-family='serif' font-size='28' text-anchor='middle'%3ERaga Books%3C/text%3E%3C/svg%3E";

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && img.src !== this.fallbackCover) {
      img.src = this.fallbackCover;
    }
  }

  increment(item: any) {
    if (item.quantity < item.book.stock) {
      this.cart.update(item.book.id, item.quantity + 1);
    }
  }

  decrement(item: any) {
    if (item.quantity > 1) {
      this.cart.update(item.book.id, item.quantity - 1);
    }
  }

  saveForLater(id: number) {
    this.cart.saveForLater(id);
    this.toast.show('Item moved to Saved for Later.', 'info');
  }

  applyCoupon() {
    if (!this.couponInput.trim()) return;
    const res = this.cart.applyCoupon(this.couponInput);
    if (res.success) {
      this.toast.show(res.message, 'success');
      this.couponInput = '';
    } else {
      this.toast.show(res.message, 'error');
    }
  }
}
