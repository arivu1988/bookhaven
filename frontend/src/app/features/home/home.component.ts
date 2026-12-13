import { Component, inject, signal, computed, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BookService } from '../../core/services/book.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { ShelfCarouselComponent } from '../../shared/components/shelf-carousel/shelf-carousel.component';
import { Book } from '../../core/models/book.model';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, ShelfCarouselComponent, FormsModule],
  template: `
<!-- ═══════════ DYNAMIC HERO SHOWCASE CAROUSEL ═══════════ -->
<section class="hero-carousel-stage" (mouseenter)="pauseCarousel()" (mouseleave)="resumeCarousel()">

  @if (heroSlides().length > 0) {
    <!-- Slide Counter Badge -->
    <div class="carousel-meta-badge">
      <span class="meta-dot">●</span>
      <span class="meta-count">0{{ activeSlideIndex() + 1 }} / 0{{ heroSlides().length }}</span>
      <span class="meta-sep">·</span>
      <span class="meta-theme">{{ heroSlides()[activeSlideIndex()].heading }}</span>
    </div>

    <div
      class="slides-track"
      [style.width.%]="heroSlides().length * 100"
      [style.transform]="trackTransform()"
    >
      @for (slide of heroSlides(); track slide.id; let i = $index) {
        <div
          class="hero-slide"
          [ngClass]="'slide-' + slide.theme"
          [style.flexBasis.%]="100 / heroSlides().length"
          [style.width.%]="100 / heroSlides().length"
          [style.maxWidth.%]="100 / heroSlides().length"
        >
          <div class="slide-ambient-glow" [ngClass]="'glow-' + slide.theme"></div>
          <div class="container slide-layout">
            <div class="hero-content">
              <div class="hero-pill-tag" [ngClass]="'tag-' + slide.theme">
                <span class="tag-sparkle">✦</span>
                <span>{{ slide.subheading || ('FEATURED COLLECTION · SLOT #' + slide.sortOrder) }}</span>
              </div>
              <h1 class="hero-heading">
                {{ slide.heading }}
                <span class="heading-italic">
                  {{ slide.bookSubtitle && slide.bookSubtitle !== slide.bookTitle ? (slide.bookSubtitle + ' · ' + slide.bookTitle) : slide.bookTitle }}
                </span>
              </h1>
              <p class="hero-paragraph">
                {{ slide.description || slide.bookDescription || ('Featuring ' + slide.bookTitle + (slide.bookAuthor ? ' by ' + slide.bookAuthor : '') + ' — curated in our Raga Books showcase.') }}
              </p>
              <div class="hero-cta-group">
                <a [routerLink]="['/books', slide.bookSlug]" class="btn btn-gold btn-pill hero-btn">
                  <span>{{ (slide.ctaLabel || 'Explore This Book') | uppercase }} ↗</span>
                </a>
                <a routerLink="/books" class="btn btn-outline-light btn-pill hero-btn">
                  <span>Browse Full Catalog</span>
                </a>
              </div>
              <div class="hero-spec-strip">
                <div class="spec-node">
                  <span class="spec-val">₹{{ toRupees(slide.bookPricePaise) }}</span>
                  <span class="spec-lbl">Special Price</span>
                </div>
                <div class="spec-divider"></div>
                <div class="spec-node">
                  <span class="spec-val">{{ slide.bookAuthor || 'Featured Author' }}</span>
                  <span class="spec-lbl">Author</span>
                </div>
                <div class="spec-divider"></div>
                <div class="spec-node">
                  <span class="spec-val">{{ slide.bookPublisher || (slide.bookFormat | titlecase) }}</span>
                  <span class="spec-lbl">Edition &amp; Imprint</span>
                </div>
              </div>
            </div>

            <!-- 3D Book Stage -->
            <div class="hero-visual-col">
              <a [routerLink]="['/books', slide.bookSlug]" class="book-3d-stage" [attr.aria-label]="slide.bookTitle" style="text-decoration: none;">
                <div class="stacked-volume vol-4"></div>
                <div class="stacked-volume vol-3"></div>
                <div class="stacked-volume vol-2"></div>

                <div class="book-3d-model" [ngClass]="slide.theme + '-book-theme'">
                  <div class="book-spine">
                    <span class="spine-gold-line top"></span>
                    <span class="spine-text">{{ (slide.bookSubtitle || slide.bookTitle) | slice:0:32 }}</span>
                    <span class="spine-gold-line bottom"></span>
                  </div>
                  <div class="book-front-cover">
                    <div class="cover-filigree-border">
                      <div class="inner-border">
                        <div class="crest-emblem">
                          @if (slide.theme === 'world') {
                            <svg viewBox="0 0 100 100" class="crest-svg" fill="none" stroke="currentColor">
                              <circle cx="50" cy="50" r="44" stroke-width="1.5" stroke-dasharray="3,2"/>
                              <circle cx="50" cy="50" r="36" stroke-width="2"/>
                              <polygon points="50,14 54,40 80,44 56,52 50,84 44,52 20,44 46,40" fill="currentColor" fill-opacity="0.85"/>
                              <circle cx="50" cy="50" r="4.5" fill="#ffffff"/>
                            </svg>
                          } @else if (slide.theme === 'kids') {
                            <svg viewBox="0 0 100 100" class="crest-svg" fill="none" stroke="currentColor">
                              <circle cx="50" cy="50" r="42" stroke-width="1.8" stroke-dasharray="4,2"/>
                              <path d="M52 20 A 26 26 0 0 0 74 60 A 26 26 0 1 1 52 20 Z" fill="currentColor" fill-opacity="0.85"/>
                              <polygon points="34,36 36,41 41,41 37,45 39,50 34,47 30,50 31,45 28,41 33,41" fill="#fed7aa"/>
                            </svg>
                          } @else {
                            <svg viewBox="0 0 100 100" class="crest-svg" fill="currentColor">
                              <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="4,2"/>
                              <path d="M50 15 L53 35 L70 25 L58 40 L78 45 L60 52 L80 65 L58 65 L65 85 L50 72 L35 85 L42 65 L20 65 L40 52 L22 45 L42 40 L30 25 L47 35 Z"/>
                            </svg>
                          }
                        </div>
                        <div class="cover-tamil-title">{{ slide.bookSubtitle || slide.bookTitle }}</div>
                        <div class="cover-en-title">{{ slide.bookTitle | uppercase }}</div>
                        <div class="cover-vol-badge">{{ slide.heading }}</div>
                        <div class="cover-author">{{ slide.bookAuthor || 'Raga Books Featured Edition' }}</div>
                        <div class="cover-footer-imprint">{{ (slide.bookPublisher || 'RAGA BOOKS CLASSICS') | uppercase }}</div>
                      </div>
                    </div>
                    <div
                      class="silk-ribbon"
                      [ngClass]="slide.theme === 'world' ? 'ribbon-gold' : (slide.theme === 'kids' ? 'ribbon-teal' : 'ribbon-red')"
                    ></div>
                  </div>
                  <div class="book-pages-edge"></div>
                </div>

                <div class="floating-seal" [ngClass]="slide.theme + '-seal'">
                  <span class="seal-icon">✦</span>
                  <span class="seal-main">SLOT 0{{ slide.sortOrder }}</span>
                  <span class="seal-sub">FEATURED</span>
                </div>
              </a>
            </div>
          </div>
        </div>
      }
    </div>

    @if (heroSlides().length > 1) {
      <!-- Glassmorphic Carousel Navigation Arrows -->
      <button class="stage-nav-arrow arrow-prev" (click)="prevSlide()" aria-label="Previous slide">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>
      <button class="stage-nav-arrow arrow-next" (click)="nextSlide()" aria-label="Next slide">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
      </button>
    }

    <!-- Interactive Ordered Selector Tabs Bar -->
    <div class="story-tabs-bar">
      <div
        class="container story-tabs-inner"
        [style.gridTemplateColumns]="'repeat(' + heroSlides().length + ', minmax(0, 1fr))'"
      >
        @for (slide of heroSlides(); track slide.id; let i = $index) {
          <button
            class="story-tab-btn"
            [class.active]="i === activeSlideIndex()"
            (click)="goToSlide(i)"
            [title]="slide.heading + ' — ' + slide.bookTitle"
          >
            <span class="tab-index">0{{ slide.sortOrder }}</span>
            <div class="tab-text-group">
              <span class="tab-title">{{ slide.heading }}</span>
              <span class="tab-subtitle">{{ slide.bookTitle }}</span>
            </div>
            <div class="tab-active-bar" *ngIf="i === activeSlideIndex()"></div>
          </button>
        }
      </div>
    </div>
  } @else if (!heroSlidesLoaded()) {
    <div class="hero-slide slide-chola" style="flex: 0 0 100%; width: 100%; max-width: 100%;">
      <div class="slide-ambient-glow glow-chola"></div>
      <div class="container slide-layout">
        <div class="hero-content">
          <div class="hero-pill-tag tag-chola">
            <span class="tag-sparkle">✦</span>
            <span>LOADING FEATURED SHOWCASE...</span>
          </div>
          <h1 class="hero-heading">
            Raga Books
            <span class="heading-italic">Curated Literary Editions</span>
          </h1>
        </div>
      </div>
    </div>
  } @else {
    <div class="hero-slide slide-chola" style="flex: 0 0 100%; width: 100%; max-width: 100%;">
      <div class="slide-ambient-glow glow-chola"></div>
      <div class="container slide-layout">
        <div class="hero-content">
          <div class="hero-pill-tag tag-chola">
            <span class="tag-sparkle">✦</span>
            <span>CURATED TAMIL &amp; WORLD LITERATURE</span>
          </div>
          <h1 class="hero-heading">
            Raga Books
            <span class="heading-italic">Stories Worth Keeping</span>
          </h1>
          <p class="hero-paragraph">
            Explore authentic Tamil heritage editions, modern fiction, and world literature from trusted imprints. Configure up to 5 featured books for this showcase in the Admin Console.
          </p>
          <div class="hero-cta-group">
            <a routerLink="/books" class="btn btn-gold btn-pill hero-btn">
              <span>BROWSE FULL CATALOG ↗</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  }
</section>

<!-- ═══════════ CATEGORY SHOWCASE ═══════════ -->
<section class="section container">
  <div class="section-head">
    <div>
      <div class="eyebrow">EXPLORE BY GENRE</div>
      <h2 class="section-title">Curated Book Shelves</h2>
      <div class="gold-rule"></div>
    </div>
    <a routerLink="/books" class="view-all-link">Browse Full Catalog ↗</a>
  </div>

  <div class="category-grid" *ngIf="categories.length > 0; else noCategories">
    <a *ngFor="let cat of categories" routerLink="/books" [queryParams]="{category: cat.name}" class="cat-card modern-card">
      <div class="cat-icon-bubble">{{cat.icon}}</div>
      <div class="cat-info">
        <span class="cat-name">{{cat.name}}</span>
        <span class="cat-sub">{{cat.sub}}</span>
      </div>
      <span class="cat-arrow">→</span>
    </a>
  </div>
  <ng-template #noCategories>
    <div class="section-empty-state" role="status">No data available</div>
  </ng-template>
</section>

<!-- ═══════════ FEATURED SHELVES ═══════════ -->
<div class="container">
  <app-shelf-carousel title="New Releases 2026" [books]="newReleases" viewAllLink="/books"></app-shelf-carousel>
</div>

<div class="container">
  <!-- Personalized shelf: show user's name when logged in -->
  @if (authService.currentUser()) {
    <app-shelf-carousel [title]="pickedForYouTitle" [books]="pickedForYou" viewAllLink="/books"></app-shelf-carousel>
  } @else {
    <app-shelf-carousel title="Popular Picks" [books]="pickedForYou" viewAllLink="/books"></app-shelf-carousel>
  }
</div>

<div class="container" *ngIf="recentBooks.length > 0">
  <app-shelf-carousel title="Recently Viewed by You" [books]="recentBooks" viewAllLink="/books"></app-shelf-carousel>
</div>

<div class="container">
  <app-shelf-carousel title="Discover More Books" [books]="trending" viewAllLink="/books"></app-shelf-carousel>
</div>

<!-- ═══════════ EDITORIAL STORYTELLING BANNER ═══════════ -->
<section class="editorial-feature">
  <div class="container editorial-inner">
    <div class="editorial-visual">
      <div class="editorial-img-wrap">
        <img src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=1000&auto=format&fit=crop&q=85" alt="Books arranged on library shelves" class="editorial-img">
        <div class="editorial-badge">RAGA BOOKS · CHENNAI</div>
      </div>
    </div>
    <div class="editorial-content">
      <div class="eyebrow" style="color: var(--gold-light);">OUR LITERARY PHILOSOPHY</div>
      <h2 class="editorial-heading">For every reader,<br><em>a sanctuary to belong.</em></h2>
      <p class="editorial-body">
        Explore Tamil literature and translated works alongside books in other languages. Search the catalogue by title, author, subject, publisher, language, or ISBN.
      </p>
      <div class="editorial-perks">
        <div class="perk-item">
          <span class="perk-check">✓</span>
          <span>Book and edition details in one place</span>
        </div>
        <div class="perk-item">
          <span class="perk-check">✓</span>
          <span>Browse books by author, publisher, and subject</span>
        </div>
        <div class="perk-item">
          <span class="perk-check">✓</span>
          <span>Delivery choices are shown during checkout</span>
        </div>
      </div>
      <a routerLink="/books" class="btn btn-gold btn-pill" style="margin-top: 24px;">
        DISCOVER YOUR NEXT READ ↗
      </a>
    </div>
  </div>
</section>

<!-- ═══════════ AUTHOR SPOTLIGHT ═══════════ -->
<section class="section container">
  <div class="section-head">
    <div>
      <div class="eyebrow">VOICES OF LITERATURE</div>
      <h2 class="section-title">Author Spotlight</h2>
      <div class="gold-rule"></div>
    </div>
    <a routerLink="/authors" class="view-all-link">Browse Authors ↗</a>
  </div>

  <div class="author-grid" *ngIf="authors.length > 0; else noAuthors">
    <a
      *ngFor="let a of authors; let i = index"
      routerLink="/books"
      [queryParams]="{q: a.name}"
      class="author-card modern-card"
      [style.animation-delay.ms]="i * 70"
    >
      <div class="author-card-accent"></div>
      <div class="author-avatar-wrap">
        <div class="author-medallion">
          <span>{{ a.name.slice(0, 1) }}</span>
        </div>
        <div class="author-gold-ring"></div>
        <span class="author-quill-badge" aria-hidden="true">✦</span>
      </div>
      <h3 class="author-name">{{ a.name }}</h3>
      <span class="author-count-pill">
        {{ a.books }} {{ a.books === 1 ? 'Work' : 'Works' }} Curated
      </span>
      <p class="author-bio-snippet" *ngIf="a.bio">{{ a.bio }}</p>
      <span class="author-cta">
        <span>View Works</span>
        <span class="cta-arrow">→</span>
      </span>
    </a>
  </div>
  <ng-template #noAuthors>
    <div class="section-empty-state" role="status">No data available</div>
  </ng-template>
</section>

<!-- ═══════════ AWARD WINNING SHELF ═══════════ -->
<div class="section-alt">
  <div class="container">
    <app-shelf-carousel title="Books to Explore" [books]="awardWinning" viewAllLink="/books"></app-shelf-carousel>
  </div>
</div>

<!-- ═══════════ FEATURED HERITAGE PUBLISHERS ═══════════ -->
<section class="section container">
  <div class="section-head">
    <div>
      <div class="eyebrow">DISTINGUISHED IMPRINTS</div>
      <h2 class="section-title">Heritage Publishers</h2>
      <div class="gold-rule"></div>
    </div>
    <a routerLink="/publishers" class="view-all-link">All Publishers ↗</a>
  </div>

  <div class="publisher-grid" *ngIf="publishers.length > 0; else noPublishers">
    <a
      *ngFor="let p of publishers; let i = index"
      routerLink="/books"
      [queryParams]="{q: p.name}"
      class="publisher-card modern-card"
      [style.animation-delay.ms]="i * 70"
    >
      <div class="pub-crest-wrap" aria-hidden="true">
        <svg class="pub-crest-svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 11L16 5L28 11H4Z" />
          <path d="M6 25H26" />
          <path d="M4 28H28" />
          <path d="M8 11V25" />
          <path d="M13.3 11V25" />
          <path d="M18.7 11V25" />
          <path d="M24 11V25" />
        </svg>
      </div>
      <span class="pub-title">{{ p.name }}</span>
      <p class="pub-desc" *ngIf="p.description">{{ p.description }}</p>
      <span class="pub-count-badge" *ngIf="p.bookCount > 0">
        {{ p.bookCount }} {{ p.bookCount === 1 ? 'Edition' : 'Editions' }}
      </span>
      <span class="pub-link-text">
        <span>Explore Imprint</span>
        <span class="cta-arrow">→</span>
      </span>
    </a>
  </div>
  <ng-template #noPublishers>
    <div class="section-empty-state" role="status">No data available</div>
  </ng-template>
</section>

<!-- ═══════════ INSPIRATIONAL QUOTE BAND ═══════════ -->
<section class="quote-section">
  <div class="container quote-inner">
    <div class="quote-glyph">“</div>
    <blockquote class="quote-text">
      A reader lives a thousand lives before he dies. The man who never reads lives only one.
    </blockquote>
    <div class="quote-author">— GEORGE R.R. MARTIN &nbsp;·&nbsp; A RAGA BOOKS READING NOTE</div>
  </div>
</section>

<!-- ═══════════ NEWSLETTER REGISTRY STRIP ═══════════ -->
<section class="newsletter-section">
  <div class="container newsletter-box">
    <div class="news-copy">
      <span class="news-eyebrow">JOIN THE READERS GUILD</span>
      <h3>Stay connected to literary dispatches</h3>
      <p>Receive weekly curate lists, author interviews, and first access to limited editions. No spam.</p>
    </div>
    <form class="news-form" (submit)="subscribeNewsletter($event)">
      <div class="news-input-wrap">
        <input
          type="email"
          [(ngModel)]="newsletterEmail"
          name="email"
          placeholder="Enter your email address..."
          class="news-input"
          [attr.aria-label]="'Email address'"
        />
        <button type="submit" class="news-btn">Subscribe</button>
      </div>
      <label class="news-consent">
        <input type="checkbox" [(ngModel)]="newsletterConsent" name="consent">
        <span>I agree to the <a routerLink="/privacy">Privacy Policy</a> and consent to receiving reading recommendations.</span>
      </label>
      <div class="news-success" *ngIf="newsletterSent()">
        ✓ Welcome to Raga Books! Check your inbox for the welcome gift.
      </div>
    </form>
  </div>
</section>
  `,
  styles: [`
/* ═══════════ UNIQUE 3D EDITORIAL HERO STAGE ═══════════ */
.hero-carousel-stage {
  position: relative;
  overflow: hidden;
  min-height: 580px;
  background: #0d1e17;
  color: #ffffff;
}

/* Slide Counter Meta Badge */
.carousel-meta-badge {
  position: absolute;
  top: 24px;
  right: 32px;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(13, 30, 23, 0.7);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(201, 152, 82, 0.35);
  border-radius: var(--radius-pill);
  padding: 6px 16px;
  font-size: 11px;
  letter-spacing: .08em;
}
.meta-dot { color: var(--gold); font-size: 8px; }
.meta-count { font-weight: 800; color: #ffffff; }
.meta-sep { color: rgba(255, 255, 255, 0.3); }
.meta-theme {
  color: var(--gold-light);
  font-weight: 600;
  text-transform: uppercase;
  max-width: 240px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Track */
.slides-track {
  display: flex;
  transition: transform .65s cubic-bezier(0.16, 1, 0.3, 1);
  will-change: transform;
}

/* Slide Bases */
.hero-slide {
  flex: 0 0 auto;
  box-sizing: border-box;
  position: relative;
  min-height: 580px;
  display: flex;
  align-items: center;
  padding: 60px 0 90px;
}
.slide-chola {
  background: radial-gradient(ellipse at 75% 50%, rgba(201, 152, 82, 0.24) 0%, rgba(17, 49, 35, 0.98) 50%, #0d2218 100%);
}
.slide-world {
  background: radial-gradient(ellipse at 75% 50%, rgba(59, 130, 246, 0.22) 0%, rgba(14, 30, 48, 0.98) 50%, #091420 100%);
}
.slide-kids {
  background: radial-gradient(ellipse at 75% 50%, rgba(245, 158, 11, 0.24) 0%, rgba(54, 28, 16, 0.98) 50%, #1e1008 100%);
}

.slide-ambient-glow {
  position: absolute;
  top: 50%;
  right: 15%;
  transform: translateY(-50%);
  width: 440px;
  height: 440px;
  border-radius: 50%;
  pointer-events: none;
  filter: blur(80px);
  opacity: 0.45;
}
.glow-chola { background: #c99852; }
.glow-world { background: #38bdf8; }
.glow-kids  { background: #f97316; }

/* Layout */
.slide-layout {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  align-items: center;
  gap: 52px;
  position: relative;
  z-index: 10;
}

/* Content Left */
.hero-content {
  display: flex;
  flex-direction: column;
}
.hero-pill-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  border-radius: var(--radius-pill);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: .14em;
  text-transform: uppercase;
  margin-bottom: 16px;
  width: max-content;
}
.tag-chola { background: rgba(201, 152, 82, 0.2); border: 1px solid var(--gold); color: var(--gold-light); }
.tag-world { background: rgba(56, 189, 248, 0.2); border: 1px solid #38bdf8; color: #bae6fd; }
.tag-kids  { background: rgba(249, 115, 22, 0.2); border: 1px solid #fb923c; color: #fed7aa; }
.tag-sparkle { font-size: 12px; }

.hero-heading {
  font: 700 clamp(38px, 4.8vw, 60px)/1.12 'Playfair Display', Georgia, serif;
  color: #ffffff;
  margin: 0 0 16px;
  letter-spacing: -0.02em;
}
.heading-italic {
  display: block;
  font-style: italic;
  font-weight: 400;
  color: var(--gold-light);
  font-size: 0.85em;
  margin-top: 4px;
}
.hero-paragraph {
  font-size: 15.5px;
  line-height: 1.8;
  color: #d1d8d4;
  max-width: 500px;
  margin-bottom: 30px;
}
.hero-cta-group {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 34px;
}
.hero-btn {
  padding: 14px 28px;
  font-size: 12px;
  letter-spacing: .08em;
}
.btn-outline-light {
  background: transparent;
  color: #ffffff;
  border: 1.5px solid rgba(255, 255, 255, 0.4);
}
.btn-outline-light:hover {
  background: rgba(255, 255, 255, 0.15);
  border-color: #ffffff;
  color: #ffffff;
}

/* Stats */
.hero-spec-strip {
  display: flex;
  align-items: center;
  gap: 24px;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
}
.spec-node { display: flex; flex-direction: column; }
.spec-val { font: 700 17px 'Playfair Display', serif; color: #ffffff; line-height: 1.1; }
.spec-lbl { font-size: 11px; color: #a3adab; margin-top: 2px; }
.spec-divider { width: 1px; height: 26px; background: rgba(255, 255, 255, 0.15); }

/* ═══════════ 3D BOOK STAGE SHOWCASE ═══════════ */
.hero-visual-col {
  display: flex;
  justify-content: center;
  align-items: center;
}
.book-3d-stage {
  position: relative;
  width: 290px;
  height: 410px;
  perspective: 1200px;
}

/* Stacked companion volumes behind hero book */
.stacked-volume {
  position: absolute;
  top: 0;
  left: 0;
  width: 270px;
  height: 390px;
  border-radius: 8px;
  box-shadow: -8px 12px 28px rgba(0,0,0,0.4);
  pointer-events: none;
}
.vol-4 {
  background: #091a13;
  transform: translate3d(24px, -18px, -60px) rotateZ(4deg);
  opacity: 0.6;
}
.vol-3 {
  background: #112a20;
  transform: translate3d(16px, -12px, -40px) rotateZ(2.5deg);
  opacity: 0.75;
}
.vol-2 {
  background: #1a3c2e;
  transform: translate3d(8px, -6px, -20px) rotateZ(1deg);
  opacity: 0.9;
}

/* Slide Specific Stacked Volumes */
.slide-world .vol-4 { background: #071526; }
.slide-world .vol-3 { background: #0c213b; }
.slide-world .vol-2 { background: #13335b; }

.slide-kids .vol-4 { background: #260d05; }
.slide-kids .vol-3 { background: #3d170b; }
.slide-kids .vol-2 { background: #5c2311; }

/* Main 3D Model */
.book-3d-model {
  position: relative;
  width: 270px;
  height: 390px;
  border-radius: 8px;
  display: flex;
  box-shadow: -16px 24px 50px rgba(0, 0, 0, 0.5), 0 4px 12px rgba(0, 0, 0, 0.3);
  transform: rotateY(-18deg) rotateX(6deg);
  transition: transform .45s cubic-bezier(0.16, 1, 0.3, 1), box-shadow .45s ease;
  transform-style: preserve-3d;
  cursor: pointer;
}
.book-3d-stage:hover .book-3d-model {
  transform: rotateY(-6deg) rotateX(2deg) translateY(-8px);
  box-shadow: -22px 32px 65px rgba(0, 0, 0, 0.6);
}

/* Themes */
.chola-book-theme {
  background: linear-gradient(135deg, #133928 0%, #0d261a 100%);
  border: 1px solid rgba(201, 152, 82, 0.4);
}
.world-book-theme {
  background: linear-gradient(135deg, #0f2845 0%, #081729 100%);
  border: 1px solid rgba(56, 189, 248, 0.45);
}
.kids-book-theme {
  background: linear-gradient(135deg, #482114 0%, #29120a 100%);
  border: 1px solid rgba(251, 146, 60, 0.45);
}

/* Theme Accents for World Lit & Children */
.slide-world .cover-filigree-border {
  border-color: rgba(56, 189, 248, 0.65);
  box-shadow: inset 0 0 16px rgba(56, 189, 248, 0.15);
}
.slide-world .inner-border {
  border-color: rgba(56, 189, 248, 0.45);
}
.slide-world .crest-emblem {
  color: #38bdf8;
}
.slide-world .cover-vol-badge {
  background: #38bdf8;
  color: #082f49;
}
.slide-world .cover-en-title {
  color: #bae6fd;
}
.slide-world .cover-footer-imprint {
  color: #7dd3fc;
}

.slide-kids .cover-filigree-border {
  border-color: rgba(251, 146, 60, 0.65);
  box-shadow: inset 0 0 16px rgba(251, 146, 60, 0.15);
}
.slide-kids .inner-border {
  border-color: rgba(251, 146, 60, 0.45);
}
.slide-kids .crest-emblem {
  color: #fb923c;
}
.slide-kids .cover-vol-badge {
  background: #fb923c;
  color: #431407;
}
.slide-kids .cover-en-title {
  color: #fed7aa;
}
.slide-kids .cover-footer-imprint {
  color: #fdba74;
}

/* Spine */
.book-spine {
  width: 28px;
  height: 100%;
  background: linear-gradient(90deg, rgba(0,0,0,0.5) 0%, rgba(255,255,255,0.15) 35%, rgba(0,0,0,0.4) 100%);
  border-radius: 8px 0 0 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 14px 2px;
  flex-shrink: 0;
  box-shadow: inset -2px 0 4px rgba(0,0,0,0.3);
}
.spine-gold-line {
  width: 14px;
  height: 2px;
  background: var(--gold);
}
.spine-text {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: .12em;
  color: var(--gold-light);
  white-space: nowrap;
}

/* Front Cover */
.book-front-cover {
  flex: 1;
  height: 100%;
  border-radius: 0 8px 8px 0;
  padding: 16px;
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.cover-filigree-border {
  border: 2px solid var(--gold);
  height: 100%;
  border-radius: 4px;
  padding: 4px;
  box-shadow: inset 0 0 12px rgba(201, 152, 82, 0.15);
}
.inner-border {
  border: 1px dashed rgba(201, 152, 82, 0.6);
  height: 100%;
  border-radius: 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 14px 10px;
}

.crest-emblem {
  width: 48px;
  height: 48px;
  margin-bottom: 12px;
  color: var(--gold-light);
}
.crest-svg { width: 100%; height: 100%; }

.cover-tamil-title {
  font-family: 'Playfair Display', 'Noto Sans Tamil', serif;
  font-size: 18px;
  font-weight: 700;
  color: #ffffff;
  line-height: 1.25;
  text-shadow: 0 2px 6px rgba(0,0,0,0.4);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  max-width: 100%;
}
.cover-en-title {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--gold-light);
  letter-spacing: .12em;
  margin-top: 4px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  max-width: 100%;
}
.cover-vol-badge {
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .1em;
  text-transform: uppercase;
  color: #173329;
  background: var(--gold);
  padding: 3px 8px;
  border-radius: 3px;
  margin: 12px 0 10px;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cover-author {
  font-size: 11px;
  font-weight: 600;
  color: #e5ded2;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cover-footer-imprint {
  font-size: 7.5px;
  font-weight: 800;
  letter-spacing: .14em;
  color: var(--gold-light);
  margin-top: auto;
  opacity: 0.85;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Page Edge */
.book-pages-edge {
  position: absolute;
  right: -10px;
  top: 6px;
  bottom: 6px;
  width: 10px;
  background: repeating-linear-gradient(90deg, #f5ebd8 0px, #e8dbc3 1px, #d8ccaF 2px);
  border-radius: 0 4px 4px 0;
  box-shadow: 2px 0 4px rgba(0,0,0,0.25);
}

/* Silk Ribbon */
.silk-ribbon {
  position: absolute;
  top: 0;
  right: 28px;
  width: 14px;
  height: 130%;
  box-shadow: 2px 4px 8px rgba(0,0,0,0.35);
  pointer-events: none;
  z-index: 5;
}
.ribbon-red  { background: linear-gradient(180deg, #991b1b 0%, #dc2626 70%, #7f1d1d 100%); }
.ribbon-gold { background: linear-gradient(180deg, #ca8a04 0%, #eab308 70%, #a16207 100%); }
.ribbon-teal { background: linear-gradient(180deg, #0d9488 0%, #14b8a6 70%, #115e59 100%); }

/* Floating Seal */
.floating-seal {
  position: absolute;
  bottom: -16px;
  right: -16px;
  width: 82px;
  height: 82px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 24px rgba(0,0,0,0.4);
  z-index: 10;
  text-align: center;
  animation: sealFloat 4s ease-in-out infinite;
}
@keyframes sealFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
.chola-seal { background: var(--forest); border: 2.5px solid var(--gold); color: #fff; }
.world-seal { background: #0c1d2e; border: 2.5px solid #38bdf8; color: #fff; }
.kids-seal  { background: #3b170c; border: 2.5px solid #fb923c; color: #fff; }
.seal-icon { font-size: 15px; color: var(--gold); }
.seal-main { font: 800 9px 'Plus Jakarta Sans', sans-serif; letter-spacing: .08em; }
.seal-sub { font-size: 7.5px; opacity: 0.8; }

/* Arrows */
.stage-nav-arrow {
  position: absolute;
  top: 45%;
  transform: translateY(-50%);
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: rgba(13, 30, 23, 0.7);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(201, 152, 82, 0.4);
  color: #ffffff;
  cursor: pointer;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all .25s ease;
  box-shadow: 0 4px 16px rgba(0,0,0,0.3);
}
.stage-nav-arrow svg { width: 20px; height: 20px; }
.stage-nav-arrow:hover {
  background: var(--gold);
  color: var(--forest);
  transform: translateY(-50%) scale(1.1);
  box-shadow: 0 6px 24px rgba(201, 152, 82, 0.45);
}
.arrow-prev { left: 24px; }
.arrow-next { right: 24px; }

/* ═══════════ INTERACTIVE STORY TABS RIBBON ═══════════ */
.story-tabs-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(8, 20, 15, 0.85);
  backdrop-filter: blur(14px);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  z-index: 20;
}
.story-tabs-inner {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  padding: 0 24px;
}
.story-tab-btn {
  background: transparent;
  border: none;
  padding: 14px 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.6);
  text-align: left;
  transition: all .25s ease;
  position: relative;
  min-width: 0;
}
.story-tab-btn:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.05);
}
.story-tab-btn.active {
  color: #ffffff;
}
.tab-index {
  font: 700 16px 'Playfair Display', serif;
  color: var(--gold);
  flex-shrink: 0;
}
.tab-text-group {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}
.tab-title {
  font: 700 13px 'Playfair Display', serif;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tab-subtitle {
  font-size: 10.5px;
  opacity: 0.75;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tab-active-bar {
  position: absolute;
  top: -1px;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--gold) 0%, var(--gold-light) 100%);
  border-radius: 2px;
  box-shadow: 0 0 10px rgba(201, 152, 82, 0.8);
  animation: tabProgress 5.5s linear;
  animation-fill-mode: forwards;
}
@keyframes tabProgress {
  from { width: 0%; }
  to { width: 100%; }
}

/* ── Empty Section State ── */
.section-empty-state {
  text-align: center;
  padding: 32px 20px;
  background: #ffffff;
  border: 1px dashed var(--line);
  border-radius: var(--radius-md);
  color: var(--muted);
  font: 600 14px 'Playfair Display', Georgia, serif;
}

/* ── Section Alt ── */
.section-alt {
  background: #f7f1e7;
  padding: 64px 0;
}

/* ── Category Cards ── */
.category-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 18px;
}
.cat-card {
  display: flex;
  flex-direction: column;
  padding: 24px 16px;
  text-decoration: none;
  background: #ffffff;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  transition: all .25s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
}
.cat-card:hover {
  transform: translateY(-4px);
  border-color: var(--gold);
  box-shadow: 0 10px 24px rgba(23, 51, 41, 0.08);
}
.cat-icon-bubble {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: #fbf7ee;
  border: 1px solid #ebdccb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: var(--gold-dark);
  margin-bottom: 14px;
}
.cat-info { flex: 1; }
.cat-name {
  display: block;
  font: 700 15px 'Playfair Display', serif;
  color: var(--forest);
  margin-bottom: 3px;
}
.cat-sub {
  display: block;
  font-size: 11px;
  color: var(--muted);
}
.cat-arrow {
  margin-top: 14px;
  font-size: 13px;
  color: var(--gold);
  transition: transform .2s ease;
}
.cat-card:hover .cat-arrow {
  transform: translateX(4px);
  color: var(--terra);
}

/* ── Editorial Feature Banner ── */
.editorial-feature {
  background: linear-gradient(135deg, #173329 0%, #0d2019 100%);
  color: #f7eedf;
  padding: 80px 0;
  margin: 64px 0;
  position: relative;
  overflow: hidden;
}
.editorial-inner {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 60px;
}
.editorial-img-wrap {
  position: relative;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: 0 20px 48px rgba(0,0,0,0.35);
  border: 1px solid rgba(201, 152, 82, 0.3);
}
.editorial-img {
  width: 100%;
  height: 380px;
  object-fit: cover;
  display: block;
}
.editorial-badge {
  position: absolute;
  bottom: 18px;
  left: 18px;
  background: rgba(14, 32, 25, 0.9);
  backdrop-filter: blur(8px);
  color: var(--gold-light);
  font: 800 10px 'Plus Jakarta Sans', sans-serif;
  letter-spacing: .14em;
  padding: 6px 14px;
  border-radius: 4px;
  border: 1px solid var(--gold);
}
.editorial-heading {
  font: 700 clamp(32px, 3.8vw, 46px)/1.15 'Playfair Display', serif;
  color: #ffffff;
  margin: 12px 0 18px;
}
.editorial-heading em {
  color: var(--gold-light);
  font-style: italic;
  font-weight: 400;
}
.editorial-body {
  font-size: 15px;
  line-height: 1.85;
  color: #dfd8cc;
  margin-bottom: 24px;
}
.editorial-perks {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.perk-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
  color: #f0e8dc;
}
.perk-check {
  color: var(--gold);
  font-weight: 800;
}

/* ── Author Spotlight ── */
.author-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 20px;
}
.author-card {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 28px 18px 22px;
  background: linear-gradient(180deg, #ffffff 0%, #fcf9f4 100%);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  text-decoration: none;
  transition: transform .3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow .3s ease, border-color .3s ease;
  animation: cardFadeUp .5s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.author-card:hover {
  transform: translateY(-6px);
  border-color: var(--gold);
  box-shadow: 0 16px 32px rgba(23, 51, 41, 0.11);
}
.author-card-accent {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 44px;
  height: 3px;
  background: linear-gradient(90deg, var(--gold-dark), var(--gold), var(--gold-light));
  border-radius: 0 0 4px 4px;
  transition: width .3s ease;
}
.author-card:hover .author-card-accent {
  width: 100%;
}
.author-avatar-wrap {
  position: relative;
  width: 82px;
  height: 82px;
  margin-bottom: 16px;
  display: grid;
  place-items: center;
}
.author-medallion {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, #244f3f 0%, #173329 68%, #0e2019 100%);
  color: var(--gold-light);
  display: grid;
  place-items: center;
  font: 700 28px 'Playfair Display', Georgia, serif;
  box-shadow: 0 8px 20px rgba(23, 51, 41, 0.22), inset 0 1px 2px rgba(232, 196, 138, 0.35);
  transition: transform .3s ease;
}
.author-card:hover .author-medallion {
  transform: scale(1.05);
}
.author-gold-ring {
  position: absolute;
  inset: -5px;
  border: 1.5px dashed rgba(201, 152, 82, 0.75);
  border-radius: 50%;
  pointer-events: none;
  transition: transform .6s ease, border-color .3s ease;
}
.author-card:hover .author-gold-ring {
  transform: rotate(35deg);
  border-color: var(--gold);
}
.author-quill-badge {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--gold);
  color: var(--forest-dark);
  font-size: 11px;
  font-weight: 800;
  display: grid;
  place-items: center;
  border: 2px solid #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
}
.author-name {
  font: 700 16.5px/1.3 'Playfair Display', serif;
  color: var(--forest);
  margin: 0 0 8px;
}
.author-count-pill {
  display: inline-block;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: .04em;
  color: var(--forest);
  background: #f3ece0;
  border: 1px solid #e4d7c1;
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  margin-bottom: 10px;
}
.author-bio-snippet {
  font-size: 12px;
  line-height: 1.55;
  color: var(--muted);
  margin: 0 0 14px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}
.author-cta {
  margin-top: auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--terra);
  transition: color .2s;
}
.cta-arrow {
  display: inline-block;
  transition: transform .22s ease;
}
.author-card:hover .author-cta { color: var(--forest); }
.author-card:hover .cta-arrow,
.publisher-card:hover .cta-arrow {
  transform: translateX(4px);
}

/* ── Heritage Publishers ── */
.publisher-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 18px;
}
.publisher-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 26px 16px 22px;
  background: linear-gradient(180deg, #ffffff 0%, #fcf9f4 100%);
  border: 1px solid var(--line);
  text-decoration: none;
  border-radius: var(--radius-md);
  gap: 8px;
  transition: transform .3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow .3s ease, border-color .3s ease;
  animation: cardFadeUp .5s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.publisher-card:hover {
  transform: translateY(-5px);
  border-color: var(--gold);
  box-shadow: 0 14px 28px rgba(23, 51, 41, 0.1);
}
.pub-crest-wrap {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: linear-gradient(135deg, #f7f0e2 0%, #efe2ca 100%);
  border: 1px solid rgba(201, 152, 82, 0.5);
  color: var(--forest);
  display: grid;
  place-items: center;
  margin-bottom: 4px;
  transition: background .25s ease, color .25s ease, transform .25s ease;
}
.publisher-card:hover .pub-crest-wrap {
  background: linear-gradient(135deg, #173329 0%, #0e2019 100%);
  color: var(--gold-light);
  transform: scale(1.06);
}
.pub-crest-svg {
  width: 24px;
  height: 24px;
}
.pub-title {
  font: 700 14.5px 'Playfair Display', serif;
  color: var(--forest);
  line-height: 1.35;
}
.pub-desc {
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--muted);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}
.pub-count-badge {
  font-size: 10px;
  font-weight: 700;
  color: var(--forest);
  background: #f3ece0;
  padding: 2px 9px;
  border-radius: var(--radius-pill);
  border: 1px solid #e4d7c1;
}
.pub-link-text {
  margin-top: auto;
  padding-top: 4px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--gold-dark);
  font-weight: 700;
}
.publisher-card:hover .pub-link-text {
  color: var(--forest);
}

@keyframes cardFadeUp {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ── Reviews Grid ── */
.reviews-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}
.review-card {
  padding: 28px;
  background: #ffffff;
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.rev-stars {
  color: #f59e0b;
  font-size: 16px;
  letter-spacing: 2px;
  margin-bottom: 14px;
}
.rev-quote {
  font: italic 14px/1.7 'Playfair Display', serif;
  color: var(--forest);
  margin-bottom: 20px;
  flex: 1;
}
.rev-footer {
  display: flex;
  align-items: center;
  gap: 12px;
  border-top: 1px solid #f2ece1;
  padding-top: 14px;
}
.rev-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #f0e7d8;
  color: var(--forest);
  font-weight: 700;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rev-author-info b {
  display: block;
  font-size: 13px;
  color: var(--forest);
}
.rev-author-info small {
  font-size: 11px;
  color: var(--muted);
}

/* ── Literary Events ── */
.events-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
}
.event-card {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 22px;
  background: #ffffff;
  border-radius: var(--radius-md);
}
.ev-date-box {
  width: 62px;
  height: 72px;
  border-radius: 8px;
  background: var(--forest);
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 10px rgba(23, 51, 41, 0.2);
}
.ev-day {
  font: 700 24px 'Playfair Display', serif;
  color: var(--gold-light);
  line-height: 1;
}
.ev-month {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .08em;
}
.ev-details { flex: 1; }
.ev-pill {
  font-size: 9.5px;
  font-weight: 800;
  color: var(--terra);
  background: #fdf2ed;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
}
.ev-title {
  font: 700 15px 'Playfair Display', serif;
  color: var(--forest);
  margin: 6px 0 3px;
}
.ev-venue {
  font-size: 12px;
  color: var(--muted);
  margin: 0;
}

/* ── Quote Section ── */
.quote-section {
  background: var(--forest);
  color: #f7eedf;
  padding: 72px 0;
  text-align: center;
}
.quote-inner {
  max-width: 780px;
  margin: 0 auto;
}
.quote-glyph {
  font: 80px/0.5 'Playfair Display', Georgia, serif;
  color: var(--gold);
}
.quote-text {
  font: 500 clamp(22px, 2.8vw, 34px)/1.5 'Playfair Display', Georgia, serif;
  margin: 18px auto 22px;
  color: #f4ecdf;
}
.quote-author {
  font-size: 10px;
  letter-spacing: .22em;
  color: var(--gold-light);
  font-weight: 700;
}

/* ── Newsletter Strip ── */
.newsletter-section {
  background: linear-gradient(135deg, #dfc69f 0%, #c99852 100%);
  padding: 60px 0;
}
.newsletter-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 40px;
  flex-wrap: wrap;
}
.news-copy {
  flex: 1;
  min-width: 280px;
}
.news-eyebrow {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .15em;
  color: #382811;
}
.news-copy h3 {
  font: 700 26px 'Playfair Display', serif;
  color: var(--forest-dark);
  margin: 4px 0 6px;
}
.news-copy p {
  font-size: 13px;
  color: #443217;
  margin: 0;
}
.news-form {
  flex: 1;
  max-width: 480px;
  min-width: 280px;
}
.news-input-wrap {
  display: flex;
  background: #ffffff;
  border-radius: var(--radius-pill);
  padding: 4px 4px 4px 16px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.08);
}
.news-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 13.5px;
  color: var(--forest);
}
.news-btn {
  background: var(--forest);
  color: #fff;
  border: none;
  padding: 10px 22px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background .2s;
}
.news-btn:hover { background: var(--forest-2); }
.news-consent {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #382811;
  margin-top: 8px;
  cursor: pointer;
}
.news-consent a { color: var(--forest); text-decoration: underline; font-weight: 600; }
.news-success {
  font-size: 12px;
  font-weight: 700;
  color: var(--forest);
  margin-top: 8px;
}

/* Responsive */
@media (max-width: 1080px) {
  .category-grid { grid-template-columns: repeat(3, 1fr); }
  .publisher-grid { grid-template-columns: repeat(3, 1fr); }
  .author-grid { grid-template-columns: repeat(2, 1fr); }
  .slide-layout { grid-template-columns: 1fr 1fr; gap: 32px; }
  .book-3d-stage { width: 240px; height: 350px; }
  .book-3d-model { width: 230px; height: 340px; }
  .stacked-volume { width: 230px; height: 340px; }
}
@media (max-width: 820px) {
  .hero-slide { min-height: 660px; padding: 48px 0 64px; }
  .slide-layout { grid-template-columns: 1fr; gap: 40px; text-align: center; }
  .hero-content { align-items: center; }
  .hero-pill-tag { margin: 0 auto 16px; }
  .hero-paragraph { margin: 0 auto 24px; }
  .hero-cta-group { justify-content: center; }
  .hero-spec-strip { justify-content: center; }
  .story-tabs-bar { position: relative; }
  .story-tabs-inner { display: flex !important; overflow-x: auto; gap: 8px; padding: 6px 16px; }
  .story-tab-btn { flex: 0 0 auto; max-width: 210px; }
  .tab-subtitle { display: none; }
  .stage-nav-arrow { display: none; }
  .carousel-meta-badge { top: 16px; right: 16px; }
  .editorial-inner { grid-template-columns: 1fr; gap: 32px; }
  .reviews-grid { grid-template-columns: 1fr; }
  .events-grid { grid-template-columns: 1fr; }
  .newsletter-box { flex-direction: column; align-items: flex-start; }
  .news-form { width: 100%; }
}
@media (max-width: 480px) {
  .category-grid { grid-template-columns: repeat(2, 1fr); }
  .publisher-grid { grid-template-columns: repeat(2, 1fr); }
}
  `]
})
export class HomeComponent implements OnInit, OnDestroy {
  private svc = inject(BookService);
  private cart = inject(CartService);
  private toast = inject(ToastService);
  authService = inject(AuthService);

