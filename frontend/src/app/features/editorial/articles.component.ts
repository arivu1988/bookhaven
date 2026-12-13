import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BookService } from '../../core/services/book.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { BookCardComponent } from '../../shared/components/book-card/book-card.component';
import { Book } from '../../core/models/book.model';

interface Article {
  id: number;
  slug: string;
  title: string;
  titleTamil?: string;
  excerpt: string;
  author: string;
  readTime: string;
  date: string;
  category: string;
  language: 'Tamil' | 'English' | 'Bilingual';
  heroImage: string;
  pullQuote: string;
  bodyParagraphs: string[];
  bookSlug: string;
}

const ARTICLES_DATA: Article[] = [];

@Component({
  selector: 'app-articles',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
<main class="container editorial-page">

  <!-- IF READING SINGLE ARTICLE (FE-09 STEP 2) -->
  @if (selectedArticle) {
    <article class="article-reader">
      <div class="breadcrumb">
        <a routerLink="/articles" (click)="selectedArticle = null">← All Articles & Reviews</a>
        <span class="sep">/</span>
        <span>{{ selectedArticle.category }}</span>
      </div>

      <header class="reader-header">
        <span class="category-chip">{{ selectedArticle.category }} · {{ selectedArticle.language }}</span>
        <h1 class="article-title">{{ selectedArticle.titleTamil || selectedArticle.title }}</h1>
        <div class="article-title-en" *ngIf="selectedArticle.titleTamil">{{ selectedArticle.title }}</div>

        <div class="reader-byline">
          <span>By <b>{{ selectedArticle.author }}</b></span>
          <span class="dot">·</span>
          <span>{{ selectedArticle.date }}</span>
          <span class="dot">·</span>
          <span>⏱ {{ selectedArticle.readTime }}</span>
        </div>
      </header>

      <div class="reader-hero">
        <img [src]="selectedArticle.heroImage" [alt]="selectedArticle.title" />
      </div>

      <!-- 720px READING COLUMN (FE-09 STEP 2) -->
      <div class="reading-column">
        <!-- PULL QUOTE (FE-09 STEP 3) -->
        <blockquote class="gold-pullquote">
          <span class="quote-sign">“</span>
          <p>{{ selectedArticle.pullQuote }}</p>
        </blockquote>

        <div class="article-prose">
          @for (p of selectedArticle.bodyParagraphs; track p) {
            <p>{{ p }}</p>
          }
        </div>

        <!-- SOCIAL SHARE (FE-09 STEP 5) -->
        <div class="reader-share">
          <span>Enjoyed this article? Share with fellow readers:</span>
          <div class="share-links">
            <a [href]="getWaShare(selectedArticle)" target="_blank" class="share-pill wa">💬 WhatsApp</a>
            <button class="share-pill copy" (click)="copyLink()">🔗 Copy Link</button>
          </div>
        </div>

        <!-- LINKED BOOK CARD (FE-09 STEP 4: End every article with linked book cards, add to cart in one tap) -->
        @if (linkedBook) {
          <div class="linked-book-section">
            <div class="linked-header">
              <span class="eyebrow">FEATURED BOOK IN THIS ARTICLE</span>
              <h3>Take this book home today</h3>
            </div>
            <div class="linked-book-card">
              <img [src]="linkedBook.cover" [alt]="linkedBook.title" class="book-card-cover" />
              <div class="linked-book-info">
                <h4>{{ linkedBook.titleTamil || linkedBook.title }}</h4>
                <small>By {{ linkedBook.author }} · {{ linkedBook.publisher }}</small>
                <p>{{ linkedBook.description }}</p>
                <div class="linked-price-row">
                  <strong>₹{{ linkedBook.price }}</strong>
                  <del>₹{{ linkedBook.mrp }}</del>
                </div>
                <div class="linked-actions">
                  <button class="btn btn-sm" (click)="addToBag(linkedBook)">Add to Bag 🛍</button>
                  <a [routerLink]="['/books', linkedBook.slug]" class="text-link">View details ↗</a>
                </div>
              </div>
            </div>
          </div>
        }
      </div>
    </article>
  } @else {
    <!-- ARTICLES DIRECTORY LIST (FE-09 STEP 1) -->
    <div class="editorial-head">
      <div class="eyebrow">LITERARY REFLECTIONS & REVIEWS</div>
      <h1 class="page-title">Book reviews & editorial essays.</h1>
      <p class="muted">Deep dives, critical perspectives, author interviews, and literary guides curated by the Raga Books editorial circle.</p>
    </div>

    <!-- FILTERS BAR (Author, Category, Language) -->
    <div class="filter-strip">
      <div class="filter-pill-group">
        <label>Category:</label>
        <select [(ngModel)]="filterCategory">
          <option value="All">All Categories</option>
          <option value="Historical Fiction">Historical Fiction</option>
          <option value="Tamil Fiction">Tamil Fiction</option>
          <option value="World Literature">World Literature</option>
        </select>
      </div>

      <div class="filter-pill-group">
        <label>Language:</label>
        <select [(ngModel)]="filterLang">
          <option value="All">All Languages</option>
          <option value="Tamil">Tamil</option>
          <option value="English">English</option>
          <option value="Bilingual">Bilingual</option>
        </select>
      </div>
    </div>

    <!-- ARTICLES GRID -->
    <div class="articles-grid">
      @for (art of filteredArticles; track art.id) {
        <article class="article-card" (click)="readArticle(art)">
          <div class="card-thumb">
            <img [src]="art.heroImage" [alt]="art.title" loading="lazy" />
            <span class="cat-badge">{{ art.category }}</span>
          </div>
          <div class="card-body">
            <div class="meta-row">
              <span>{{ art.date }}</span>
              <span>•</span>
              <span>⏱ {{ art.readTime }}</span>
            </div>
            <h3 class="card-title">{{ art.titleTamil || art.title }}</h3>
            <p class="card-excerpt">{{ art.excerpt }}</p>
            <div class="card-foot">
              <span class="author-name">By {{ art.author }}</span>
              <span class="read-more">Read Essay →</span>
            </div>
          </div>
        </article>
      }
    </div>
  }

</main>
`,
  styles: [`
    .editorial-page { padding: 40px 0 70px; }
    .editorial-head { margin-bottom: 28px; border-bottom: 1px solid var(--line); padding-bottom: 20px; }
    .filter-strip { display: flex; gap: 20px; background: #faf8f5; border: 1px solid var(--line); border-radius: 6px; padding: 12px 18px; margin-bottom: 32px; flex-wrap: wrap; }
    .filter-pill-group { display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 700; color: var(--forest); }
    .filter-pill-group select { padding: 6px 10px; border: 1px solid var(--line); border-radius: 4px; font-size: 11px; color: var(--ink); background: #fff; }

    .articles-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; }
    .article-card { background: #fff; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; display: flex; flex-direction: column; cursor: pointer; transition: transform .2s, box-shadow .2s; }
    .article-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); }
    .card-thumb { position: relative; aspect-ratio: 16/9; overflow: hidden; background: #eee7dc; }
    .card-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .cat-badge { position: absolute; top: 12px; left: 12px; background: var(--forest); color: #fff; font-size: 9px; font-weight: 700; padding: 3px 8px; border-radius: 2px; text-transform: uppercase; }
    .card-body { padding: 20px; display: flex; flex-direction: column; flex: 1; }
    .meta-row { display: flex; gap: 6px; font-size: 10px; color: var(--muted); margin-bottom: 8px; }
    .card-title { font: 600 18px 'Playfair Display'; color: var(--forest); line-height: 1.35; margin: 0 0 10px; }
    .card-excerpt { font-size: 12px; color: var(--muted); line-height: 1.6; margin-bottom: 18px; flex: 1; }
    .card-foot { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--line); padding-top: 12px; font-size: 11px; }
    .author-name { font-weight: 700; color: var(--forest); }
    .read-more { color: var(--terra); font-weight: 700; }

    /* SINGLE ARTICLE READER */
    .article-reader { max-width: 900px; margin: 0 auto; }
    .breadcrumb { font-size: 11px; color: var(--muted); margin-bottom: 24px; }
    .breadcrumb a { color: var(--terra); font-weight: 700; text-decoration: none; cursor: pointer; }
    .reader-header { text-align: center; margin-bottom: 28px; }
    .category-chip { display: inline-block; font-size: 10px; font-weight: 700; text-transform: uppercase; color: var(--gold); letter-spacing: .12em; margin-bottom: 10px; }
    .article-title { font: 600 clamp(28px, 4vw, 42px)/1.2 'Playfair Display'; color: var(--forest); margin-bottom: 6px; }
    .article-title-en { font-size: 18px; font-style: italic; color: var(--muted); margin-bottom: 14px; }
    .reader-byline { display: flex; justify-content: center; gap: 8px; font-size: 12px; color: var(--muted); }
    .reader-byline b { color: var(--forest); }
    .reader-hero { border-radius: 8px; overflow: hidden; margin-bottom: 40px; box-shadow: var(--shadow-sm); aspect-ratio: 16/9; }
    .reader-hero img { width: 100%; height: 100%; object-fit: cover; }

    .reading-column { max-width: 720px; margin: 0 auto; }
    .gold-pullquote { border-left: 4px solid var(--gold); background: #faf8f5; padding: 24px 28px; border-radius: 0 6px 6px 0; margin-bottom: 32px; position: relative; }
    .quote-sign { font: italic 48px 'Playfair Display'; color: var(--gold); line-height: 0; position: absolute; top: 20px; left: 10px; }
    .gold-pullquote p { font: italic 18px/1.7 'Playfair Display'; color: var(--forest); margin: 0; padding-left: 20px; }
    .article-prose p { font-size: 18px; line-height: 1.85; color: var(--ink); margin-bottom: 24px; font-family: 'Inter', system-ui; }

    .reader-share { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: 16px 0; margin: 40px 0; font-size: 12px; color: var(--muted); flex-wrap: wrap; gap: 12px; }
    .share-links { display: flex; gap: 10px; }
    .share-pill { padding: 6px 14px; border-radius: 4px; font-size: 11px; font-weight: 700; text-decoration: none; cursor: pointer; border: 1px solid var(--line); }
    .share-pill.wa { background: #f0fdf4; color: #166534; border-color: #bbf7d0; }
    .share-pill.copy { background: #fff; color: var(--forest); }

    /* LINKED BOOK CARD (FE-09 STEP 4) */
    .linked-book-section { background: #faf8f5; border: 1px solid var(--line); border-radius: 8px; padding: 24px; margin-top: 40px; }
    .linked-header { margin-bottom: 16px; }
    .linked-header h3 { font: 600 20px 'Playfair Display'; color: var(--forest); margin: 4px 0 0; }
    .linked-book-card { display: flex; gap: 20px; align-items: center; background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 18px; }
    .book-card-cover { width: 85px; height: 115px; object-fit: cover; border-radius: 3px; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
    .linked-book-info { flex: 1; }
    .linked-book-info h4 { font: 600 16px 'Playfair Display'; color: var(--forest); margin: 0 0 4px; }
    .linked-book-info small { color: var(--muted); font-size: 11px; display: block; margin-bottom: 6px; }
    .linked-book-info p { font-size: 11px; color: var(--ink); line-height: 1.5; margin-bottom: 10px; max-width: 480px; }
    .linked-price-row { display: flex; align-items: baseline; gap: 8px; margin-bottom: 10px; }
    .linked-price-row strong { font-size: 18px; color: var(--forest); }
    .linked-price-row del { font-size: 12px; color: var(--muted); }
    .linked-actions { display: flex; align-items: center; gap: 14px; }

    @media (max-width: 900px) {
      .articles-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 650px) {
      .articles-grid { grid-template-columns: 1fr; }
      .linked-book-card { flex-direction: column; align-items: flex-start; }
      .reader-share { flex-direction: column; align-items: flex-start; }
    }
  `]
})
export class ArticlesComponent implements OnInit {
  private bookService = inject(BookService);
  private cart = inject(CartService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  articles = ARTICLES_DATA;
  selectedArticle: Article | null = null;
  linkedBook?: Book;

  filterCategory = 'All';
  filterLang = 'All';

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (slug) {
        const found = this.articles.find(a => a.slug === slug);
        if (found) this.readArticle(found);
      }
    });
  }

  get filteredArticles(): Article[] {
    return this.articles.filter(a => {
      const catMatch = this.filterCategory === 'All' || a.category === this.filterCategory;
      const langMatch = this.filterLang === 'All' || a.language === this.filterLang;
      return catMatch && langMatch;
    });
  }

  readArticle(art: Article) {
    this.selectedArticle = art;
    this.linkedBook = this.bookService.getBySlug(art.bookSlug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  addToBag(book: Book) {
    this.cart.add(book);
    this.toast.show(`Added "${book.titleTamil || book.title}" to your bag!`, 'success');
  }

  getWaShare(art: Article): string {
    const text = encodeURIComponent(`Read this wonderful book essay on Raga Books: ${art.title} - ${window.location.href}`);
    return `https://api.whatsapp.com/send?text=${text}`;
  }

  copyLink() {
    navigator.clipboard?.writeText(window.location.href);
    this.toast.show('Article link copied to clipboard!', 'success');
  }
}
