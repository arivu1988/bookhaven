import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="not-found-page">
      <div class="not-found-container">
        <!-- 404 DECORATIVE BADGE -->
        <div class="code-badge">404 · ERROR</div>

        <div class="icon-graphic">📖⚡</div>

        <h1 class="nf-title">Lost in the Stacks</h1>
        <p class="nf-tamil">மன்னிக்கவும்! நீங்கள் தேடிய பக்கம் கிடைக்கவில்லை அல்லது நகர்த்தப்பட்டுவிட்டது.</p>
        <p class="nf-desc">
          The page or volume you are looking for may have been shelved in a different section, archived, or is temporarily out of catalog.
        </p>

        <!-- SEARCH BOX (FE-01 STEP 9) -->
        <div class="search-box-card">
          <label for="nf-search" class="search-label">Search books by title, author, publisher, or ISBN:</label>
          <div class="search-input-wrap">
            <span class="search-icon">🔍</span>
            <input
              id="nf-search"
              type="search"
              class="search-field"
              placeholder="Search by book title, author (கல்கி, சுஜாதா...), or ISBN..."
              [(ngModel)]="searchQuery"
              (keydown.enter)="doSearch()"
            />
            <button class="btn btn-maroon" (click)="doSearch()">SEARCH</button>
          </div>
        </div>

        <!-- QUICK RECOMMENDATIONS & POPULAR SHELVES -->
        <div class="chips-recommendations">
          <span class="chips-label">Popular Shelves:</span>
          <div class="chips-list">
            <a routerLink="/books" [queryParams]="{ q: 'Ponniyin Selvan' }" class="chip-item">Ponniyin Selvan</a>
            <a routerLink="/books" [queryParams]="{ sort: 'newest' }" class="chip-item">New Arrivals</a>
            <a routerLink="/offers" class="chip-item highlight">Combo Offers (Save 30%)</a>
            <a routerLink="/gift-cards" class="chip-item">Gift Cards</a>
          </div>
        </div>

        <!-- ACTION BUTTONS -->
        <div class="actions-row">
          <a routerLink="/" class="btn btn-primary">Return to Homepage</a>
          <a routerLink="/books" class="btn btn-outline">Browse Entire Catalogue</a>
          <a routerLink="/contact" class="btn btn-subtle">Need Help? Contact Staff</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      --forest: #243d35;
      --gold: #c69b62;
      --maroon: #882426;
      --terra: #a75f48;
      --ivory: #fcf8f1;
      --cream: #f4eee4;
      --ink: #111827;
      --muted: #6b7280;
    }

    .not-found-page {
      min-height: 75vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 64px 24px;
      background: radial-gradient(circle at top, #faf6ee 0%, #f4eee4 100%);
    }

    .not-found-container {
      max-width: 680px;
      width: 100%;
      text-align: center;
      background: #fff;
      border: 1px solid #e5dccc;
      border-radius: 12px;
      padding: 48px 40px;
      box-shadow: 0 12px 36px rgba(36,61,53,0.08);
    }

    .code-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .15em;
      color: var(--maroon);
      background: #fdf2f2;
      border: 1px solid rgba(136,36,38,0.2);
      padding: 4px 12px;
      border-radius: 20px;
      margin-bottom: 20px;
    }

    .icon-graphic {
      font-size: 54px;
      margin-bottom: 16px;
      filter: drop-shadow(0 4px 12px rgba(198,155,98,0.3));
    }

    .nf-title {
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 36px;
      color: var(--forest);
      margin: 0 0 8px;
      font-weight: 700;
    }

    .nf-tamil {
      font-family: 'Noto Sans Tamil', serif;
      font-size: 14px;
      color: var(--maroon);
      margin: 0 0 12px;
      font-weight: 500;
    }

    .nf-desc {
      font-size: 14px;
      color: var(--muted);
      line-height: 1.6;
      margin: 0 auto 32px;
      max-width: 520px;
    }

    .search-box-card {
      background: var(--ivory);
      border: 1px solid #ebdccb;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 28px;
      text-align: left;
    }

    .search-label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: var(--forest);
      margin-bottom: 10px;
    }

    .search-input-wrap {
      display: flex;
      align-items: center;
      background: #fff;
      border: 1.5px solid #d4c5b3;
      border-radius: 6px;
      padding: 4px;
      transition: border-color .2s;
    }

    .search-input-wrap:focus-within {
      border-color: var(--forest);
      box-shadow: 0 0 0 3px rgba(36,61,53,0.1);
    }

    .search-icon {
      padding: 0 10px;
      font-size: 14px;
      color: var(--muted);
    }

    .search-field {
      flex: 1;
      border: none;
      outline: none;
      font-size: 13.5px;
      padding: 8px 4px;
      color: var(--ink);
    }

    .btn-maroon {
      background: var(--maroon);
      color: #fff;
      border: none;
      padding: 9px 18px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .06em;
      border-radius: 4px;
      cursor: pointer;
      transition: background .2s;
    }

    .btn-maroon:hover {
      background: #6e191b;
    }

    .chips-recommendations {
      margin-bottom: 32px;
      text-align: left;
    }

    .chips-label {
      display: block;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .08em;
      color: var(--muted);
      margin-bottom: 10px;
    }

    .chips-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .chip-item {
      display: inline-block;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 500;
      color: var(--forest);
      background: #f4eee4;
      border: 1px solid #e0d5c3;
      border-radius: 4px;
      text-decoration: none;
      transition: all .2s;
    }

    .chip-item:hover {
      background: var(--gold);
      color: #fff;
      border-color: var(--gold);
    }

    .chip-item.highlight {
      background: #fff7ed;
      color: #c2410c;
      border-color: #fdba74;
      font-weight: 600;
    }

    .actions-row {
      display: flex;
      justify-content: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .btn {
      padding: 10px 20px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: .04em;
      border-radius: 4px;
      text-decoration: none;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: all .2s;
    }

    .btn-primary {
      background: var(--forest);
      color: #fff;
      border: 1px solid var(--forest);
    }

    .btn-primary:hover {
      background: #1b2f28;
    }

    .btn-outline {
      background: transparent;
      color: var(--forest);
      border: 1px solid var(--forest);
    }

    .btn-outline:hover {
      background: var(--forest);
      color: #fff;
    }

    .btn-subtle {
      background: transparent;
      color: var(--muted);
      border: 1px solid #d4c5b3;
    }

    .btn-subtle:hover {
      background: #f4eee4;
      color: var(--ink);
    }

    @media (max-width: 600px) {
      .not-found-container {
        padding: 32px 18px;
      }
      .nf-title {
        font-size: 28px;
      }
      .search-input-wrap {
        flex-direction: column;
        gap: 8px;
        align-items: stretch;
      }
      .btn-maroon {
        width: 100%;
      }
      .actions-row {
        flex-direction: column;
      }
      .btn {
        width: 100%;
      }
    }
  `]
})
export class NotFoundComponent {
  private router = inject(Router);
  searchQuery = '';

  doSearch() {
    const q = this.searchQuery.trim();
    if (q) {
      this.router.navigate(['/books'], { queryParams: { q } });
    } else {
      this.router.navigate(['/books']);
    }
  }
}