  activeSlide = signal(0);
  readonly heroSlides = this.svc.heroSlides;
  readonly heroSlidesLoaded = this.svc.heroSlidesLoaded;
  readonly activeSlideIndex = computed(() => {
    const total = this.heroSlides().length;
    if (total === 0) return 0;
    return Math.min(this.activeSlide(), total - 1);
  });
  trackTransform = computed(() => {
    const total = Math.max(1, this.heroSlides().length);
    return `translateX(-${(this.activeSlideIndex() * 100) / total}%)`;
  });

  private carouselTimer: ReturnType<typeof setInterval> | null = null;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  get allBooks(): Book[] { return this.svc.books(); }
  get newReleases(): Book[] { return this.allBooks.slice(0, 5); }
  get trending(): Book[] { return this.allBooks.slice(0, 5); }
  get awardWinning(): Book[] { return this.allBooks.slice(5, 10); }
  get pickedForYou(): Book[] { return this.allBooks.slice(1, 6); }
  get recentBooks(): Book[] { return this.cart.recentlyViewed(); }

  get pickedForYouTitle(): string {
    const user = this.authService.currentUser();
    const firstName = user?.fullName ? user.fullName.split(' ')[0] : 'Reader';
    return `Picked for You, ${firstName}`;
  }

  categories: Array<{ icon: string; name: string; sub: string }> = [];
  authors: Array<{ name: string; books: number; bio: string; avatar: string }> = [];
  publishers: Array<{ name: string; description: string; bookCount: number }> = [];

