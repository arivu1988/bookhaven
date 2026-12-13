import { Component, Input, signal, computed, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Book } from '../../../core/models/book.model';
import { CartService } from '../../../core/services/cart.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-book-card',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe, FormsModule],
  template: `
<article class="book-card modern-card" [class.variant-large]="variant==='large'" [class.unavailable]="!book.stock && !book.isComingSoon">
  <!-- Cover Showcase with 3D Spine and Layered Depth -->
  <div class="cover-wrapper">
    <a class="cover-link" [routerLink]="['/books', book.slug]" aria-label="View {{book.title}}">
      <img [src]="book.cover || fallbackCover" [alt]="book.title" loading="lazy" class="cover-img" (error)="onImgError($event)">
      <!-- 3D Realistic Spine Shadow Overlay -->
      <div class="spine-shading" aria-hidden="true"></div>
      <div class="cover-glare" aria-hidden="true"></div>

      <!-- Floating Status Chip (Frosted Pill) -->
      <span class="status-pill" [ngClass]="chipClass()">
        <span class="status-dot"></span>
        {{ chipLabel() }}
      </span>

      <!-- Quick View Hover Ribbon -->
      <div class="quick-view-bar" (click)="$event.preventDefault()">
        <svg class="qv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>
        <span>Preview Book</span>
      </div>
    </a>

    <!-- Wishlist Floating Circle Button -->
    <button
      class="wish-circle-btn"
      type="button"
      [class.active]="wished()"
      [attr.aria-label]="wished() ? 'Remove from wishlist' : 'Save to wishlist'"
      (click)="$event.preventDefault(); toggleWish()">
      <svg class="wish-svg" [class.active-heart]="wished()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
      </svg>
    </button>
  </div>

  <!-- Card Body with Editorial Hierarchy -->
  <div class="card-content">
    <div class="meta-row">
      <span class="format-tag">{{ book.language }} · Paperback</span>
      <div class="rating-badge" *ngIf="book.rating">
        <span class="star-icon">★</span>
        <span class="rating-val">{{ book.rating }}</span>
        <span class="rating-count">({{ book.reviews }})</span>
      </div>
    </div>

    <!-- Title & Bilingual Subtitle -->
    <a [routerLink]="['/books', book.slug]" class="title-link" [title]="book.titleTamil || book.title">
      {{ book.titleTamil || book.title }}
    </a>
    <div class="bilingual-subtitle" *ngIf="book.titleTamil">{{ book.title }}</div>

    <!-- Author -->
    <div class="author-row">
      <span class="author-by">by</span>
      <span class="author-name">{{ book.author }}</span>
    </div>

    <!-- Price Section with Savings Pill -->
    <div class="pricing-container">
      <div class="price-figures">
        <span class="price-sale">{{ book.price | currency:'INR':'symbol':'1.0-0' }}</span>
        <del class="price-original" *ngIf="book.mrp > book.price">{{ book.mrp | currency:'INR':'symbol':'1.0-0' }}</del>
      </div>
      <span class="savings-tag" *ngIf="discount() > 0">-{{ discount() }}%</span>
    </div>

    <!-- Optional blurb for large variant -->
    <p class="blurb-text" *ngIf="variant==='large' && book.description">{{ book.description }}</p>

    <!-- Action Buttons with Modern Micro-Interactions -->
    <div class="card-action-wrap">
      @if (book.isComingSoon || book.badge === 'Coming Soon') {
        <button class="action-btn btn-preorder-mode" type="button" (click)="preOrder()">
          <span class="btn-icon">📅</span> Pre-Order Copy
        </button>
      } @else if (book.stock > 0) {
        <button class="action-btn btn-cart-mode" type="button" (click)="addToCart()">
          <svg class="cart-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
          Add to Bag
        </button>
      } @else {
        <button class="action-btn btn-notify-mode" type="button" (click)="openNotifyModal()">
          <span class="btn-icon">🔔</span> Notify Restock
        </button>
      }
    </div>
  </div>

  <!-- Inline Notify Modal -->
  @if (showNotifyModal()) {
    <div class="restock-overlay" (click)="showNotifyModal.set(false)">
      <div class="restock-card" (click)="$event.stopPropagation()">
        <div class="restock-head">
          <h4>Restock Alert</h4>
          <button class="restock-close" (click)="showNotifyModal.set(false)">✕</button>
        </div>
        <p>We'll notify you the moment <b>{{ book.titleTamil || book.title }}</b> is back in print.</p>
        <input class="form-control" [(ngModel)]="notifyContact" placeholder="Email or WhatsApp number" />
        <div class="restock-actions">
          <button class="btn btn-primary btn-sm" (click)="submitNotify()">Notify Me</button>
          <button class="btn btn-outline btn-sm" (click)="showNotifyModal.set(false)">Cancel</button>
        </div>
      </div>
    </div>
  }
</article>
  `,
  styles: [`
    :host { display: block; height: 100%; }

    .book-card {
      display: flex;
      flex-direction: column;
      background: #ffffff;
      border-radius: var(--radius-md);
      border: 1px solid rgba(230, 221, 206, 0.7);
      box-shadow: 0 2px 8px rgba(23, 51, 41, 0.04);
      transition: all .3s cubic-bezier(0.16, 1, 0.3, 1);
      height: 100%;
      position: relative;
      overflow: hidden;
    }
    .book-card:hover {
      box-shadow: 0 12px 30px rgba(23, 51, 41, 0.12);
      transform: translateY(-5px);
      border-color: var(--gold);
    }
    .book-card.unavailable { opacity: 0.94; }

    /* ── Cover Wrapper & 3D Spine Illusion ─────────────────────────────────── */
    .cover-wrapper {
      position: relative;
      background: #f5eedf;
      padding: 16px 16px 0;
      display: flex;
      justify-content: center;
      align-items: center;
      border-bottom: 1px solid #f2ece1;
    }
    .cover-link {
      position: relative;
      display: block;
      width: 100%;
      max-width: 220px;
      aspect-ratio: 2/3;
      border-radius: 6px;
      overflow: hidden;
      box-shadow: -4px 8px 18px rgba(23, 51, 41, 0.14), 0 2px 4px rgba(0,0,0,0.06);
      transition: transform .35s ease, box-shadow .35s ease;
      background: #eee5d8;
    }
    .book-card:hover .cover-link {
      transform: scale(1.025) translateY(-2px);
      box-shadow: -6px 12px 24px rgba(23, 51, 41, 0.18), 0 4px 8px rgba(0,0,0,0.08);
    }
    .cover-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    /* 3D Realistic Spine Shadow */
    .spine-shading {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      width: 14px;
      background: linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.04) 40%, rgba(255,255,255,0.18) 70%, rgba(0,0,0,0) 100%);
      pointer-events: none;
      z-index: 2;
    }
    .cover-glare {
      position: absolute;
      inset: 0;
      background: linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 60%);
      pointer-events: none;
      z-index: 1;
    }

    /* ── Status Pill ─────────────────────────────────────── */
    .status-pill {
      position: absolute;
      top: 8px;
      left: 8px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border-radius: var(--radius-pill);
      font-size: 8.5px;
      font-weight: 800;
      letter-spacing: .08em;
      text-transform: uppercase;
      z-index: 3;
      backdrop-filter: blur(8px);
      box-shadow: 0 2px 6px rgba(0,0,0,0.1);
    }
    .status-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: currentColor;
    }
    .chip-new        { background: rgba(254, 243, 199, 0.95); color: #92400e; border: 1px solid #fde68a; }
    .chip-available  { background: rgba(236, 253, 245, 0.95); color: #065f46; border: 1px solid #a7f3d0; }
    .chip-out        { background: rgba(254, 242, 242, 0.95); color: #991b1b; border: 1px solid #fecaca; }
    .chip-soon       { background: rgba(245, 243, 255, 0.95); color: #6b21a8; border: 1px solid #ddd6fe; }
    .chip-bestseller { background: rgba(23, 51, 41, 0.95);    color: #f7eedf; border: 1px solid var(--gold); }
    .chip-popular    { background: rgba(30, 58, 138, 0.95);   color: #eff6ff; border: 1px solid #bfdbfe; }

    /* ── Floating Wishlist Button ────────────────────────── */
    .wish-circle-btn {
      position: absolute;
      top: 10px;
      right: 10px;
      width: 34px;
      height: 34px;
      border: 1px solid rgba(230, 221, 206, 0.8);
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(6px);
      color: #7a756c;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 4;
      transition: all .25s ease;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06);
    }
    .wish-circle-btn:hover {
      transform: scale(1.12);
      color: #dc2626;
      border-color: #fca5a5;
    }
    .wish-circle-btn.active {
      color: #dc2626;
      background: #fef2f2;
      border-color: #fecaca;
    }
    .wish-svg {
      width: 16px;
      height: 16px;
      transition: fill .2s ease;
    }
    .wish-svg.active-heart {
      fill: #dc2626;
    }

    /* ── Quick View Banner (Hover) ───────────────────────── */
    .quick-view-bar {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      background: rgba(23, 51, 41, 0.88);
      backdrop-filter: blur(8px);
      color: #ffffff;
      padding: 7px 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      opacity: 0;
      transform: translateY(100%);
      transition: all .25s ease;
      z-index: 3;
    }
    .cover-link:hover .quick-view-bar {
      opacity: 1;
      transform: translateY(0);
    }
    .qv-icon { width: 14px; height: 14px; }

    /* ── Card Content Body ───────────────────────────────── */
    .card-content {
      padding: 14px 16px 16px;
      display: flex;
      flex-direction: column;
      flex: 1;
      gap: 5px;
    }
    .meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .format-tag {
      font-size: 10.5px;
      color: var(--muted);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: .06em;
    }
    .rating-badge {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      font-size: 11px;
      color: #4b4f47;
      font-weight: 600;
    }
    .star-icon { color: #f59e0b; font-size: 12px; }
    .rating-count { color: var(--muted-light); font-size: 10px; }

    /* Title */
    .title-link {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      color: var(--forest);
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 14.5px;
      font-weight: 700;
      line-height: 1.35;
      text-decoration: none;
      min-height: 38px;
      transition: color .2s;
    }
    .title-link:hover { color: var(--terra); }

    .bilingual-subtitle {
      font-size: 11px;
      color: #7d786d;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: -2px;
    }
    .author-row {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 11.5px;
      color: #61655d;
      margin-top: 2px;
    }
    .author-by { color: var(--muted-light); font-size: 10.5px; }
    .author-name {
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Price */
    .pricing-container {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px dashed #efe7da;
    }
    .price-figures {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .price-sale {
      font-size: 16px;
      font-weight: 800;
      color: var(--forest);
    }
    .price-original {
      font-size: 11.5px;
      color: #a49e93;
      text-decoration: line-through;
    }
    .savings-tag {
      font-size: 10px;
      font-weight: 700;
      background: #fff4ed;
      color: #ea580c;
      padding: 1px 6px;
      border-radius: 4px;
      border: 1px solid #fed7aa;
    }

    .blurb-text {
      font-size: 11.5px;
      color: #6a6e65;
      line-height: 1.5;
      margin-top: 6px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    /* Action Buttons */
    .card-action-wrap {
      margin-top: auto;
      padding-top: 12px;
    }
    .action-btn {
      width: 100%;
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: .05em;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all .25s ease;
      border: none;
    }
    .btn-cart-mode {
      background: var(--forest);
      color: #ffffff;
      box-shadow: 0 2px 6px rgba(23, 51, 41, 0.2);
    }
    .btn-cart-mode:hover {
      background: var(--forest-2);
      box-shadow: 0 4px 12px rgba(23, 51, 41, 0.3);
      transform: translateY(-1px);
    }
    .cart-svg {
      width: 15px;
      height: 15px;
    }
    .btn-preorder-mode {
      background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%);
      color: #ffffff;
    }
    .btn-preorder-mode:hover {
      background: #6d28d9;
      transform: translateY(-1px);
    }
    .btn-notify-mode {
      background: #fbf7ee;
      color: var(--forest);
      border: 1px solid #d5cbba;
    }
    .btn-notify-mode:hover {
      background: var(--forest);
      color: #ffffff;
      border-color: var(--forest);
    }

    /* Restock Modal */
    .restock-overlay {
      position: absolute;
      inset: 0;
      background: rgba(23, 51, 41, 0.85);
      backdrop-filter: blur(4px);
      z-index: 10;
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: fadeIn .2s;
    }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .restock-card {
      background: #fff;
      padding: 18px;
      border-radius: var(--radius-sm);
      width: 100%;
      box-shadow: var(--shadow-xl);
    }
    .restock-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }
    .restock-head h4 { font: 700 15px 'Playfair Display'; color: var(--forest); margin: 0; }
    .restock-close { background: none; border: none; font-size: 16px; cursor: pointer; color: var(--muted); }
    .restock-card p { font-size: 11px; color: #555; margin-bottom: 12px; line-height: 1.4; }
    .restock-actions { display: flex; gap: 8px; margin-top: 10px; }

    /* Large Variant */
    .variant-large .cover-wrapper { padding: 20px 20px 0; }
    .variant-large .cover-link { max-width: 260px; }
    .variant-large .title-link { font-size: 16.5px; }
    .variant-large .card-content { padding: 18px; }
  `]
})
export class BookCardComponent {
  @Input({ required: true }) book!: Book;
  @Input() variant: 'default' | 'large' = 'default';

