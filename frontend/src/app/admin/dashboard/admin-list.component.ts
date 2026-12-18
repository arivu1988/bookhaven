import { Component, inject, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { catalogSlug } from './catalog-slug';
import { firstValueFrom, forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BookService } from '../../core/services/book.service';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { Book } from '../../core/models/book.model';
import { BackendAuthor, BackendCategory, BackendPublisher } from '../../core/models/api.model';

interface AdminBookForm {
  title: string;
  subtitle: string;
  authorId: number | null;
  translatorId: number | null;
  publisherId: number | null;
  categoryId: number | null;
  originalCategoryId: number | null;
  languageCode: string;
  format: 'paperback' | 'hardcover';
  edition: string;
  publicationYear: number | null;
  isbn13: string;
  pageCount: number | null;
  price: number | null;
  mrp: number | null;
  stockQuantity: number;
  description: string;
  coverImageUrl: string;
  status: 'draft' | 'active' | 'archived';
}

const emptyAdminBookForm = (): AdminBookForm => ({
  title: '', subtitle: '', authorId: null, translatorId: null, publisherId: null, categoryId: null, originalCategoryId: null,
  languageCode: '', format: 'paperback', edition: '', publicationYear: null, isbn13: '', pageCount: null,
  price: null, mrp: null, stockQuantity: 0, description: '', coverImageUrl: '', status: 'active'
});

@Component({
  selector: 'app-admin-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CurrencyPipe],
  template: `
<main class="container admin-list-container">
  <!-- BREADCRUMB -->
  <div class="breadcrumb">
    <a routerLink="/admin">Administration</a>
    <span class="sep">›</span>
    <span>{{ title }}</span>
  </div>

  <div class="list-head">
    <div>
      <div class="eyebrow">STORE MANAGEMENT · {{ title | uppercase }}</div>
      <h1 class="page-title">{{ title }}.</h1>
      <p class="muted">Manage and monitor live {{ title.toLowerCase() }} across Raga Books storefront.</p>
    </div>

    <!-- ACTION BUTTONS -->
    <div class="head-actions">
      @if (title === 'Books') {
        <a class="btn btn-outline btn-sm" routerLink="/admin/catalog-masters">Manage Authors, Publishers & Subjects</a>
        <button class="btn btn-gold btn-sm" (click)="openAddBookModal()">+ ADD NEW BOOK 📚</button>
      }
    </div>
  </div>

  <!-- TOOLBAR WITH SEARCH FILTER -->
  <div class="toolbar">
    <div class="search-wrap">
      <input
        class="form-control"
        [(ngModel)]="searchQuery"
        (ngModelChange)="onSearchChange($event)"
        placeholder="Filter records by name, author, SKU, or email..." />
    </div>
    <div class="count-badge">
      {{ title === 'Books' || title === 'Customers' ? adminTotal : filteredRows.length }} Records Found
    </div>
  </div>

  <nav class="catalog-pagination" *ngIf="(title === 'Books' || title === 'Inventory' || title === 'Customers') && adminPages > 1" aria-label="Admin pages">
    <button class="btn btn-outline btn-sm" (click)="changeAdminPage(adminPage - 1)" [disabled]="adminPage <= 1">Previous</button>
    <span>Page {{adminPage}} of {{adminPages}}</span>
    <button class="btn btn-outline btn-sm" (click)="changeAdminPage(adminPage + 1)" [disabled]="adminPage >= adminPages">Next</button>
  </nav>

  <!-- TABLE SECTION -->
  <div class="table-card">
    <div class="table-responsive">
      <table class="data-table">
        <!-- ═══ BOOKS TABLE ═══ -->
        @if (title === 'Books') {
          <thead>
            <tr>
              <th>BOOK TITLE</th>
              <th>AUTHOR & PUBLISHER</th>
              <th>CATEGORY & LANG</th>
              <th>WEIGHT</th>
              <th>PRICE / MRP</th>
              <th>STOCK</th>
              <th>STATUS</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            @for (b of filteredBooks; track b.id) {
              <tr>
                <td>
                  <div class="book-cell">
                    <img [src]="b.cover || fallbackCover" [alt]="b.title" class="table-thumb" (error)="onImgError($event)" />
                    <div>
                      <b>{{ b.titleTamil || b.title }}</b>
                      <small *ngIf="b.titleTamil">{{ b.title }}</small>
                    </div>
                  </div>
                </td>
                <td>{{ b.author }}<br><small class="muted">{{ b.publisher }}</small></td>
                <td><span class="cat-pill">{{ b.category }}</span><small *ngIf="b.subject"> · {{ b.subject }}</small> · {{ b.language }}</td>
                <td><span style="font-size: 11px; font-weight: 700; color: var(--forest);">⚖️ {{ b.weight || (b.weightGrams ? b.weightGrams + 'g' : '300g') }}</span></td>
                <td>
                  <strong>{{ b.price | currency:'INR':'symbol':'1.0-2' }}</strong>
                  <small class="muted strike">{{ b.mrp | currency:'INR':'symbol':'1.0-2' }}</small>
                </td>
                <td>
                  <span class="stock-badge" [class.out]="b.stock === 0" [class.low]="b.stock > 0 && b.stock <= 15">
                    {{ b.stock === 0 ? 'Out of stock' : b.stock + ' units' }}
                  </span>
                </td>
                <td>{{ b.status }}</td>
                <td>
                  <a [routerLink]="['/books', b.slug]" target="_blank" class="text-link">View Page ↗</a>
                  <button type="button" class="text-link" (click)="openEditBook(b)">Edit</button>
                </td>
              </tr>
            }
          </tbody>
        }

        <!-- ═══ ORDERS TABLE ═══ -->
        @else if (title === 'Orders') {
          <thead>
            <tr>
              <th>ORDER ID</th>
              <th>CUSTOMER</th>
              <th>ITEMS & DETAILS</th>
              <th>TOTAL</th>
              <th>STATUS</th>
              <th>STATUS CHANGER</th>
            </tr>
          </thead>
          <tbody>
            @for (o of filteredOrders; track o.id) {
              <tr>
                <td><b>{{ o.id }}</b><br><small class="muted">{{ o.date }}</small></td>
                <td><b>{{ o.customer }}</b><br><small class="muted">{{ o.email }}</small></td>
                <td>{{ o.details }}</td>
                <td><strong>{{ o.total }}</strong></td>
                <td>
                  <span class="status-badge" [ngClass]="'status-' + o.status.toLowerCase()">
                    {{ o.status }}
                  </span>
                </td>
                <td>
                  <select class="form-control status-select" [ngModel]="o.status" (ngModelChange)="updateOrderStatus(o, $event)">
                    <option value="Processing">Processing</option>
                    <option value="Shipped">Shipped</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </td>
              </tr>
            }
          </tbody>
        }

        <!-- ═══ INVENTORY TABLE ═══ -->
        @else if (title === 'Inventory') {
          <thead>
            <tr>
              <th>BOOK / TITLE</th>
              <th>SKU</th>
              <th>STOCK LEVEL</th>
              <th>STATUS</th>
              <th>QUICK ADJUST</th>
            </tr>
          </thead>
          <tbody>
            @for (inv of filteredInventory; track inv.id) {
              <tr>
                <td><b>{{ inv.title }}</b></td>
                <td><code>{{ inv.sku }}</code></td>
                <td><b>{{ inv.stock }} units</b></td>
                <td>
                  <span class="stock-badge" [class.out]="inv.stock === 0" [class.low]="inv.stock > 0 && inv.stock <= 15">
                    {{ inv.stock === 0 ? 'Out of stock' : (inv.stock <= 15 ? 'Low Stock ⚠️' : 'Healthy') }}
                  </span>
                </td>
                <td>
                  <div class="adjust-btns">
                    <button class="btn btn-outline btn-xs" (click)="adjustInvStock(inv, 10)">+10</button>
                    <button class="btn btn-outline btn-xs" (click)="adjustInvStock(inv, -5)">-5</button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        }

        <!-- ═══ CUSTOMERS TABLE ═══ -->
        @else {
          <thead>
            <tr>
              <th>READER NAME</th>
              <th>EMAIL & PHONE</th>
              <th>TOTAL ORDERS</th>
              <th>LIFETIME SPEND</th>
              <th>JOINED</th>
            </tr>
          </thead>
          <tbody>
            @for (c of filteredCustomers; track c.email) {
              <tr>
                <td><b>{{ c.name }}</b></td>
                <td>{{ c.email }}<br><small class="muted">{{ c.phone }}</small></td>
                <td>{{ c.orders }} orders</td>
                <td><strong>{{ c.spent | currency:'INR':'symbol':'1.0-0' }}</strong></td>
                <td>{{ c.joined }}</td>
              </tr>
            }
          </tbody>
        }
      </table>
    </div>
  </div>

  <!-- ADD BOOK MODAL (FE-28) -->
  @if (showAddBookModal) {
    <div class="modal-backdrop">
      <div class="book-modal" (click)="$event.stopPropagation()">
        <div class="modal-head">
          <div>
            <h3>{{ editingBookId ? 'Edit Book Details' : 'Add New Book to Catalogue' }}</h3>
            <small class="muted">Use book descriptions and cover images only when Raga Books has permission to display them.</small>
          </div>
          <button type="button" aria-label="Close" class="close-btn" [disabled]="savingBook" (click)="closeBookModal()">✕</button>
        </div>

        <form #bookForm="ngForm" (ngSubmit)="submitNewBook()" class="modal-form">
          <div class="form-row-2">
            <label>Book Title (English) *
              <input class="form-control" [(ngModel)]="newBook.title" name="title" required placeholder="e.g. Sivagamiyin Sabatham" />
            </label>
            <label>Subtitle / Tamil title
              <input class="form-control" [(ngModel)]="newBook.subtitle" name="subtitle" maxlength="500" />
            </label>
          </div>

          <div class="form-row-2">
            <label>Author *
              <select class="form-control" [(ngModel)]="newBook.authorId" name="authorId" required>
                <option [ngValue]="null">Select author</option>
                @for (author of authors; track author.id) { <option [ngValue]="author.id">{{ author.name }}</option> }
              </select>
            </label>
            <label>Translated by
              <select class="form-control" [(ngModel)]="newBook.translatorId" name="translatorId">
                <option [ngValue]="null">No translator</option>
                @for (author of authors; track author.id) { <option [ngValue]="author.id">{{ author.name }}</option> }
              </select>
            </label>
          </div>

          <div class="form-row-2">
            <label>Publisher *
              <select class="form-control" [(ngModel)]="newBook.publisherId" name="publisherId" required>
                <option [ngValue]="null">Select publisher</option>
                @for (publisher of publishers; track publisher.id) { <option [ngValue]="publisher.id">{{ publisher.name }}</option> }
              </select>
            </label>
            <label>Category *
              <select class="form-control" [(ngModel)]="newBook.categoryId" name="categoryId" required>
                <option [ngValue]="null">Select category</option>
                @for (category of rootCategories; track category.id) { <option [ngValue]="category.id">{{ category.name }}</option> }
              </select>
            </label>
          </div>

          <div class="form-row-3">
            <label>Language *
              <select class="form-control" [(ngModel)]="newBook.languageCode" name="languageCode" required>
                <option value="">Select language</option>
                <option value="ta">Tamil</option><option value="en">English</option>
                <option value="ml">Malayalam</option><option value="hi">Hindi</option>
                <option value="sa">Sanskrit</option><option value="te">Telugu</option>
                <option value="kn">Kannada</option><option value="bn">Bengali</option>
                <option value="mr">Marathi</option><option value="ur">Urdu</option>
              </select>
            </label>
            <label>Format *
              <select class="form-control" [(ngModel)]="newBook.format" name="format" required>
                <option value="paperback">Paperback</option><option value="hardcover">Hardcover</option>
              </select>
            </label>
            <label>Edition
              <input class="form-control" [(ngModel)]="newBook.edition" name="edition" maxlength="80" placeholder="e.g. 2nd Edition" />
            </label>
          </div>

          <div class="form-row-3">
            <label>Released year
              <input class="form-control" type="number" [(ngModel)]="newBook.publicationYear" name="publicationYear" min="1000" max="9999" />
            </label>
            <label>ISBN-13
              <input class="form-control" [(ngModel)]="newBook.isbn13" name="isbn13" inputmode="numeric" pattern="[0-9]{13}" maxlength="13" placeholder="13 digits" />
            </label>
            <label>Number of pages
              <input class="form-control" type="number" [(ngModel)]="newBook.pageCount" name="pageCount" min="1" max="65535" />
            </label>
          </div>

          <div class="form-row-3">
            <label>MRP (₹) *
              <input class="form-control" type="number" [(ngModel)]="newBook.mrp" name="mrp" min="0.01" step="0.01" required />
            </label>
            <label>Discount (%)
              <select class="form-control" [(ngModel)]="discount" name="discount">
                @if (discount === null) { <option [ngValue]="null">Keep existing price</option> }
                @for (rate of discounts; track rate) {
                  <option [ngValue]="rate">{{ rate }}%</option>
                }
              </select>
            </label>
            <label>Selling Price (₹)
              <input class="form-control" readonly [value]="sellingPricePaise === null ? '' : (sellingPricePaise / 100).toFixed(2)" />
            </label>
          </div>
            <label>Initial stock
              <input class="form-control" type="number" [(ngModel)]="newBook.stockQuantity" name="stockQuantity" min="0" max="1000000" required />
            </label>

          <label>Book Blurb / Description
            <textarea class="form-control" [(ngModel)]="newBook.description" name="description" rows="3" placeholder="Short description of the plot or themes..."></textarea>
          </label>

          <label>Upload book cover
            <input #coverInput class="form-control" type="file" accept="image/jpeg,image/png,image/webp"
              [disabled]="savingBook" (change)="selectCover(coverInput.files?.[0])" />
            <small>JPEG, PNG or WebP · Up to 5 MB and 24 MP. We fit any shape into an 800 × 1200 px cover with white padding.</small>
          </label>
          @if (coverError) { <p role="alert" style="color: #a32919">{{ coverError }}</p> }
          @if (coverFile) {
            @if (coverPreview) {
              <img [src]="coverPreview" alt="Selected book cover" width="100" height="150" style="object-fit: contain; background: white; outline: 1px solid var(--line)" />
            }
            <button type="button" class="btn btn-outline" [disabled]="savingBook"
              (click)="coverInput.value = ''; resetCover()">Clear selection</button>
          } @else {
            <label>Or enter a cover image URL
              <input class="form-control" type="url" [(ngModel)]="newBook.coverImageUrl" name="coverImageUrl" maxlength="2048" placeholder="https://..." />
            </label>
          }

          <label>Storefront status *
            <select class="form-control" [(ngModel)]="newBook.status" name="status" required>
              <option value="active">Active — visible in the storefront</option>
              <option value="draft">Draft — hidden from customers</option>
              <option value="archived">Archived — hidden from customers</option>
            </select>
          </label>

          <div class="modal-foot">
            <button class="btn btn-gold" type="submit" [disabled]="bookForm.invalid || (coverFile && !coverPreview) || savingBook || loadingBookReferences || !authors.length || !publishers.length || !categories.length">
              {{ editingBookId ? 'SAVE BOOK CHANGES' : 'PUBLISH TITLE TO STORE' }}
            </button>
            <button class="btn btn-outline" type="button" (click)="closeBookModal()" [disabled]="savingBook">Cancel</button>
          </div>
          <small class="muted" *ngIf="loadingBookReferences">Loading authors, publishers, and categories…</small>
          <small class="muted" *ngIf="!loadingBookReferences && (!authors.length || !publishers.length || !categories.length)">No existing authors, publishers, or categories were returned. Ask an administrator to add them before publishing a book.</small>
        </form>
      </div>
    </div>
  }
</main>
`,
  styles: [`
    .admin-list-container { padding: 40px 0 70px; }
    .breadcrumb { font-size: 11px; color: var(--muted); margin-bottom: 24px; }
    .breadcrumb a { color: var(--forest); text-decoration: none; }
    .breadcrumb .sep { margin: 0 6px; }

    .list-head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1px solid var(--line); padding-bottom: 24px; margin-bottom: 28px; flex-wrap: wrap; gap: 16px; }

    .toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; gap: 16px; }
    .search-wrap { flex: 1; max-width: 420px; }
    .count-badge { font-size: 11px; font-weight: 700; color: var(--muted); }

    .table-card { background: #fff; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; box-shadow: var(--shadow-sm); }
    .table-responsive { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 12px; text-align: left; }
    .data-table th { padding: 12px 16px; font-size: 9px; font-weight: 700; letter-spacing: .1em; color: var(--muted); border-bottom: 1px solid var(--line); background: #faf9f7; text-transform: uppercase; white-space: nowrap; }
    .data-table td { padding: 14px 16px; border-bottom: 1px solid var(--line); vertical-align: middle; }

    .book-cell { display: flex; align-items: center; gap: 12px; }
    .table-thumb { width: 36px; height: 50px; object-fit: cover; border-radius: 2px; }
    .strike { text-decoration: line-through; margin-left: 6px; }
    .cat-pill { background: #f3f4f6; color: #374151; font-size: 10px; font-weight: 600; padding: 2px 6px; border-radius: 2px; }

    .stock-badge { font-size: 10px; font-weight: 700; color: #166534; background: #dcfce7; padding: 3px 8px; border-radius: 3px; }
    .stock-badge.low { background: #ffedd5; color: #9a3412; }
    .stock-badge.out { background: #fee2e2; color: #dc2626; }

    .status-badge { font-size: 9px; font-weight: 800; letter-spacing: .08em; padding: 3px 8px; border-radius: 3px; text-transform: uppercase; }
    .status-processing { background: #fef3c7; color: #92400e; }
    .status-packed { background: #e0e7ff; color: #3730a3; }
    .status-shipped { background: #dbeafe; color: #1e40af; }
    .status-delivered { background: #dcfce7; color: #15803d; }
    .status-select { font-size: 11px; padding: 4px 8px; border: 1px solid var(--line); border-radius: 3px; width: 110px; }

    .adjust-btns { display: flex; gap: 6px; }
    .btn-xs { font-size: 10px; padding: 4px 8px; }

    .tier-pill { font-size: 10px; font-weight: 700; color: var(--forest); background: #fdfaf6; border: 1px solid var(--gold); padding: 2px 8px; border-radius: 12px; }

    /* MODAL */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(36,61,53,0.6); z-index: 9999; display: grid; place-items: center; padding: 20px; }
    .book-modal { background: #fff; width: 100%; max-width: 600px; border-radius: 8px; padding: 32px; box-shadow: var(--shadow-lg); animation: popUp .2s ease; max-height: 90vh; overflow-y: auto; }
    @keyframes popUp { from { transform: scale(.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    .modal-head { position: sticky; top: -32px; z-index: 1; background: white; margin-top: -32px; padding-top: 32px; display: flex; gap: 12px; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; border-bottom: 1px solid var(--line); padding-bottom: 14px; }
    .modal-head h3 { font: 600 22px 'Playfair Display'; color: var(--forest); margin: 0; }
    .modal-form label { display: block; font-size: 11px; font-weight: 700; color: var(--forest); margin-bottom: 14px; }
    .modal-form .form-control { width: 100%; margin-top: 6px; }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-row-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
    .modal-foot { display: flex; gap: 12px; margin-top: 24px; }
    .modal-foot .btn-gold { flex: 2; }
    .modal-foot .btn-outline { flex: 1; }

    @media (max-width: 760px) {
      .form-row-2, .form-row-3 { grid-template-columns: 1fr; }
      .list-head { flex-direction: column; align-items: flex-start; }
    }
  `]
})
export class AdminListComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  bookService = inject(BookService);
  adminService = inject(AdminService);

  title = 'Books';
  searchQuery = '';
  showAddBookModal = false;
  editingBookId: number | null = null;
  private editingBookSlug = '';
  private editingBookStock = 0;
  newBook = emptyAdminBookForm();
  authors: BackendAuthor[] = [];
  publishers: BackendPublisher[] = [];
  categories: BackendCategory[] = [];
  loadingBookReferences = false;
  savingBook = false;
  adminPage = 1;
  adminPages = 1;
  adminTotal = 0;
  private adminSearchTimer: ReturnType<typeof setTimeout> | null = null;

  orders: any[] = [];
  inventory: any[] = [];
  customers: any[] = [];
  private adminBookRecords: any[] = [];
  private adminBooks: Book[] = [];

  get rootCategories(): BackendCategory[] {
    return this.categories.filter(category => category.parentId === null);
  }

  ngOnInit() {
    this.route.data.subscribe(d => {
      this.title = d['title'] || 'Books';
      this.fetchLiveData();
    });
    this.route.queryParams.subscribe(params => {
      if (params['add'] === '1' && this.title === 'Books') this.openAddBookModal();
    });
  }

  readonly discounts = [0, 5, 10, 15, 20, 25];
  discount: number | null = 0;

  private discountedPaise(mrpPaise: number, rate: number): number {
    return Math.round(mrpPaise * (100 - rate) / 100);
  }

  get sellingPricePaise(): number | null {
    const { mrp, price } = this.newBook;
    if (mrp === null || mrp <= 0) return null;
    if (this.discount === null) return Math.round(Number(price) * 100);
    return this.discountedPaise(Math.round(mrp * 100), this.discount);
  }

  closeBookModal(): void {
    if (this.savingBook) return;
    this.resetCover();
    this.showAddBookModal = false;
  }

  openAddBookModal(): void {
    this.discount = 0;
    this.resetCover();
    this.editingBookId = null;
    this.editingBookSlug = '';
    this.newBook = emptyAdminBookForm();
    this.showAddBookModal = true;
    this.loadingBookReferences = true;
    forkJoin({
      authors: this.adminService.getAuthors(),
      publishers: this.adminService.getPublishers(),
      categories: this.adminService.getCategories()
    }).subscribe({
      next: result => {
        this.authors = result.authors.items;
        this.publishers = result.publishers.items.filter(p => p.status !== 'inactive');
        this.categories = result.categories.items.filter(c => c.isActive !== false);
        this.loadingBookReferences = false;
      },
      error: err => {
        this.loadingBookReferences = false;
        this.toast.show(this.toast.extractErrorMessage(err, 'Could not load book authors, publishers, and categories.'), 'error');
      }
    });
  }

  openEditBook(book: Book): void {
    this.resetCover();
    const record = this.adminBookRecords.find(item => Number(item.id) === book.id);
    if (!record) {
      this.toast.error('Book details are still loading. Please try again.');
      return;
    }
    this.editingBookId = Number(record.id);
    this.editingBookSlug = record.slug || '';
    this.editingBookStock = Number(record.quantityOnHand || 0);
    this.newBook = {
      title: record.title || '',
      subtitle: record.subtitle || '',
      authorId: Number(record.authors?.find((person: any) => person.authorRole === 'author')?.id) || null,
      translatorId: Number(record.authors?.find((person: any) => person.authorRole === 'translator')?.id) || null,
      publisherId: Number(record.publisherId) || null,
      categoryId: Number(record.categories?.find((category: any) => category.parentId === null)?.id) || null,
      originalCategoryId: Number(record.categories?.find((category: any) => category.parentId === null)?.id) || null,
      languageCode: record.languageCode || '',
      format: record.format === 'hardcover' ? 'hardcover' : 'paperback',
      edition: record.edition || '',
      publicationYear: Number(record.publicationYear) || null,
      isbn13: record.isbn13 || '',
      pageCount: Number(record.pageCount) || null,
      price: Number(record.pricePaise || 0) / 100,
      mrp: Number(record.mrpPaise ?? record.pricePaise) / 100,
      stockQuantity: this.editingBookStock,
      description: record.description || '',
      coverImageUrl: record.coverImageUrl || '',
      status: record.status || 'active'
    };
    this.discount = this.discounts.find(rate =>
      this.discountedPaise(Number(record.mrpPaise ?? record.pricePaise), rate) === Number(record.pricePaise)
    ) ?? null;
    this.showAddBookModal = true;
    this.loadingBookReferences = true;
    forkJoin({
      authors: this.adminService.getAuthors(),
      publishers: this.adminService.getPublishers(),
      categories: this.adminService.getCategories()
    }).subscribe({
      next: result => {
        this.authors = result.authors.items;
        this.publishers = result.publishers.items.filter(p => p.status !== 'inactive');
        this.categories = result.categories.items.filter(c => c.isActive !== false);
        this.loadingBookReferences = false;
      },
      error: err => {
        this.loadingBookReferences = false;
        this.toast.error(this.toast.extractErrorMessage(err, 'Could not load book references.'));
      }
    });
  }

  fetchLiveData() {
    if (this.title === 'Orders') {
      this.adminService.getOrders().subscribe({
        next: res => {
          if (res?.items && res.items.length > 0) {
            this.orders = res.items.map(o => ({
              id: o.orderNumber || `#BH-${o.id}`,
              rawId: o.id,
              customer: o.customerName || `Customer #${o.userId}`,
              email: o.customerEmail || '',
              details: o.items && o.items.length > 0
                ? o.items.map(i => `${i.title} (x${i.quantity})`).join(', ')
                : '',
              total: '₹' + Math.round((o.totalPaise || 0) / 100).toLocaleString('en-IN'),
              status: o.status ? (o.status.charAt(0).toUpperCase() + o.status.slice(1)) : 'Processing',
              date: o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
            }));
          }
        },
        error: () => { }
      });
    } else if (this.title === 'Inventory' || this.title === 'Books') {
      this.fetchAdminBooks(this.title === 'Books' ? this.adminPage : 1, this.title === 'Books' ? this.searchQuery : '');
    } else if (this.title === 'Customers') {
      this.fetchAdminCustomers(1, this.searchQuery);
    }
  }

  onSearchChange(value: string): void {
    if (this.title !== 'Books' && this.title !== 'Customers') return;
    if (this.adminSearchTimer) clearTimeout(this.adminSearchTimer);
    this.adminSearchTimer = setTimeout(() => {
      if (this.title === 'Books') this.fetchAdminBooks(1, value);
      else this.fetchAdminCustomers(1, value);
    }, 250);
  }

  changeAdminPage(page: number): void {
    if (page < 1 || page > this.adminPages) return;
    if (this.title === 'Customers') this.fetchAdminCustomers(page, this.searchQuery);
    else this.fetchAdminBooks(page, this.searchQuery);
  }

  private fetchAdminBooks(page: number, query: string): void {
    this.adminService.getBooks(page, 50, query).subscribe({
      next: res => {
        const records = res?.items || [];
        this.adminPage = res.pagination?.page || page;
        this.adminPages = res.pagination?.pages || 1;
        this.adminTotal = res.pagination?.total ?? records.length;
        this.adminBookRecords = records;
        this.adminBooks = records.map((record: any) => this.mapAdminBook(record));
        this.inventory = records.map((book: any) => ({
          id: book.id,
          title: book.title,
          sku: book.isbn13 || `BH-BOOK-${book.id}`,
          stock: Number(book.quantityOnHand ?? 0)
        }));
      },
      error: err => this.toast.error(this.toast.extractErrorMessage(err, 'Could not load books.'))
    });
  }

  private fetchAdminCustomers(page: number, query: string): void {
    this.adminService.getCustomers(page, 50, query).subscribe({
      next: res => {
        this.adminPage = res.pagination?.page || page;
        this.adminPages = res.pagination?.pages || 1;
        this.adminTotal = res.pagination?.total ?? res.items.length;
        this.customers = res.items.map((customer: any) => ({
          id: customer.id,
          name: customer.fullName || 'Customer',
          email: customer.email || '',
          phone: customer.phone || '',
          orders: Number(customer.orderCount || 0),
          spent: Number(customer.totalSpentPaise || 0) / 100,
          joined: customer.createdAt ? new Date(customer.createdAt).toLocaleDateString('en-IN') : '—'
        }));
      },
      error: err => this.toast.error(this.toast.extractErrorMessage(err, 'Could not load customers.'))
    });
  }

  get filteredBooks(): Book[] {
    const q = this.searchQuery.toLowerCase().trim();
    const list = this.adminBooks;
    if (!q) return list;
    return list.filter(b => [
      b.title, b.titleTamil, b.author, b.translator, b.publisher, b.category, b.subject, b.language,
      b.isbn, b.edition, b.format, b.pages, b.year, b.price, b.mrp
    ].join(' ').toLowerCase().includes(q));
  }

  private mapAdminBook(record: any): Book {
    const people = record.authors || [];
    const author = people.find((person: any) => person.authorRole === 'author') || people[0];
    const category = record.categories?.find((item: any) => item.parentId === null)?.name || record.categories?.[0]?.name || '';
    const subject = record.categories?.find((item: any) => item.parentId !== null)?.name || '';
    const languageLabels: Record<string, string> = {
      ta: 'Tamil', en: 'English', ml: 'Malayalam', hi: 'Hindi', sa: 'Sanskrit',
      te: 'Telugu', kn: 'Kannada', bn: 'Bengali', mr: 'Marathi', ur: 'Urdu'
    };
    const code = String(record.languageCode || '').toLowerCase();
    return {
      id: Number(record.id),
      slug: record.slug,
      title: record.title,
      titleTamil: record.subtitle || undefined,
      author: author?.name || '',
      translator: record.translatedBy || people.filter((person: any) => person.authorRole === 'translator').map((person: any) => person.name).join(', ') || undefined,
      publisher: record.publisherName || '',
      language: languageLabels[code] || code.toUpperCase(),
      category,
      subject: subject || undefined,
      price: Number(record.pricePaise || 0) / 100,
      mrp: record.mrpPaise == null ? Number(record.pricePaise || 0) / 100 : Number(record.mrpPaise) / 100,
      rating: 0,
      reviews: 0,
      stock: Number(record.quantityOnHand || 0),
      cover: record.coverImageUrl || '',
      status: record.status || 'draft',
      description: record.description || record.subtitle || '',
      isbn: record.isbn13 || '',
      pages: Number(record.pageCount || 0),
      year: Number(record.publicationYear || 0),
      format: record.format === 'hardcover' ? 'hardcover' : 'paperback',
      edition: record.edition || undefined
    };
  }

  get filteredOrders() {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.orders;
    return this.orders.filter(o => [o.id, o.customer, o.email, o.details, o.status].join(' ').toLowerCase().includes(q));
  }

  get filteredInventory() {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.inventory;
    return this.inventory.filter(i => [i.title, i.sku].join(' ').toLowerCase().includes(q));
  }

  readonly fallbackCover = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='420' viewBox='0 0 300 420'%3E%3Crect width='300' height='420' fill='%23173329'/%3E%3Crect x='18' y='18' width='264' height='384' fill='none' stroke='%23c69b62' stroke-width='2'/%3E%3Ctext x='150' y='210' fill='%23c69b62' font-family='serif' font-size='28' text-anchor='middle'%3ERaga Books%3C/text%3E%3C/svg%3E";

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && img.src !== this.fallbackCover) {
      img.src = this.fallbackCover;
    }
  }

  get filteredCustomers() {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.customers;
    return this.customers.filter(c => [c.name, c.email, c.phone, c.tier].join(' ').toLowerCase().includes(q));
  }

  get filteredRows() {
    if (this.title === 'Books') return this.filteredBooks;
    if (this.title === 'Orders') return this.filteredOrders;
    if (this.title === 'Inventory') return this.filteredInventory;
    return this.filteredCustomers;
  }

  updateOrderStatus(order: any, newStatus: string) {
    const rawId = order.rawId || Number(String(order.id).replace(/\D/g, ''));
    const backendStatus = newStatus.toLowerCase() as any;
    if (rawId) {
      const toastId = this.toast.loading(`Updating order ${order.id}...`);
      this.adminService.updateOrderStatus(rawId, { status: backendStatus }).subscribe({
        next: (res) => {
          order.status = newStatus;
          this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, `Order ${order.id} status changed to ${newStatus}.`), 'success');
        },
        error: (err) => {
          this.toast.resolve(toastId, this.toast.extractErrorMessage(err, `Failed to update order ${order.id}.`), 'error');
        }
      });
    }
  }

  adjustInvStock(item: any, delta: number) {
    const nextStock = Math.max(0, item.stock + delta);
    const toastId = this.toast.loading(`Updating stock for ${item.title}...`);
    this.adminService.updateInventory(item.id, nextStock).subscribe({
      next: (res) => {
        item.stock = nextStock;
        this.bookService.updateStock(item.id, delta);
        this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, `Adjusted ${item.title} stock by ${delta > 0 ? '+' : ''}${delta} units.`), 'success');
      },
      error: (err) => {
        this.toast.resolve(toastId, this.toast.extractErrorMessage(err, `Failed to adjust stock for ${item.title}.`), 'error');
      }
    });
  }

  coverFile?: File;
  coverPreview = '';
  coverError = '';

  resetCover() {
    if (this.coverPreview) URL.revokeObjectURL(this.coverPreview);
    this.coverPreview = this.coverError = '';
    this.coverFile = undefined;
  }

  ngOnDestroy() { this.resetCover(); }

  async selectCover(file?: File) {
    this.resetCover();
    if (!file) return;
    this.coverFile = file;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      this.coverError = 'Choose a JPEG, PNG or WebP image up to 5 MB.';
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (file !== this.coverFile) return;
      const { naturalWidth: w, naturalHeight: h } = image;
      if (w * h > 24000000) {
        this.coverError = 'This image exceeds 24 megapixels. Choose a smaller file.';
        return;
      }
      this.coverPreview = url;
    } catch {
      if (file === this.coverFile) this.coverError = 'Unable to read this image. Choose another file.';
    } finally {
      if (this.coverPreview !== url) URL.revokeObjectURL(url);
    }
  }

  async submitNewBook() {
    if (this.savingBook || (this.coverFile && !this.coverPreview)) return;
    const title = this.newBook.title.trim();
    const pricePaise = this.sellingPricePaise;
    const mrpPaise = Math.round(Number(this.newBook.mrp) * 100);
    if (!title || !this.newBook.authorId || !this.newBook.publisherId || !this.newBook.categoryId ||
        !this.newBook.languageCode || pricePaise === null || !Number.isSafeInteger(pricePaise) || pricePaise <= 0) return;
    if (!Number.isSafeInteger(mrpPaise) || mrpPaise < pricePaise) {
      this.toast.show('MRP must be equal to or greater than the selling price.', 'error');
      return;
    }

    const slugBase = catalogSlug(title) || 'book';
    const backendPayload = {
      publisherId: Number(this.newBook.publisherId),
      title,
      subtitle: this.newBook.subtitle.trim() || null,
      slug: this.editingBookId ? this.editingBookSlug : `${slugBase}-${Date.now()}`,
      description: this.newBook.description.trim() || null,
      isbn13: this.newBook.isbn13.trim() || null,
      languageCode: this.newBook.languageCode,
      format: this.newBook.format,
      edition: this.newBook.edition.trim() || null,
      pageCount: this.newBook.pageCount ? Number(this.newBook.pageCount) : null,
      publicationYear: this.newBook.publicationYear ? Number(this.newBook.publicationYear) : null,
      coverImageUrl: this.newBook.coverImageUrl.trim() || null,
      pricePaise,
      mrpPaise,
      stockQuantity: Number(this.newBook.stockQuantity),
      status: this.newBook.status,
      authorIds: [Number(this.newBook.authorId)],
      translatorIds: this.newBook.translatorId ? [Number(this.newBook.translatorId)] : [],
      categoryIds: [Number(this.newBook.categoryId)]
    };

    this.savingBook = true;
    const titleSnapshot = title;
    const isEditing = this.editingBookId !== null;
    const toastId = this.toast.loading(`${isEditing ? 'Saving' : 'Adding'} "${titleSnapshot}"...`);
    const finish = (message: string) => {
      this.resetCover();
      this.bookService.refreshCatalog();
      this.toast.resolve(toastId, message, 'success');
      this.savingBook = false;
      this.showAddBookModal = false;
      this.editingBookId = null;
      this.newBook = emptyAdminBookForm();
      this.fetchLiveData();
    };
    const fail = (err: unknown) => {
      this.savingBook = false;
      this.toast.resolve(toastId, this.toast.extractErrorMessage(err, `Could not ${isEditing ? 'update' : 'add'} this book.`), 'error');
    };

    if (this.coverFile) {
      try {
        const { filename } = await firstValueFrom(this.adminService.uploadBookCover(this.coverFile));
        backendPayload.coverImageUrl = new URL(`${environment.apiUrl}/covers/${filename}`, location.origin).href;
      } catch (err) {
        fail(err);
        return;
      }
    }
    if (this.editingBookId !== null) {
      const { stockQuantity, categoryIds, ...details } = backendPayload;
      const bookPayload = this.newBook.categoryId === this.newBook.originalCategoryId
        ? details
        : { ...details, categoryIds };
      this.adminService.updateBook(this.editingBookId, bookPayload).subscribe({
        next: res => {
          if (Number(stockQuantity) === this.editingBookStock) {
            finish(this.toast.extractSuccessMessage(res, `"${titleSnapshot}" updated.`));
            return;
          }
          this.adminService.updateInventory(this.editingBookId!, Number(stockQuantity)).subscribe({
            next: stockRes => finish(this.toast.extractSuccessMessage(stockRes, `"${titleSnapshot}" and its stock were updated.`)),
            error: err => {
              this.savingBook = false;
              this.toast.resolve(toastId, `Book details were saved, but stock update failed: ${this.toast.extractErrorMessage(err, 'retry the stock update')}`, 'error');
              this.fetchLiveData();
            }
          });
        },
        error: fail
      });
      return;
    }

    this.adminService.createBook(backendPayload).subscribe({
      next: res => finish(this.toast.extractSuccessMessage(res, `"${titleSnapshot}" added to the catalogue.`)),
      error: fail
    });
  }
}