  newsletterEmail = '';
  newsletterConsent = true;
  newsletterSent = signal(false);

  constructor() {
    if (!this.reducedMotion) {
      this.startCarousel();
    }
  }

  ngOnInit() {
    this.svc.refreshHeroSlides();

    this.svc.getCategories().subscribe(cats => {
      if (cats && cats.length > 0) {
        this.categories = cats.map(c => ({
          icon: c.slug.includes('tamil') ? '🏛' : (c.slug.includes('world') ? '🌐' : (c.slug.includes('phil') ? '📜' : (c.slug.includes('hist') ? '🏺' : '💡'))),
          name: c.name,
          sub: c.description || 'Curated collection'
        }));
      }
    });

    this.svc.getAuthors().subscribe(auths => {
      if (auths && auths.length > 0) {
        this.authors = auths.map(a => ({
          name: a.name,
          books: Number(a.bookCount || 0),
          bio: a.biography || '',
          avatar: ''
        }));
      }
    });

    this.svc.getPublishers().subscribe(pubs => {
      if (pubs && pubs.length > 0) {
        this.publishers = pubs.map(p => ({
          name: p.name,
          description: p.description || '',
          bookCount: Number(p.bookCount || 0)
        }));
      }
    });
  }

  ngOnDestroy() {
    this.stopCarousel();
  }