  private cart = inject(CartService);
  private toast = inject(ToastService);

  readonly wished = signal(false);
  readonly showNotifyModal = signal(false);
  notifyContact = '';

  ngOnInit() {
    try {
      const stored = localStorage.getItem('bh_wishlist_ids');
      if (stored) {
        const ids: number[] = JSON.parse(stored);
        if (ids.includes(this.book.id)) this.wished.set(true);
      }
    } catch {}
  }

  toggleWish() {
    this.wished.update(v => {
      const next = !v;
      try {
        const stored = localStorage.getItem('bh_wishlist_ids');
        let ids: number[] = stored ? JSON.parse(stored) : [];
        if (next) {
          if (!ids.includes(this.book.id)) ids.push(this.book.id);
          this.toast.show(`Added "${this.book.titleTamil || this.book.title}" to Wishlist ♡`, 'success');
        } else {
          ids = ids.filter(i => i !== this.book.id);
          this.toast.show(`Removed from Wishlist`, 'info');
        }
        localStorage.setItem('bh_wishlist_ids', JSON.stringify(ids));
      } catch {}
      return next;
    });
  }

  chipLabel = computed(() => {
    const b = this.book;
    if (b.isComingSoon || b.badge === 'Coming Soon') return 'Coming Soon';
    if (b.badge && (b.badge.toLowerCase().includes('bestseller') || b.badge.toLowerCase().includes('popular'))) {
      return b.badge;
    }
    if (b.stock === 0) return 'Out of Stock';
    if (b.year >= 2025) return 'New Arrival';
    return 'Available';
  });

