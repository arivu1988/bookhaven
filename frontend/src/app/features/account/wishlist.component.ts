import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BookService } from '../../core/services/book.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { AccountService } from '../../core/services/account.service';
import { Book } from '../../core/models/book.model';

interface RestockAlert {
  id: number;
  book: Book;
  contact: string;
  expectedDate: string;
}

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe, FormsModule],
  template: `
<main class="container wishlist-page">
  <div class="wishlist-head">
    <div>
      <div class="eyebrow">FE-18 · YOUR CURATED COLLECTION</div>
      <h1 class="page-title">Saved for another day.</h1>
      <p class="muted">Keep track of books you love, pre-order upcoming releases, and receive instant restock alerts.</p>
    </div>
    <div class="wishlist-actions" *ngIf="items.length > 0">
      <button class="btn btn-gold btn-sm" (click)="moveAllToCart()">MOVE ALL TO BAG ↗</button>
      <button class="btn btn-outline btn-sm" (click)="shareWishlist()">🔗 SHARE LIST</button>
    </div>
  </div>

  <!-- TABS: SAVED BOOKS vs BACK IN STOCK NOTIFICATIONS (FE-18) -->
  <div class="wishlist-tabs">
    <button [class.active]="tab === 'saved'" (click)="tab = 'saved'">
      Saved Books ({{ items.length }})
    </button>
    <button [class.active]="tab === 'notify'" (click)="tab = 'notify'">
      Back in Stock Alerts ({{ notifyAlerts.length }})
    </button>
  </div>

  @if (tab === 'saved') {
    @if (items.length > 0) {
      <div class="wishlist-grid">
        @for (b of items; track b.id) {
          <div class="wish-card">
            <button class="remove-btn" (click)="remove(b.id)" aria-label="Remove from wishlist">✕</button>
            <a [routerLink]="['/books', b.slug]" class="wish-cover">
              <img [src]="b.cover || fallbackCover" [alt]="b.title" (error)="onImgError($event)" />
              @if (b.badge) {
                <span class="badge" [class.badge-soon]="b.isComingSoon || b.badge === 'Coming Soon'">
                  {{ b.badge }}
                </span>
              }
            </a>
            <div class="wish-info">
              <span class="category-tag">{{ b.category }} · {{ b.language }}</span>
              <a [routerLink]="['/books', b.slug]" class="wish-title">{{ b.titleTamil || b.title }}</a>
              <div class="wish-author">{{ b.author }}</div>
              
              <div class="price-row">
                <strong>{{ b.price | currency:'INR':'symbol':'1.0-0' }}</strong>
                <del *ngIf="b.mrp > b.price">{{ b.mrp | currency:'INR':'symbol':'1.0-0' }}</del>
                <span class="discount-pill" *ngIf="b.mrp > b.price">{{ getDiscount(b) }}% off</span>
              </div>

              <!-- ACTIONS: PRE-ORDER / ADD TO BAG / NOTIFY ME -->
              @if (b.isComingSoon || b.badge === 'Coming Soon') {
                <div class="preorder-info">
                  <small>Release: <b>{{ b.expectedDate || 'Early 2027' }}</b></small>
                </div>
                <button class="btn btn-sm btn-preorder move-btn" (click)="preOrderBook(b)">
                  Pre-order Copy 📅
                </button>
              } @else if (b.stock > 0) {
                <button class="btn btn-sm move-btn" (click)="moveToCart(b)">
                  Add to Bag 🛍
                </button>
              } @else {
                <button class="btn btn-outline btn-sm move-btn" (click)="openNotifyModalFor(b)">
                  Notify When Available 🔔
                </button>
              }
            </div>
          </div>
        }
      </div>
    } @else {
      <div class="empty-state">
        <div class="empty-icon">♡</div>
        <h2>Your wishlist is quiet.</h2>
        <p>Explore our curated Tamil and World Literature shelves and tap the heart icon on any title to save it here.</p>
        <a routerLink="/books" class="btn">BROWSE CATALOGUE ↗</a>
      </div>
    }
  } @else {
    <!-- BACK IN STOCK NOTIFICATIONS (FE-18 STEP 2) -->
    <div class="notify-list">
      <div class="notify-note">
        <b>🔔 Active Stock Notifications:</b> We monitor publisher stock and notify you on your preferred channel when copies arrive.
      </div>
      @if (notifyAlerts.length > 0) {
        @for (n of notifyAlerts; track n.id) {
          <div class="notify-card">
            <img [src]="n.book.cover" [alt]="n.book.title" class="notify-thumb" (error)="onImgError($event)" />
            <div class="notify-info">
              <span class="stock-pill">OUT OF STOCK</span>
              <b>{{ n.book.titleTamil || n.book.title }}</b>
              <small>{{ n.book.author }} · {{ n.book.publisher }}</small>
              <p class="notify-desc">Restock expected: <b>{{ n.expectedDate }}</b></p>
              <div class="notify-contact-meta">Alert destination: <code>{{ n.contact }}</code></div>
            </div>
            <button class="btn btn-outline btn-sm" (click)="cancelNotification(n.id)">Cancel Alert</button>
          </div>
        }
      } @else {
        <div class="empty-state" style="padding: 40px 20px;">
          <p>No active restock alerts. Tap "Notify When Available" on any out-of-stock book to add it here.</p>
        </div>
      }
    </div>
  }

  <!-- NOTIFY MODAL CAPTURING EMAIL / PHONE (FE-18 STEP 2) -->
  @if (modalBook) {
    <div class="modal-backdrop">
      <div class="notify-modal" (click)="$event.stopPropagation()">
        <div class="modal-head">
          <h3>Set Restock Alert 🔔</h3>
          <button type="button" aria-label="Close" class="close-btn" (click)="modalBook = null">✕</button>
        </div>
        <p class="modal-sub">We'll alert you the moment <b>{{ modalBook.titleTamil || modalBook.title }}</b> is replenished.</p>
        <form (ngSubmit)="confirmNotify()">
          <label>Email or WhatsApp Number *
            <input class="form-control" [(ngModel)]="alertContact" name="contact" required placeholder="Your email or mobile number" />
          </label>
          <div class="modal-actions">
            <button class="btn" type="submit">CONFIRM ALERT ↗</button>
            <button class="btn btn-outline" type="button" (click)="modalBook = null">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  }
</main>
`,
  styles: [`
    .wishlist-page { padding: 45px 0 65px; }
    .wishlist-head { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 24px; flex-wrap: wrap; gap: 16px; border-bottom: 1px solid var(--line); padding-bottom: 20px; }
    .wishlist-actions { display: flex; gap: 10px; }
    .wishlist-tabs { display: flex; gap: 12px; margin-bottom: 28px; }
    .wishlist-tabs button { border: none; background: transparent; font-size: 13px; font-weight: 600; color: var(--muted); cursor: pointer; padding: 8px 16px; border-radius: 4px; transition: all .15s; }
    .wishlist-tabs button.active { background: var(--forest); color: #fff; }

    .wishlist-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; }
    .wish-card { background: #fff; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; position: relative; display: flex; flex-direction: column; transition: transform .2s, box-shadow .2s; }
    .wish-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }
    .remove-btn { position: absolute; top: 10px; right: 10px; z-index: 2; width: 28px; height: 28px; border-radius: 50%; background: rgba(255,255,255,0.9); border: none; font-size: 14px; color: var(--terra); cursor: pointer; display: grid; place-items: center; box-shadow: 0 2px 6px rgba(0,0,0,0.1); }
    .remove-btn:hover { background: var(--terra); color: #fff; }
    .wish-cover { position: relative; aspect-ratio: 3/4; overflow: hidden; background: #eee7dc; display: block; }
    .wish-cover img { width: 100%; height: 100%; object-fit: cover; }
    .badge { position: absolute; bottom: 8px; left: 8px; background: var(--forest); color: #fff; font-size: 9px; font-weight: 700; text-transform: uppercase; padding: 3px 6px; border-radius: 2px; }
    .badge-soon { background: #9333ea; }
    .wish-info { padding: 14px; display: flex; flex-direction: column; flex: 1; }
    .category-tag { font-size: 9px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin-bottom: 4px; }
    .wish-title { font: 600 14px 'Playfair Display'; color: var(--forest); line-height: 1.3; text-decoration: none; margin-bottom: 4px; }
    .wish-title:hover { color: var(--terra); }
    .wish-author { font-size: 11px; color: var(--muted); margin-bottom: 8px; }
    .price-row { display: flex; align-items: baseline; gap: 8px; margin-bottom: 6px; }
    .price-row strong { font-size: 15px; color: var(--forest); }
    .price-row del { font-size: 11px; color: var(--muted); }
    .discount-pill { font-size: 9px; font-weight: 700; color: #f97316; background: #ffedd5; padding: 2px 5px; border-radius: 2px; }
    .preorder-info { font-size: 10px; color: #9333ea; margin-bottom: 6px; }
    .btn-preorder { background: #9333ea; color: #fff; border: none; }
    .btn-preorder:hover { background: #7e22ce; }
    .move-btn { margin-top: auto; width: 100%; }

    .empty-state { text-align: center; padding: 70px 20px; background: #fff; border: 1px solid var(--line); border-radius: 6px; }
    .empty-icon { font-size: 48px; color: var(--gold); margin-bottom: 12px; }
    .empty-state h2 { font: 600 28px 'Playfair Display'; color: var(--forest); margin-bottom: 8px; }
    .empty-state p { color: var(--muted); font-size: 13px; max-width: 440px; margin: 0 auto 24px; line-height: 1.6; }

    .notify-list { display: flex; flex-direction: column; gap: 16px; }
    .notify-note { background: #e0f2fe; color: #0369a1; padding: 12px 18px; border-radius: 4px; font-size: 12px; border-left: 4px solid #0284c7; }
    .notify-card { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 16px; display: flex; align-items: center; gap: 20px; }
    .notify-thumb { width: 55px; height: 75px; object-fit: cover; border-radius: 3px; }
    .notify-info { flex: 1; }
    .stock-pill { font-size: 9px; font-weight: 700; color: #dc2626; background: #fee2e2; padding: 2px 6px; border-radius: 2px; margin-bottom: 4px; display: inline-block; }
    .notify-info b { display: block; font: 600 15px 'Playfair Display'; color: var(--forest); margin: 2px 0; }
    .notify-info small { color: var(--muted); font-size: 11px; }
    .notify-desc { font-size: 11px; color: var(--forest); margin-top: 4px; }
    .notify-contact-meta { font-size: 10px; color: var(--muted); margin-top: 4px; }
    .notify-contact-meta code { background: #f3f4f6; padding: 2px 6px; border-radius: 3px; font-size: 10px; }

    .modal-backdrop { position: fixed; inset: 0; background: rgba(36,61,53,0.6); z-index: 9999; display: grid; place-items: center; padding: 20px; }
    .notify-modal { background: #fff; width: 100%; max-width: 440px; border-radius: 8px; padding: 28px; box-shadow: var(--shadow-lg); animation: popUp .2s ease; }
    @keyframes popUp { from { transform: scale(.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    .modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .modal-head h3 { font: 600 20px 'Playfair Display'; color: var(--forest); margin: 0; }
    .modal-sub { font-size: 12px; color: var(--muted); margin-bottom: 18px; line-height: 1.5; }
    .notify-modal label { display: block; font-size: 11px; font-weight: 700; color: var(--forest); margin-bottom: 14px; }
    .notify-modal .form-control { width: 100%; margin-top: 6px; }
    .modal-actions { display: flex; gap: 10px; margin-top: 18px; }
    .modal-actions .btn { flex: 1; }

    @media (max-width: 1024px) {
      .wishlist-grid { grid-template-columns: repeat(3, 1fr); }
    }
    @media (max-width: 760px) {
      .wishlist-grid { grid-template-columns: repeat(2, 1fr); gap: 14px; }
      .wishlist-head { flex-direction: column; align-items: flex-start; }
    }
  `]
})
export class WishlistComponent implements OnInit {
  private bookService = inject(BookService);
  private cart = inject(CartService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  private accountService = inject(AccountService);

  tab: 'saved' | 'notify' = 'saved';
  items: Book[] = [];

  notifyAlerts: RestockAlert[] = [];
  modalBook: Book | null = null;
  alertContact = '';

  ngOnInit() {
    this.loadWishlist();
  }

  loadWishlist() {
    if (this.auth.token()) {
      this.accountService.getWishlist().subscribe({
        next: (res) => {
          this.items = (res?.items || []).map(item => ({
            id: item.id,
            slug: item.slug,
            title: item.title,
            author: '',
            publisher: '',
            language: 'Tamil',
            category: '',
            price: Math.round(Number(item.pricePaise || 0) / 100),
            mrp: item.mrpPaise ? Math.round(Number(item.mrpPaise) / 100) : Math.round(Number(item.pricePaise || 0) / 100),
            rating: 0,
            reviews: 0,
            stock: 10,
            cover: item.coverImageUrl || '',
            description: item.title,
            isbn: '',
            pages: 0,
            year: 0
          }));
        },
        error: () => {
          this.items = [];
        }
      });
    } else {
      this.loadLocalWishlist();
    }
  }

  private loadLocalWishlist() {
    const all = this.bookService.books();
    try {
      const stored = localStorage.getItem('bh_wishlist_ids');
      if (stored) {
        const ids: number[] = JSON.parse(stored);
        this.items = all.filter(b => ids.includes(b.id));
        return;
      }
    } catch {}
    this.items = [];
  }

  getDiscount(b: Book): number {
    return Math.round((1 - b.price / b.mrp) * 100);
  }

  remove(id: number) {
    const backup = [...this.items];
    this.items = this.items.filter(b => b.id !== id);
    try {
      localStorage.setItem('bh_wishlist_ids', JSON.stringify(this.items.map(b => b.id)));
    } catch {}

    if (this.auth.token()) {
      const toastId = this.toast.loading('Updating wishlist...');
      this.accountService.removeFromWishlist(id).subscribe({
        next: (res) => this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, 'Removed book from wishlist.'), 'info'),
        error: (err) => {
          this.items = backup;
          this.toast.resolve(toastId, this.toast.extractErrorMessage(err, 'Failed to remove book from wishlist.'), 'error');
        }
      });
      return;
    }