  private startCarousel() {
    this.carouselTimer = setInterval(() => {
      const len = this.heroSlides().length;
      if (len > 1) {
        this.activeSlide.update(s => (s + 1) % len);
      }
    }, 5500);
  }

  private stopCarousel() {
    if (this.carouselTimer) {
      clearInterval(this.carouselTimer);
      this.carouselTimer = null;
    }
  }

  private resetCarouselTimer() {
    this.stopCarousel();
    if (!this.reducedMotion) {
      this.startCarousel();
    }
  }

  pauseCarousel() { this.stopCarousel(); }
  resumeCarousel() { if (!this.reducedMotion) this.startCarousel(); }

  nextSlide() {
    const len = this.heroSlides().length;
    if (len > 1) {
      this.activeSlide.update(s => (s + 1) % len);
      this.resetCarouselTimer();
    }
  }
  prevSlide() {
    const len = this.heroSlides().length;
    if (len > 1) {
      this.activeSlide.update(s => (s - 1 + len) % len);
      this.resetCarouselTimer();
    }
  }
  goToSlide(i: number) {
    this.activeSlide.set(i);
    this.resetCarouselTimer();
  }

  toRupees(paise: number): number {
    return Math.round((paise || 0) / 100);
  }

  subscribeNewsletter(e: Event) {
    e.preventDefault();
    if (!this.newsletterEmail) {
      this.toast.show('Please enter your email address.', 'error');
      return;
    }
    if (!this.newsletterConsent) {
      this.toast.show('Please agree to the privacy policy to subscribe.', 'error');
      return;
    }
    this.newsletterSent.set(true);
    this.toast.show('Welcome to Raga Books Guild! Confirmation sent to your inbox.', 'success');
    this.newsletterEmail = '';
  }
}