  chipClass = computed(() => {
    const label = this.chipLabel().toLowerCase();
    if (label.includes('coming soon')) return 'status-pill chip-soon';
    if (label.includes('bestseller')) return 'status-pill chip-bestseller';
    if (label.includes('popular'))   return 'status-pill chip-popular';
    if (label === 'out of stock')    return 'status-pill chip-out';
    if (label.includes('new'))       return 'status-pill chip-new';
    return 'status-pill chip-available';
  });

  discount = computed(() =>
    this.book.mrp > this.book.price
      ? Math.round((1 - this.book.price / this.book.mrp) * 100)
      : 0
  );

  readonly fallbackCover = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='420' viewBox='0 0 300 420'%3E%3Crect width='300' height='420' fill='%23173329'/%3E%3Crect x='18' y='18' width='264' height='384' fill='none' stroke='%23c69b62' stroke-width='2'/%3E%3Ctext x='150' y='210' fill='%23c69b62' font-family='serif' font-size='28' text-anchor='middle'%3ERaga Books%3C/text%3E%3C/svg%3E";

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && img.src !== this.fallbackCover) {
      img.src = this.fallbackCover;
    }
  }

  addToCart() {
    this.cart.add(this.book);
    this.toast.show(`Added "${this.book.titleTamil || this.book.title}" to bag 🛍`, 'success');
  }

  preOrder() {
    this.cart.add(this.book);
    this.toast.show(`Pre-ordered "${this.book.titleTamil || this.book.title}"! Expected release: ${this.book.expectedDate || '2026'}.`, 'success');
  }

  openNotifyModal() {
    this.showNotifyModal.set(true);
  }

  submitNotify() {
    if (!this.notifyContact) {
      this.toast.show('Please enter your email or WhatsApp number.', 'error');
      return;
    }
    this.showNotifyModal.set(false);
    this.toast.show(`We'll notify ${this.notifyContact} as soon as copies arrive!`, 'success');
    this.notifyContact = '';
  }
}