    this.toast.show('Removed book from wishlist.', 'info');
  }

  moveToCart(b: Book) {
    this.cart.add(b);
    this.remove(b.id);
    this.toast.show(`"${b.titleTamil || b.title}" moved to shopping bag!`, 'success');
  }

  preOrderBook(b: Book) {
    this.cart.add(b);
    this.toast.show(`Pre-order placed for "${b.titleTamil || b.title}"! Dispatches on ${b.expectedDate || 'release day'}.`, 'success');
  }

  moveAllToCart() {
    const inStock = this.items.filter(b => b.stock > 0 || b.isComingSoon);
    inStock.forEach(b => this.cart.add(b));
    const count = inStock.length;
    this.items = this.items.filter(b => b.stock === 0 && !b.isComingSoon);
    try {
      localStorage.setItem('bh_wishlist_ids', JSON.stringify(this.items.map(b => b.id)));
    } catch {}
    this.toast.show(`All ${count} available books moved to your shopping bag!`, 'success');
  }

  shareWishlist() {
    if (typeof window !== 'undefined') {
      const shareUrl = `${window.location.origin}/wishlist?shared=true`;
      navigator.clipboard?.writeText(shareUrl);
      this.toast.show('Wishlist share link copied to clipboard!', 'success');
    }
  }

  openNotifyModalFor(b: Book) {
    this.modalBook = b;
    this.alertContact = '';
  }

  confirmNotify() {
    if (!this.alertContact || !this.modalBook) return;
    this.notifyAlerts.push({
      id: Date.now(),
      book: this.modalBook,
      contact: this.alertContact,
      expectedDate: this.modalBook.expectedDate || '2–3 weeks'
    });
    this.toast.show(`Restock alert set for "${this.modalBook.titleTamil || this.modalBook.title}" via ${this.alertContact}!`, 'success');
    this.modalBook = null;
    this.tab = 'notify';
  }

  readonly fallbackCover = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='420' viewBox='0 0 300 420'%3E%3Crect width='300' height='420' fill='%23173329'/%3E%3Crect x='18' y='18' width='264' height='384' fill='none' stroke='%23c69b62' stroke-width='2'/%3E%3Ctext x='150' y='210' fill='%23c69b62' font-family='serif' font-size='28' text-anchor='middle'%3ERaga Books%3C/text%3E%3C/svg%3E";

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && img.src !== this.fallbackCover) {
      img.src = this.fallbackCover;
    }
  }

  cancelNotification(id: number) {
    this.notifyAlerts = this.notifyAlerts.filter(n => n.id !== id);
    this.toast.show('Restock notification cancelled.', 'info');
  }
}
