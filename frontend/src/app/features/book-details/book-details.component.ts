import { Component, inject, signal, computed, OnInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BookService } from '../../core/services/book.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { AccountService } from '../../core/services/account.service';
import { BookCardComponent } from '../../shared/components/book-card/book-card.component';
import { ShelfCarouselComponent } from '../../shared/components/shelf-carousel/shelf-carousel.component';
import { Book, parseWeightGrams } from '../../core/models/book.model';

interface Review {
  id: number;
  name: string;
  rating: number;
  date: string;
  title: string;
  text: string;
  verified: boolean;
  helpfulCount: number;
  voted?: boolean;
}

@Component({
  standalone: true,
  selector: 'app-book-details',
  imports: [CommonModule, CurrencyPipe, RouterLink, FormsModule, ShelfCarouselComponent],
  template: `
<main *ngIf="book; else missing" class="detail-page">

  <!-- BREADCRUMB -->
  <nav class="container breadcrumb" aria-label="Breadcrumb">
    <a routerLink="/">Home</a>
    <span class="sep">›</span>
    <a routerLink="/books">Books</a>
    <span class="sep">›</span>
    <a [routerLink]="['/books']" [queryParams]="{category: book.category}">{{ book.category }}</a>
    <ng-container *ngIf="book.subject"><span class="sep">›</span><a [routerLink]="['/books']" [queryParams]="{subject: book.subject}">{{ book.subject }}</a></ng-container>
    <span class="sep">›</span>
    <span class="cur-crumb">{{ book.titleTamil || book.title }}</span>
  </nav>

  <!-- PRODUCT SECTION -->
  <section class="container product-section">

    <!-- LEFT: GALLERY -->
    <div class="gallery-col">
      <div class="gallery-main modern-card" [class.zoomed]="zoomed" (mouseenter)="zoomed = true" (mouseleave)="zoomed = false">
        <img [src]="(activeImage === 'back' && book.backCover ? book.backCover : book.cover) || fallbackCover" [alt]="book.title" class="main-cover" (error)="onCoverError($event)" />
        <div class="spine-overlay"></div>
        <span class="edition-badge">✦ RAGA BOOKS CURATED EDITION</span>
      </div>

      <!-- GALLERY THUMBNAILS & SAMPLE PREVIEW -->
      <div class="gallery-thumbs">
        <button class="thumb-btn" [class.active]="activeImage === 'front'" (click)="activeImage = 'front'">
          <img [src]="book.cover" alt="Front cover" (error)="onCoverError($event)" />
          <span>Front</span>
        </button>
        <button *ngIf="book.backCover" class="thumb-btn" [class.active]="activeImage === 'back'" (click)="activeImage = 'back'">
          <img [src]="book.backCover" alt="Back cover" (error)="onCoverError($event)" />
          <span>Back</span>
        </button>
        <button class="sample-btn" (click)="showSampleModal = true">
          <span class="book-icon">📖</span> Look Inside (Sample)
        </button>
      </div>
    </div>

    <!-- RIGHT: DETAILS -->
    <div class="details-col">
      <div class="eyebrow">{{ book.category }}<span *ngIf="book.subject"> · {{ book.subject }}</span> · {{ book.language }}</div>
      <h1 class="book-title">{{ book.titleTamil || book.title }}</h1>
      <div class="book-title-en" *ngIf="book.titleTamil">{{ book.title }}</div>

      <p class="byline">
        By <a [routerLink]="['/authors']" [queryParams]="{q: book.author}" class="author-link">{{ book.author }}</a>
        <span class="dot">·</span>
        <span class="publisher">{{ book.publisher }}</span>
      </p>

      <!-- STAR RATING & WRITE REVIEW LINK -->
      <div class="rating-row">
        <span class="stars">
          <span *ngFor="let s of [1,2,3,4,5]" class="star" [class.filled]="s <= book.rating">★</span>
        </span>
        <b class="rating-num">{{ book.rating }}</b>
        <span class="review-count">({{ book.reviews }} reader reviews)</span>
        <button class="write-review-link" (click)="openReviewModal()">Write a review</button>
      </div>

      <!-- PRICE & SAVINGS -->
      <div class="price-box modern-card">
        <div class="price-row">
          <span class="price-main">{{ book.price | currency:'INR':'symbol':'1.0-0' }}</span>
          <del class="price-mrp">{{ book.mrp | currency:'INR':'symbol':'1.0-0' }}</del>
          <span class="discount-pill">{{ discount }}% OFF</span>
        </div>
        <div class="savings-note">You save {{ (book.mrp - book.price) | currency:'INR':'symbol':'1.0-0' }} (Inclusive of all taxes & doorstep delivery care)</div>
      </div>

      <!-- STOCK STATUS -->
      <div class="stock-status">
        <span class="status-chip"
          [class.chip-available]="book.stock > 0 && !book.isComingSoon"
          [class.chip-out]="book.stock === 0 && !book.isComingSoon"
          [class.chip-soon]="book.isComingSoon || book.badge === 'Coming Soon'">
          {{ (book.isComingSoon || book.badge === 'Coming Soon') ? '● Coming Soon (Release ' + (book.expectedDate || '2026') + ')' : (book.stock > 0 ? '● In Stock (' + book.stock + ' copies remaining)' : '● Currently Out of Stock') }}
        </span>
      </div>

      <!-- PRE-ORDER / PURCHASE ACTIONS -->
      @if (book.isComingSoon || book.badge === 'Coming Soon') {
        <div class="preorder-box">
          <p class="preorder-desc">Reserve your collector copy ahead of official release. Ships on <b>{{ book.expectedDate || 'official launch' }}</b>.</p>
          <div class="purchase-actions">
            <button class="btn btn-gold btn-buy-now" (click)="preOrder()">
              PRE-ORDER COPY 📅 ({{ book.price | currency:'INR':'symbol':'1.0-0' }})
            </button>
            <button class="wish-toggle-btn" (click)="toggleWish()" [attr.aria-label]="isWished ? 'Remove from wishlist' : 'Save for later'">
              {{ isWished ? '♥' : '♡' }}
            </button>
          </div>
        </div>
      } @else if (book.stock > 0) {
        <div class="purchase-actions">
          <div class="qty-stepper">
            <button (click)="qty = qty > 1 ? qty - 1 : 1" [disabled]="qty <= 1">−</button>
            <span>{{ qty }}</span>
            <button (click)="qty = qty < book.stock ? qty + 1 : qty">+</button>
          </div>

          <button class="btn btn-primary btn-cart" (click)="addToCart()">
            ADD TO BAG 🛍
          </button>

          <button class="btn btn-gold btn-buy-now" (click)="buyNow()">
            BUY NOW ⚡
          </button>

          <button class="wish-toggle-btn" (click)="toggleWish()" [attr.aria-label]="isWished ? 'Remove from wishlist' : 'Save for later'">
            {{ isWished ? '♥' : '♡' }}
          </button>
        </div>
      } @else {
        <div class="out-of-stock-box">
          <div *ngIf="!hasNotified" class="notify-form-inline">
            <input class="form-control" [(ngModel)]="notifyContact" placeholder="Enter email or WhatsApp number" />
            <button class="btn btn-primary" (click)="submitNotify()">
              NOTIFY ME WHEN AVAILABLE 🔔
            </button>
          </div>
          <div *ngIf="hasNotified" class="notify-success-note">
            ✓ You will be notified via {{ notifyContact || 'WhatsApp & Email' }} the moment copies arrive!
          </div>
        </div>
      }

      <!-- PINCODE DELIVERY ESTIMATOR -->
      <div class="pincode-card modern-card">
        <div class="pin-title">🚚 Check Delivery & Cash on Delivery</div>
        <div class="pin-form">
          <input [(ngModel)]="pincode" placeholder="Enter 6-digit PIN code" maxlength="6" />
          <button (click)="checkPincode()">CHECK PIN</button>
        </div>
        <div class="pin-result" *ngIf="pinEstimate">
          <span class="check-icon">✓</span> {{ pinEstimate }}
        </div>
      </div>

      <!-- METADATA TABLE -->
      <div class="meta-specs-table">
        <div class="spec-cell"><small>Format</small><b>Paperback</b></div>
        <div class="spec-cell"><small>Pages</small><b>{{ book.pages }}</b></div>
        <div class="spec-cell"><small>ISBN</small><b>{{ book.isbn }}</b></div>
        <div class="spec-cell"><small>Language</small><b>{{ book.language }}</b></div>
        <div class="spec-cell"><small>Dimensions</small><b>{{ book.dimensions || '20.0 x 13.5 x 2.2 cm' }}</b></div>
        <div class="spec-cell"><small>Weight</small><b>{{ book.weight || '320g' }}</b></div>
      </div>

      <!-- SHARE BUTTONS -->
      <div class="share-strip">
        <span>Share title:</span>
        <a [href]="whatsappShareUrl" target="_blank" class="share-pill wa-share">💬 WhatsApp</a>
        <button class="share-pill link-share" (click)="copyLink()">🔗 Copy Link</button>
      </div>

    </div>
  </section>

  <!-- TABS SECTION -->
  <section class="container tabs-section modern-card">
    <div class="tab-header">
      <button [class.active]="activeTab === 'about'" (click)="activeTab = 'about'">About the Book</button>
      <button [class.active]="activeTab === 'author'" (click)="activeTab = 'author'">Author Profile</button>
      <button [class.active]="activeTab === 'reviews'" (click)="activeTab = 'reviews'">Reviews ({{ reviewsList.length }})</button>
      <button [class.active]="activeTab === 'delivery'" (click)="activeTab = 'delivery'">Delivery & Returns</button>
    </div>

    <!-- TAB 1: ABOUT -->
    <div class="tab-body" *ngIf="activeTab === 'about'">
      <h3 class="tab-head">Editorial Synopsis</h3>
      <p class="tab-desc">{{ book.description }}</p>
      <div class="highlight-quote">
        "A book that belongs on every collector's shelf — thoughtfully preserved and presented for modern readers."
      </div>
    </div>

    <!-- TAB 2: AUTHOR -->
    <div class="tab-body" *ngIf="activeTab === 'author'">
      <div class="author-profile-block">
        <div class="author-avatar">{{ book.author.slice(0, 1) }}</div>
        <div>
          <h3 class="tab-head">{{ book.author }}</h3>
          <p class="tab-desc">{{ book.authorBio || 'Celebrated literary figure with timeless contributions to Tamil and world literature.' }}</p>
          <a [routerLink]="['/authors']" [queryParams]="{q: book.author}" class="btn btn-outline btn-sm">VIEW ALL BOOKS BY AUTHOR ↗</a>
        </div>
      </div>
    </div>

    <!-- TAB 3: REVIEWS -->
    <div class="tab-body" *ngIf="activeTab === 'reviews'">
      <div class="reviews-split">
        <div class="histogram-panel">
          <div class="big-score">
            <span class="score-num">{{ book.rating }}</span>
            <div class="stars">★★★★★</div>
            <small>{{ reviewsList.length }} verified ratings</small>
          </div>
          <div class="hist-bars">
            <div class="hist-row" *ngFor="let h of histogram">
              <span>{{ h.stars }}★</span>
              <div class="bar-bg"><div class="bar-fill" [style.width]="h.pct + '%'"></div></div>
              <span>{{ h.pct }}%</span>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" (click)="openReviewModal()" style="margin-top: 20px; width: 100%;">WRITE A REVIEW</button>
        </div>

        <div class="reviews-list-panel">
          <div class="reviews-controls">
            <b>Reader Opinions</b>
            <select [(ngModel)]="reviewSort" (change)="sortReviews()" class="form-control" style="width: auto;">
              <option value="helpful">Sort: Most Helpful</option>
              <option value="newest">Sort: Newest First</option>
            </select>
          </div>

          <div class="review-items">
            @for (rev of reviewsList; track rev.id) {
              <div class="review-bubble">
                <div class="rev-top">
                  <div class="rev-user">
                    <span class="user-avatar-small">{{ rev.name.slice(0, 1) }}</span>
                    <div>
                      <b>{{ rev.name }}</b>
                      <span class="verified-badge" *ngIf="rev.verified">Verified Buyer ✓</span>
                    </div>
                  </div>
                  <span class="rev-date">{{ rev.date }}</span>
                </div>

                <div class="rev-stars">
                  <span *ngFor="let s of [1,2,3,4,5]" [class.filled]="s <= rev.rating">★</span>
                </div>
                <h4 class="rev-title">{{ rev.title }}</h4>
                <p class="rev-text">{{ rev.text }}</p>

                <div class="rev-helpful">
                  <span>Was this review helpful?</span>
                  <button class="helpful-btn" (click)="voteHelpful(rev)" [class.voted]="rev.voted">
                    👍 Helpful ({{ rev.helpfulCount }})
                  </button>
                </div>
              </div>
            } @empty {
              <div class="reviews-empty-state" role="status">
                <strong>No data available</strong>
                <p>No reader reviews yet for this edition.</p>
              </div>
            }
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 4: DELIVERY & RETURNS -->
    <div class="tab-body" *ngIf="activeTab === 'delivery'">
      <div class="policy-grid">
        <div class="policy-card modern-card">
          <h4>📦 Delivery Information</h4>
          <p>Review the available delivery options and charges during checkout.</p>
        </div>
        <div class="policy-card modern-card">
          <h4>🚚 Delivery Options</h4>
          <p>Delivery availability and charges depend on the destination address.</p>
        </div>
        <div class="policy-card modern-card">
          <h4>↩️ Returns and Order Help</h4>
          <p>Contact Raga Books support with your order details if a book arrives damaged or you need help with an order.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- MORE BY AUTHOR & RELATED SHELVES -->
  <section class="container shelves-area">
    <app-shelf-carousel [title]="'More by ' + book.author" [books]="authorBooks" viewAllLink="/books" />
    <app-shelf-carousel title="Readers also bought" [books]="relatedBooks" viewAllLink="/books" />
  </section>

  <!-- LOOK INSIDE SAMPLE MODAL -->
  <div class="modal-backdrop" *ngIf="showSampleModal" (click)="showSampleModal = false">
    <div class="sample-modal" (click)="$event.stopPropagation()">
      <div class="modal-head">
        <div>
          <h3>Look Inside: {{ book.titleTamil || book.title }}</h3>
          <small>Sample Pages Preview</small>
        </div>
        <button class="close-btn" (click)="showSampleModal = false">✕</button>
      </div>
      <div class="modal-content">
        <div class="sample-page" *ngFor="let page of samplePages; let idx = index">
          <div class="page-num">PAGE {{ idx + 1 }}</div>
          <p class="page-text">{{ page }}</p>
        </div>
      </div>
      <div class="modal-foot">
        <button class="btn btn-primary btn-sm" (click)="addToCart(); showSampleModal = false">Buy Complete Book</button>
      </div>
    </div>
  </div>

  <!-- WRITE REVIEW MODAL -->
  <div class="modal-backdrop" *ngIf="showReviewModal" (click)="showReviewModal = false">
    <div class="review-modal" (click)="$event.stopPropagation()">
      <div class="modal-head">
        <div>
          <h3>Write a Reader Review</h3>
          <small>Share your thoughts on {{ book.titleTamil || book.title }}</small>
        </div>
        <button class="close-btn" (click)="showReviewModal = false">✕</button>
      </div>

      <form (ngSubmit)="submitReview()" class="review-form">
        <div class="star-picker">
          <label>Your Rating *</label>
          <div class="pick-stars">
            <span *ngFor="let s of [1,2,3,4,5]" (click)="newReview.rating = s" [class.active]="s <= newReview.rating">★</span>
          </div>
        </div>

        <label>Your Name *
          <input class="form-control" [(ngModel)]="newReview.name" name="name" required placeholder="e.g. Meera S." />
        </label>

        <label>Review Headline *
          <input class="form-control" [(ngModel)]="newReview.title" name="title" required placeholder="e.g. A masterpiece of historical storytelling" />
        </label>

        <label>Review (Tamil or English) *
          <textarea class="form-control" [(ngModel)]="newReview.text" name="text" rows="4" required placeholder="Write your review here..."></textarea>
        </label>

        <button type="submit" class="btn btn-primary" style="width: 100%;">SUBMIT REVIEW</button>
      </form>
    </div>
  </div>

  <!-- MOBILE STICKY BOTTOM BAR -->
  <div class="mobile-sticky-bar" *ngIf="book.stock > 0">
    <div class="sticky-price-meta">
      <strong>{{ book.price | currency:'INR':'symbol':'1.0-0' }}</strong>
      <del>{{ book.mrp | currency:'INR':'symbol':'1.0-0' }}</del>
    </div>
    <div class="sticky-actions">
      <button class="btn btn-sm btn-primary" (click)="addToCart()">Add to Bag</button>
      <button class="btn btn-sm btn-gold" (click)="buyNow()">Buy Now</button>
    </div>
  </div>

</main>

<ng-template #missing>
  <div class="container empty-book modern-card">
    <h2>Book Not Found</h2>
    <p>The title you are looking for may have been moved or archived.</p>
    <a routerLink="/books" class="btn btn-primary">Explore Books Catalogue</a>
  </div>
</ng-template>
`,
  styles: [`
    .detail-page { padding: 28px 0 72px; background: var(--ivory); }
    .breadcrumb { font-size: 11.5px; color: var(--muted); margin-bottom: 24px; display: flex; align-items: center; gap: 6px; }
    .breadcrumb a { color: var(--forest); text-decoration: none; font-weight: 500; }
    .breadcrumb a:hover { color: var(--terra); }
    .breadcrumb .sep { color: #cfc4b5; }
    .cur-crumb { color: var(--gold-dark); font-weight: 700; }

    .product-section { display: grid; grid-template-columns: 440px 1fr; gap: 52px; align-items: flex-start; }

    /* GALLERY */
    .gallery-col { display: flex; flex-direction: column; gap: 16px; position: sticky; top: 100px; }
    .gallery-main {
      position: relative;
      background: #f7eee2;
      padding: 36px 30px;
      display: grid;
      place-items: center;
      border-radius: var(--radius-md);
      overflow: hidden;
      min-height: 500px;
      border: 1px solid var(--line);
    }
    .main-cover {
      width: min(88%, 320px);
      aspect-ratio: 2/3;
      object-fit: cover;
      box-shadow: -6px 16px 36px rgba(23, 51, 41, 0.22), 0 4px 8px rgba(0,0,0,0.08);
      transition: transform .35s ease;
      border-radius: 6px;
    }
    .gallery-main.zoomed .main-cover { transform: scale(1.06); }
    .spine-overlay {
      position: absolute;
      top: 0; bottom: 0; left: 0; width: 18px;
      background: linear-gradient(90deg, rgba(0,0,0,0.18) 0%, transparent 100%);
      pointer-events: none;
    }
    .edition-badge {
      position: absolute;
      bottom: 14px;
      left: 18px;
      font-size: 9.5px;
      letter-spacing: .14em;
      color: var(--forest);
      font-weight: 800;
      background: rgba(255, 255, 255, 0.85);
      padding: 4px 10px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--line);
    }

    .gallery-thumbs { display: flex; gap: 10px; align-items: center; }
    .thumb-btn { display: flex; align-items: center; gap: 6px; background: #fff; border: 1.5px solid var(--line); border-radius: var(--radius-sm); padding: 5px 12px; cursor: pointer; font-size: 11.5px; font-weight: 700; color: var(--forest); transition: all .2s; }
    .thumb-btn.active { border-color: var(--forest); background: #fbf7ee; }
    .thumb-btn img { width: 24px; height: 32px; object-fit: cover; border-radius: 2px; }
    .sample-btn { margin-left: auto; background: var(--forest); color: #fff; border: none; padding: 10px 16px; font-size: 11.5px; font-weight: 700; border-radius: var(--radius-pill); cursor: pointer; display: flex; align-items: center; gap: 6px; transition: background .2s; }
    .sample-btn:hover { background: var(--forest-2); }

    /* DETAILS */
    .details-col { display: flex; flex-direction: column; }
    .book-title { font: 700 clamp(28px, 3.8vw, 44px)/1.15 'Playfair Display', Georgia, serif; color: var(--forest); margin: 8px 0 4px; }
    .book-title-en { font-size: 16px; color: var(--muted); font-style: italic; margin-bottom: 10px; }
    .byline { font-size: 13.5px; color: var(--muted); margin-bottom: 18px; }
    .author-link { color: var(--terra); font-weight: 700; text-decoration: none; }
    .author-link:hover { text-decoration: underline; }
    .dot { margin: 0 8px; }

    .rating-row { display: flex; align-items: center; gap: 8px; margin-bottom: 22px; font-size: 12.5px; }
    .stars { color: #f59e0b; font-size: 16px; }
    .star { opacity: 0.3; }
    .star.filled { opacity: 1; }
    .rating-num { color: var(--forest); font-size: 14.5px; }
    .review-count { color: var(--muted); }
    .write-review-link { background: none; border: none; border-bottom: 1.5px solid var(--gold); color: var(--terra); font-size: 11.5px; font-weight: 700; cursor: pointer; padding-bottom: 1px; margin-left: 10px; }

    .price-box { background: #ffffff; padding: 18px 22px; margin-bottom: 22px; }
    .price-row { display: flex; align-items: baseline; gap: 14px; }
    .price-main { font: 800 36px 'Playfair Display', serif; color: var(--forest); }
    .price-mrp { font-size: 17px; color: var(--muted-light); }
    .discount-pill { background: #fff4ed; color: #ea580c; border: 1px solid #fed7aa; font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 4px; }
    .savings-note { font-size: 12px; color: var(--success); font-weight: 600; margin-top: 6px; }

    .stock-status { margin-bottom: 22px; }

    .purchase-actions { display: flex; align-items: center; gap: 12px; margin-bottom: 26px; flex-wrap: wrap; }
    .qty-stepper { display: flex; align-items: center; border: 1.5px solid var(--line); background: #fff; border-radius: var(--radius-sm); }
    .qty-stepper button { width: 36px; height: 42px; border: none; background: transparent; font-size: 18px; font-weight: 700; cursor: pointer; }
    .qty-stepper span { width: 36px; text-align: center; font-weight: 800; font-size: 14px; color: var(--forest); }
    .btn-cart { flex: 1.2; padding: 14px 20px; font-size: 12px; }
    .btn-buy-now { flex: 1; padding: 14px 20px; font-size: 12px; }
    .wish-toggle-btn { width: 44px; height: 44px; border-radius: var(--radius-sm); border: 1.5px solid var(--line); background: #fff; font-size: 20px; color: var(--terra); cursor: pointer; display: grid; place-items: center; transition: all .2s; }
    .wish-toggle-btn:hover { border-color: var(--terra); transform: scale(1.05); }

    .pincode-card { background: #ffffff; padding: 16px 20px; margin-bottom: 24px; }
    .pin-title { font-size: 12px; font-weight: 700; color: var(--forest); margin-bottom: 8px; }
    .pin-form { display: flex; gap: 8px; }
    .pin-form input { flex: 1; border: 1.5px solid var(--line); padding: 9px 12px; border-radius: var(--radius-xs); font-size: 12.5px; outline: none; }
    .pin-form button { background: var(--forest); color: #fff; border: none; padding: 0 18px; font-size: 11px; font-weight: 700; border-radius: var(--radius-xs); cursor: pointer; }
    .pin-result { font-size: 12px; color: var(--success); font-weight: 600; margin-top: 10px; display: flex; align-items: center; gap: 6px; }

    .meta-specs-table { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: 18px 0; margin-bottom: 22px; }
    .spec-cell small { display: block; font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: .08em; font-weight: 700; }
    .spec-cell b { display: block; font-size: 13px; color: var(--forest); margin-top: 2px; }

    .share-strip { display: flex; align-items: center; gap: 12px; font-size: 12px; color: var(--muted); }
    .share-pill { font-size: 11.5px; font-weight: 700; text-decoration: none; padding: 5px 12px; border-radius: var(--radius-pill); border: 1px solid var(--line); background: #fff; color: var(--forest); cursor: pointer; }
    .wa-share { color: #15803d; border-color: #bbf7d0; background: #f0fdf4; }

    /* TABS */
    .tabs-section { margin-top: 54px; background: #fff; overflow: hidden; }
    .tab-header { display: flex; background: #fbf7ee; border-bottom: 1px solid var(--line); overflow-x: auto; }
    .tab-header button { border: none; background: transparent; padding: 16px 26px; font-size: 13.5px; font-weight: 700; color: var(--muted); cursor: pointer; border-bottom: 2.5px solid transparent; transition: all .2s; }
    .tab-header button.active { color: var(--forest); border-bottom-color: var(--forest); background: #fff; }
    .tab-body { padding: 36px; }
    .tab-head { font: 700 20px 'Playfair Display'; color: var(--forest); margin-bottom: 12px; }
    .tab-desc { font-size: 14.5px; line-height: 1.85; color: var(--ink); margin-bottom: 20px; }
    .highlight-quote { font: italic 16px/1.7 'Playfair Display'; color: var(--terra); border-left: 3px solid var(--gold); padding-left: 20px; margin: 24px 0; }

    .author-profile-block { display: flex; gap: 24px; align-items: flex-start; }
    .author-avatar { width: 76px; height: 76px; border-radius: 50%; background: var(--gold); color: var(--forest); display: grid; place-items: center; font: 700 32px 'Playfair Display'; flex-shrink: 0; box-shadow: var(--shadow-sm); }

    /* REVIEWS */
    .reviews-split { display: grid; grid-template-columns: 280px 1fr; gap: 44px; }
    .histogram-panel { border-right: 1px solid var(--line); padding-right: 36px; }
    .big-score { text-align: center; margin-bottom: 24px; }
    .score-num { font: 700 52px 'Playfair Display'; color: var(--forest); }
    .hist-bars { display: flex; flex-direction: column; gap: 10px; }
    .hist-row { display: flex; align-items: center; gap: 10px; font-size: 12px; }
    .bar-bg { flex: 1; height: 8px; background: #eee7dc; border-radius: 4px; overflow: hidden; }
    .bar-fill { height: 100%; background: #f59e0b; border-radius: 4px; }

    .reviews-controls { display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; }
    .review-items { display: flex; flex-direction: column; gap: 24px; }
    .review-bubble { border-bottom: 1px solid var(--line); padding-bottom: 24px; }
    .rev-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
    .rev-user { display: flex; align-items: center; gap: 12px; }
    .user-avatar-small { width: 34px; height: 34px; border-radius: 50%; background: var(--forest); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 13px; }
    .verified-badge { font-size: 9.5px; font-weight: 700; color: #166534; background: #dcfce7; padding: 2px 8px; border-radius: 3px; margin-left: 8px; }
    .rev-date { font-size: 11px; color: var(--muted); }
    .rev-stars { color: #f59e0b; font-size: 14px; margin-bottom: 6px; }
    .rev-title { font: 700 16px 'Playfair Display'; color: var(--forest); margin: 0 0 6px; }
    .rev-text { font-size: 13.5px; line-height: 1.65; color: var(--ink); margin-bottom: 12px; }
    .rev-helpful { font-size: 11.5px; color: var(--muted); display: flex; align-items: center; gap: 10px; }
    .helpful-btn { border: 1px solid var(--line); background: #faf8f5; padding: 5px 12px; border-radius: 4px; font-size: 11.5px; cursor: pointer; }
    .helpful-btn.voted { background: #dcfce7; color: #166534; border-color: #86efac; font-weight: 700; }

    .policy-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
    .policy-card { background: #faf8f5; padding: 24px; }
    .policy-card h4 { font: 700 15px 'Playfair Display'; color: var(--forest); margin-bottom: 10px; }
    .policy-card p { font-size: 12.5px; color: var(--muted); line-height: 1.65; margin: 0; }

    .shelves-area { margin-top: 54px; }

    /* MODALS */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(14, 32, 25, 0.65); backdrop-filter: blur(6px); z-index: 10000; display: grid; place-items: center; padding: 20px; }
    .sample-modal, .review-modal { background: #fff; border-radius: var(--radius-md); max-width: 600px; width: 100%; max-height: 85vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: var(--shadow-xl); }
    .modal-head { display: flex; justify-content: space-between; align-items: center; padding: 20px 28px; border-bottom: 1px solid var(--line); background: #fbf7ee; }
    .modal-head h3 { font: 700 18px 'Playfair Display'; color: var(--forest); margin: 0; }
    .close-btn { border: none; background: transparent; font-size: 20px; cursor: pointer; color: var(--muted); }
    .modal-content { padding: 28px; overflow-y: auto; display: flex; flex-direction: column; gap: 20px; }
    .sample-page { border: 1px dashed var(--line); padding: 22px; border-radius: 6px; background: #fbf9f4; }
    .page-num { font-size: 10px; font-weight: 800; color: var(--gold-dark); letter-spacing: .12em; margin-bottom: 10px; }
    .page-text { font-size: 15px; line-height: 1.85; color: var(--ink); font-family: 'Playfair Display', serif; }
    .modal-foot { padding: 16px 28px; border-top: 1px solid var(--line); text-align: right; }

    .review-form { padding: 28px; display: flex; flex-direction: column; gap: 16px; }
    .star-picker { margin-bottom: 4px; }
    .pick-stars { font-size: 28px; color: #ccc; cursor: pointer; }
    .pick-stars span { transition: color .15s; }
    .pick-stars span.active { color: #f59e0b; }
    .review-form label { font-size: 12px; font-weight: 700; color: var(--forest); display: block; }

    /* MOBILE STICKY */
    .mobile-sticky-bar { display: none; position: fixed; bottom: 0; left: 0; right: 0; background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(10px); border-top: 1px solid var(--line); padding: 12px 20px; z-index: 999; box-shadow: 0 -4px 20px rgba(0,0,0,0.1); justify-content: space-between; align-items: center; }
    .sticky-price-meta strong { font-size: 22px; color: var(--forest); }
    .sticky-price-meta del { font-size: 12px; color: var(--muted); margin-left: 6px; }
    .sticky-actions { display: flex; gap: 10px; }

    .empty-book { padding: 60px 24px; text-align: center; margin-top: 40px; }
    .reviews-empty-state { padding: 28px 20px; text-align: center; background: #fbf9f4; border: 1px dashed var(--line); border-radius: 8px; color: var(--muted); }
    .reviews-empty-state strong { display: block; color: var(--forest); font: 700 15px 'Playfair Display', serif; margin-bottom: 4px; }
    .reviews-empty-state p { margin: 0; font-size: 12.5px; }

    @media (max-width: 960px) {
      .product-section { grid-template-columns: 1fr; gap: 36px; }
      .gallery-col { position: static; }
      .reviews-split { grid-template-columns: 1fr; gap: 28px; }
      .histogram-panel { border-right: none; border-bottom: 1px solid var(--line); padding-bottom: 28px; }
      .meta-specs-table { grid-template-columns: repeat(2, 1fr); }
      .policy-grid { grid-template-columns: 1fr; }
      .mobile-sticky-bar { display: flex; }
    }
  `]
})
export class BookDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private bookService = inject(BookService);
  private cart = inject(CartService);
  private toast = inject(ToastService);

  book?: Book;
  authorBooks: Book[] = [];
  relatedBooks: Book[] = [];

  activeImage: 'front' | 'back' = 'front';
  zoomed = false;
  activeTab: 'about' | 'author' | 'reviews' | 'delivery' = 'about';

  qty = 1;
  isWished = false;
  hasNotified = false;
  notifyContact = '';

  pincode = '';
  pinEstimate = '';

  showSampleModal = false;
  showReviewModal = false;

  reviewSort: 'helpful' | 'newest' = 'helpful';

  newReview = {
    rating: 5,
    name: '',
    title: '',
    text: ''
  };

  readonly fallbackCover = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='420' viewBox='0 0 300 420'%3E%3Crect width='300' height='420' fill='%23173329'/%3E%3Crect x='18' y='18' width='264' height='384' fill='none' stroke='%23c69b62' stroke-width='2'/%3E%3Ctext x='150' y='210' fill='%23c69b62' font-family='serif' font-size='28' text-anchor='middle'%3ERaga Books%3C/text%3E%3C/svg%3E";

  onCoverError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && img.src !== this.fallbackCover) {
      img.src = this.fallbackCover;
    }
  }

  histogram = [
    { stars: 5, pct: 0 },
    { stars: 4, pct: 0 },
    { stars: 3, pct: 0 },
    { stars: 2, pct: 0 },
    { stars: 1, pct: 0 }
  ];

  reviewsList: Review[] = [];

  private auth = inject(AuthService);
  private accountService = inject(AccountService);

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug') || '';
      this.bookService.getBookBySlug(slug).subscribe({
        next: (book) => {
          if (book) {
            this.book = book;
            this.bookService.getAuthors().subscribe(authors => {
              const author = authors.find(item => item.name === book.author);
              if (!author) { this.authorBooks = []; return; }
              this.bookService.loadBooks({ author: author.slug, limit: 8 }).subscribe(items => {
                this.authorBooks = items.filter(item => item.id !== book.id);
              });
            });
            this.bookService.loadBooks({ category: book.category, limit: 8 }).subscribe(items => {
              this.relatedBooks = items.filter(item => item.id !== book.id);
            });
            this.injectJsonLd(this.book);
            this.loadReviews(this.book.id);
          }
        },
        error: () => {
          this.book = this.bookService.getBySlug(slug);
        }
      });
    });
  }

  loadReviews(bookId: number) {
    this.bookService.getReviews(bookId).subscribe({
      next: (res) => {
        if (res?.items?.length) {
          const apiReviews: Review[] = res.items.map((r, i) => ({
            id: r.id || i + 1,
            name: r.reviewerName || 'Reader',
            rating: r.rating,
            date: new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
            title: r.title || 'Reader Review',
            text: r.body || '',
            verified: true,
            helpfulCount: 0
          }));
          this.reviewsList = apiReviews;
          const total = apiReviews.length;
          this.histogram = [5, 4, 3, 2, 1].map(stars => ({
            stars,
            pct: Math.round((apiReviews.filter(r => r.rating === stars).length / total) * 100)
          }));
          if (res.summary.averageRating && this.book) {
            this.book.rating = Math.round(Number(res.summary.averageRating) * 10) / 10;
            this.book.reviews = res.summary.reviewCount;
          }
        } else {
          this.reviewsList = [];
          this.histogram = [5, 4, 3, 2, 1].map(stars => ({ stars, pct: 0 }));
        }
      },
      error: () => {}
    });
  }

  get discount(): number {
    if (!this.book) return 0;
    return Math.round((1 - this.book.price / this.book.mrp) * 100);
  }

  get samplePages(): string[] {
    return this.book?.samplePages || [];
  }

  get whatsappShareUrl(): string {
    const text = encodeURIComponent(`Look at this book on Raga Books: ${this.book?.title} - ${window.location.href}`);
    return `https://api.whatsapp.com/send?text=${text}`;
  }

  checkPincode() {
    const clean = this.pincode.trim();
    if (!clean || clean.length !== 6 || !/^\d+$/.test(clean)) {
      this.toast.show('Please enter a valid 6-digit Indian PIN code.', 'error');
      return;
    }
    const isTN = /^6[0-4]\d{4}$/.test(clean);
    const weightGrams = this.book?.weightGrams || parseWeightGrams(this.book?.weight) || 320;
    const weightStr = weightGrams >= 1000 ? `${(weightGrams / 1000).toFixed(2)}kg` : `${weightGrams}g`;

    let fee = 40;
    let zone = 'Tamil Nadu (Local)';
    if (isTN) {
      fee = weightGrams <= 500 ? 40 : 40 + Math.ceil((weightGrams - 500) / 500) * 20;
    } else {
      if (/^(5[0-3]|5[6-9]|6[7-9])/.test(clean)) {
        zone = 'South Zone (Interstate)';
        fee = 60 + (weightGrams > 500 ? Math.ceil((weightGrams - 500) / 500) * 30 : 0);
      } else if (/^(3[6-9]|4[0-9])/.test(clean)) {
        zone = 'West & Central Zone';
        fee = 80 + (weightGrams > 500 ? Math.ceil((weightGrams - 500) / 500) * 40 : 0);
      } else if (/^(1[1-6]|2[0-8]|3[0-4])/.test(clean)) {
        zone = 'North Zone';
        fee = 100 + (weightGrams > 500 ? Math.ceil((weightGrams - 500) / 500) * 50 : 0);
      } else {
        zone = 'East & North-East Zone';
        fee = 120 + (weightGrams > 500 ? Math.ceil((weightGrams - 500) / 500) * 60 : 0);
      }
    }

    const date = new Date();
    date.setDate(date.getDate() + (isTN ? 2 : 4));
    const dateStr = date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    this.pinEstimate = `Estimated delivery to PIN ${clean} (${zone}) by ${dateStr} • Courier: ₹${fee} (Weight: ${weightStr}) • FREE on orders above ₹2,000`;
    this.toast.show(`Delivery to PIN ${clean}: ₹${fee} courier charge (${weightStr})`, 'success');
  }

  addToCart() {
    if (!this.book) return;
    for (let i = 0; i < this.qty; i++) {
      this.cart.add(this.book);
    }
    this.toast.show(`Added ${this.qty} copy of "${this.book.titleTamil || this.book.title}" to bag!`, 'success');
  }

  buyNow() {
    if (!this.book) return;
    this.cart.add(this.book);
    this.router.navigate(['/checkout']);
  }

  preOrder() {
    if (!this.book) return;
    this.cart.add(this.book);
    this.toast.show(`Pre-order placed for "${this.book.titleTamil || this.book.title}"! Dispatches on ${this.book.expectedDate || 'official launch'}.`, 'success');
  }

  toggleWish() {
    this.isWished = !this.isWished;
    if (this.book && this.auth.token()) {
      const request$ = this.isWished
        ? this.accountService.addToWishlist(this.book.id)
        : this.accountService.removeFromWishlist(this.book.id);
      request$.subscribe({
        next: (res) => {
          const fallback = this.isWished ? 'Saved to your wishlist ♥' : 'Removed from wishlist';
          this.toast.show(this.toast.extractSuccessMessage(res, fallback), this.isWished ? 'success' : 'info');
        },
        error: (err) => {
          this.isWished = !this.isWished;
          this.toast.fromApiError(err, 'Unable to update wishlist.');
        }
      });
      return;
    }
    this.toast.show(this.isWished ? 'Saved to your wishlist ♥' : 'Removed from wishlist', 'info');
  }

  notifyMe() {
    this.hasNotified = true;
    this.toast.show('Restock alert set! We will notify you when copies arrive.', 'success');
  }

  submitNotify() {
    if (!this.notifyContact) {
      this.toast.show('Please enter your email or WhatsApp number.', 'error');
      return;
    }
    this.hasNotified = true;
    this.toast.show(`Restock alert set for ${this.notifyContact}!`, 'success');
  }

  copyLink() {
    navigator.clipboard?.writeText(window.location.href);
    this.toast.show('Book link copied to clipboard!', 'success');
  }

  openReviewModal() {
    this.showReviewModal = true;
  }

  submitReview() {
    if (!this.newReview.title || !this.newReview.text) {
      this.toast.show('Please fill in all review fields.', 'error');
      return;
    }

    if (!this.book || !this.auth.token()) {
      this.toast.show('Please sign in to submit a book review.', 'error');
      return;
    }

    const toastId = this.toast.loading('Submitting your book review...');
    this.bookService.submitReview(this.book.id, this.newReview.rating, this.newReview.title, this.newReview.text).subscribe({
      next: (res) => {
        this.showReviewModal = false;
        this.newReview = { rating: 5, name: '', title: '', text: '' };
        this.toast.resolve(
          toastId,
          this.toast.extractSuccessMessage(res, 'Review submitted! It will appear once approved by moderators.'),
          'success'
        );
      },
      error: (err) => {
        this.toast.resolve(
          toastId,
          this.toast.extractErrorMessage(err, 'Could not submit review.'),
          'error'
        );
      }
    });
  }

  voteHelpful(rev: Review) {
    if (rev.voted) return;
    rev.helpfulCount++;
    rev.voted = true;
    this.toast.show('Thank you for your feedback!', 'success');
  }

  sortReviews() {
    if (this.reviewSort === 'helpful') {
      this.reviewsList.sort((a, b) => b.helpfulCount - a.helpfulCount);
    } else {
      this.reviewsList.sort((a, b) => b.id - a.id);
    }
  }

  private injectJsonLd(book: Book) {
    try {
      const scriptId = 'json-ld-book';
      let existing = document.getElementById(scriptId);
      if (existing) existing.remove();

      const schema = {
        '@context': 'https://schema.org',
        '@type': 'Book',
        'name': book.title,
        'author': { '@type': 'Person', 'name': book.author },
        'isbn': book.isbn,
        'numberOfPages': book.pages,
        'inLanguage': book.language,
        'publisher': { '@type': 'Organization', 'name': book.publisher },
        'offers': {
          '@type': 'Offer',
          'price': book.price,
          'priceCurrency': 'INR',
          'availability': book.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
        }
      };

      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.text = JSON.stringify(schema);
      document.head.appendChild(script);
    } catch {}
  }
}
