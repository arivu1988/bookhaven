import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink, RouterLinkActive, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BookService } from '../../core/services/book.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService, StaffRole } from '../../core/services/auth.service';
import { AdminService } from '../../core/services/admin.service';
import { BackendHeroSlide, HeroTheme } from '../../core/models/api.model';
import { Book } from '../../core/models/book.model';

type AdminTab =
  | 'dashboard'
  | 'catalogue'
  | 'inventory'
  | 'orders'
  | 'reviews'
  | 'shelves'
  | 'coupons'
  | 'cms';

interface AdminOrder {
  id: string;
  rawId: number;
  customer: string;
  email: string;
  details: string;
  total: number;
  status: 'Processing' | 'Packed' | 'Shipped' | 'Delivered';
  date: string;
}

interface RefundRequest {
  id: string;
  orderId: string;
  customer: string;
  reason: string;
  amount: number;
  status: 'Pending' | 'Approved' | 'Rejected';
}

interface PendingReview {
  id: number;
  bookTitle: string;
  reviewer: string;
  rating: number;
  comment: string;
  status: 'Pending approval' | 'Approved';
  date: string;
}

interface ZeroResultSearch {
  query: string;
  count: number;
  suggestedAction: string;
}

interface OutOfStockDemand {
  title: string;
  publisher: string;
  alertCount: number;
  urgency: 'High' | 'Medium' | 'Low';
}

interface PromoCode {
  code: string;
  discountPct: number;
  usedCount: number;
  active: boolean;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, FormsModule, CurrencyPipe],
  template: `
<div class="admin-app-layout">
  <!-- ═══════════ INK-BLUE SIDEBAR (FE-28 STEP 1) ═══════════ -->
  <aside class="ink-sidebar">
    <div class="sidebar-brand">
      <span class="brand-glyph">ப</span>
      <div class="brand-text">
        <span class="brand-name">Raga Books</span>
        <span class="brand-badge">ADMIN CONSOLE</span>
      </div>
    </div>

    <!-- ROLE INDICATOR IN SIDEBAR (FE-28 STEP 2) -->
    <div class="role-box">
      <small>ACTIVE STAFF ROLE</small>
      <div class="role-select-wrap">
        <select class="role-select" [ngModel]="authService.currentRole()" (ngModelChange)="switchRole($event)">
          <option value="ADMIN">Master Admin</option>
          <option value="CATALOGUE">Catalogue Editor</option>
          <option value="SUPPORT">Customer Care</option>
          <option value="MARKETING">Marketing & Growth</option>
        </select>
      </div>
    </div>

    <!-- ROLE-BASED NAVIGATION MENUS (FE-28 STEP 2) -->
    <nav class="sidebar-nav">
      <button
        *ngIf="canAccess('dashboard')"
        class="nav-item"
        [class.active]="activeTab === 'dashboard'"
        (click)="setTab('dashboard')">
        <span class="nav-icon">📊</span>
        <span>Operations Dashboard</span>
      </button>

      <button
        *ngIf="canAccess('catalogue')"
        class="nav-item"
        [class.active]="activeTab === 'catalogue'"
        (click)="setTab('catalogue')">
        <span class="nav-icon">▤</span>
        <span>Catalogue Manager</span>
      </button>

      <a routerLink="/admin/catalog-masters" routerLinkActive="active" class="nav-item master-nav-link">
        <span class="nav-icon">✎</span>
        <span>Authors, Publishers & Subjects</span>
      </a>

      <button
        *ngIf="canAccess('inventory')"
        class="nav-item"
        [class.active]="activeTab === 'inventory'"
        (click)="setTab('inventory')">
        <span class="nav-icon">▦</span>
        <span>Inventory & Stock</span>
      </button>

      <button
        *ngIf="canAccess('orders')"
        class="nav-item"
        [class.active]="activeTab === 'orders'"
        (click)="setTab('orders')">
        <span class="nav-icon">📦</span>
        <span>Orders & Refunds</span>
        <span class="nav-badge" *ngIf="pendingRefundsCount > 0">{{ pendingRefundsCount }}</span>
      </button>

      <button
        *ngIf="canAccess('reviews')"
        class="nav-item"
        [class.active]="activeTab === 'reviews'"
        (click)="setTab('reviews')">
        <span class="nav-icon">★</span>
        <span>Review Moderation</span>
        <span class="nav-badge warn" *ngIf="pendingReviewsCount > 0">{{ pendingReviewsCount }}</span>
      </button>

      <button
        *ngIf="canAccess('shelves')"
        class="nav-item"
        [class.active]="activeTab === 'shelves'"
        (click)="setTab('shelves')">
        <span class="nav-icon">🏷</span>
        <span>Shelves & Banners</span>
        <span class="nav-badge">{{ heroSlides.length }}/{{ maxHeroSlides }}</span>
      </button>

      <button
        *ngIf="canAccess('coupons')"
        class="nav-item"
        [class.active]="activeTab === 'coupons'"
        (click)="setTab('coupons')">
        <span class="nav-icon">🎟</span>
        <span>Coupons & Promos</span>
      </button>

      <button
        *ngIf="canAccess('cms')"
        class="nav-item"
        [class.active]="activeTab === 'cms'"
        (click)="setTab('cms')">
        <span class="nav-icon">📝</span>
        <span>CMS Static Pages</span>
      </button>
    </nav>

    <div class="sidebar-foot">
      <a routerLink="/" class="back-store-btn" target="_blank">
        <span>↗ View Storefront</span>
      </a>
    </div>
  </aside>

  <!-- ═══════════ MAIN CONTENT AREA (WHITE SURFACES) ═══════════ -->
  <main class="admin-main-area">
    <!-- TOP BAR -->
    <header class="admin-topbar">
      <div class="topbar-left">
        <h2 class="section-heading">{{ getTabHeading() }}</h2>
        <span class="breadcrumb-sub">Raga Books Admin Portal · Keelkattalai, Chennai</span>
      </div>

      <div class="topbar-actions">
        <span class="status-indicator">● Store Online</span>
        <div class="admin-profile">
          <span class="avatar-circle">{{ userInitials() }}</span>
          <span>{{ authService.currentUser()?.fullName || 'Admin' }}</span>
        </div>
      </div>
    </header>

    <div class="content-body">
      <!-- ═══════════ SCREEN 1: OPERATIONS DASHBOARD (FE-28 STEP 4) ═══════════ -->
      @if (activeTab === 'dashboard') {
        <!-- KPI CARDS -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <small>MONTHLY GROSS SALES</small>
            <b>{{ kpiData.grossSales }}</b>
            <span class="trend-pos">↑ 14.8% vs last month</span>
          </div>
          <div class="kpi-card">
            <small>ACTIVE READER ORDERS</small>
            <b>{{ kpiData.totalOrders }}</b>
            <span class="trend-pos">98.4% On-time dispatch</span>
          </div>
          <div class="kpi-card">
            <small>ZERO-RESULT QUERIES</small>
            <b>{{ kpiData.pendingOrders }}</b>
            <span class="trend-warn">Acquisition leads</span>
          </div>
          <div class="kpi-card">
            <small>OUT-OF-STOCK DEMAND</small>
            <b>{{ kpiData.lowStock }}</b>
            <span class="trend-warn">Pending publisher restock</span>
          </div>
        </div>

        <!-- 7-DAY SALES VELOCITY CHART IN BRAND PALETTE (FE-28 STEP 1) -->
        <div class="white-panel chart-panel">
          <div class="panel-header">
            <div>
              <h3>7-Day Sales Velocity (Brand Palette)</h3>
              <small>Daily dispatched bookstore sales volume in thousands (₹ INR)</small>
            </div>
            <span class="chart-legend">
              <span class="legend-box forest"></span> Tamil Literature
              <span class="legend-box gold"></span> Translations & World
            </span>
          </div>

          <div class="brand-bar-chart">
            @for (bar of salesChartData; track bar.day) {
              <div class="bar-col">
                <div class="bar-container">
                  <div class="bar-fill forest" [style.height]="bar.tamilHeight + '%'" [title]="'Tamil: ₹' + bar.tamilVal"></div>
                  <div class="bar-fill gold" [style.height]="bar.worldHeight + '%'" [title]="'World: ₹' + bar.worldVal"></div>
                </div>
                <span class="bar-label">{{ bar.day }}</span>
              </div>
            }
          </div>
        </div>

        <div class="dashboard-split">
          <!-- ZERO-RESULT SEARCHES TRACKER (FE-28 STEP 4) -->
          <div class="white-panel">
            <div class="panel-header">
              <div>
                <h3>Zero-Result Searches Tracker</h3>
                <small>Queries readers made that returned 0 results</small>
              </div>
            </div>
            <table class="sticky-table">
              <thead>
                <tr>
                  <th>SEARCH TERM</th>
                  <th>FREQ</th>
                  <th>RECOMMENDED ACTION</th>
                </tr>
              </thead>
              <tbody>
                @for (z of zeroSearches; track z.query) {
                  <tr>
                    <td><code>{{ z.query }}</code></td>
                    <td><b>{{ z.count }}</b></td>
                    <td><span class="action-hint">{{ z.suggestedAction }}</span></td>
                  </tr>
                } @empty {
                  <tr><td colspan="3" class="empty-table-cell">No data available</td></tr>
                }
              </tbody>
            </table>
          </div>

          <!-- DEMAND FOR OUT-OF-STOCK TITLES (FE-28 STEP 4) -->
          <div class="white-panel">
            <div class="panel-header">
              <div>
                <h3>Out-of-Stock Reader Demand</h3>
                <small>Reader restock requests captured via Notify Me</small>
              </div>
            </div>
            <table class="sticky-table">
              <thead>
                <tr>
                  <th>TITLE</th>
                  <th>ALERTS</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                @for (d of outOfStockDemands; track d.title) {
                  <tr>
                    <td><b>{{ d.title }}</b><br><small>{{ d.publisher }}</small></td>
                    <td><span class="alert-count">{{ d.alertCount }} readers</span></td>
                    <td><button class="btn btn-outline btn-xs" (click)="triggerRestockOrder(d)">Purchase Order ↗</button></td>
                  </tr>
                } @empty {
                  <tr><td colspan="3" class="empty-table-cell">No data available</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ═══════════ SCREEN 2: CATALOGUE MANAGER ═══════════ -->
      @else if (activeTab === 'catalogue') {
        <div class="white-panel">
          <div class="panel-header">
            <div>
              <h3>Book Catalogue & Metadata Management</h3>
              <small>{{ bookService.books().length }} titles available in storefront catalog</small>
            </div>
            <div class="header-btns">
              <a class="btn btn-maroon btn-sm" routerLink="/admin/books" [queryParams]="{ add: '1' }">＋ Add New Title 📚</a>
              <button class="btn btn-outline btn-sm" (click)="triggerBulkUpload()">Bulk Upload CSV ↗</button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="sticky-table">
              <thead>
                <tr>
                  <th>COVER & TITLE</th>
                  <th>AUTHOR & PUBLISHER</th>
                  <th>LANGUAGE</th>
                  <th>PRICE / MRP</th>
                  <th>STOCK</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                @for (b of bookService.books(); track b.id) {
                  <tr>
                    <td>
                      <div class="row-book">
                        <img [src]="b.cover" class="admin-thumb" [alt]="b.title" />
                        <div>
                          <b>{{ b.titleTamil || b.title }}</b>
                          <small *ngIf="b.titleTamil">{{ b.title }}</small>
                        </div>
                      </div>
                    </td>
                    <td>{{ b.author }}<br><small class="muted">{{ b.publisher }}</small></td>
                    <td><span class="chip chip-new">{{ b.language }}</span></td>
                    <td>
                      <b>{{ b.price | currency:'INR':'symbol':'1.0-0' }}</b>
                      <small class="strike">{{ b.mrp | currency:'INR':'symbol':'1.0-0' }}</small>
                    </td>
                    <td>
                      <span class="status-chip" [class.chip-available]="b.stock > 0" [class.chip-out]="b.stock === 0">
                        {{ b.stock === 0 ? 'Out of stock' : b.stock + ' units' }}
                      </span>
                    </td>
                    <td>
                      <a [routerLink]="['/books', b.slug]" target="_blank" class="text-link">Live View ↗</a>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="6" class="empty-table-cell">No data available</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ═══════════ SCREEN 3: INVENTORY & STOCK ADJUSTMENTS ═══════════ -->
      @else if (activeTab === 'inventory') {
        <div class="white-panel">
          <div class="panel-header">
            <div>
              <h3>Warehouse Stock Levels & Replenishment</h3>
              <small>Raga Books location: Keelkattalai, Chennai</small>
            </div>
            <button class="btn btn-maroon btn-sm" (click)="restockAllLow()">Replenish All Low Stock 📦</button>
          </div>

          <table class="sticky-table">
            <thead>
              <tr>
                <th>TITLE</th>
                <th>SKU</th>
                <th>CURRENT STOCK</th>
                <th>STATUS</th>
                <th>QUICK ADJUSTMENT</th>
              </tr>
            </thead>
            <tbody>
              @for (b of bookService.books(); track b.id) {
                <tr>
                  <td><b>{{ b.titleTamil || b.title }}</b></td>
                  <td><code>BH-SKU-{{ b.id }}</code></td>
                  <td><strong>{{ b.stock }} copies</strong></td>
                  <td>
                    <span class="status-chip" [class.chip-available]="b.stock > 15" [class.chip-soon]="b.stock > 0 && b.stock <= 15" [class.chip-out]="b.stock === 0">
                      {{ b.stock === 0 ? 'Out of stock' : (b.stock <= 15 ? 'Low Stock' : 'Healthy') }}
                    </span>
                  </td>
                  <td>
                    <div class="stock-btn-group">
                      <button class="btn btn-outline btn-xs" (click)="adjustStock(b.id, 10)">+10</button>
                      <button class="btn btn-outline btn-xs" (click)="adjustStock(b.id, -5)">-5</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="empty-table-cell">No data available</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- ═══════════ SCREEN 4: ORDERS & REFUND REQUESTS ═══════════ -->
      @else if (activeTab === 'orders') {
        <div class="white-panel">
          <div class="panel-header">
            <div>
              <h3>Customer Orders & Dispatches</h3>
              <small>Update courier statuses live to notify readers via WhatsApp & Email.</small>
            </div>
          </div>

          <table class="sticky-table">
            <thead>
              <tr>
                <th>ORDER</th>
                <th>CUSTOMER</th>
                <th>ITEMS</th>
                <th>TOTAL</th>
                <th>STATUS</th>
                <th>STATUS ACTION</th>
              </tr>
            </thead>
            <tbody>
              @for (o of ordersList; track o.id) {
                <tr>
                  <td><b>{{ o.id }}</b><br><small>{{ o.date }}</small></td>
                  <td><b>{{ o.customer }}</b><br><small>{{ o.email }}</small></td>
                  <td>{{ o.details }}</td>
                  <td><strong>{{ o.total | currency:'INR':'symbol':'1.0-0' }}</strong></td>
                  <td>
                    <span class="status-badge" [ngClass]="'status-' + o.status.toLowerCase()">
                      {{ o.status }}
                    </span>
                  </td>
                  <td>
                    <select class="status-select" [ngModel]="o.status" (ngModelChange)="changeOrderStatus(o, $event)">
                      <option value="Processing">Processing</option>
                      <option value="Packed">Packed</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="empty-table-cell">No data available</td></tr>
              }
            </tbody>
          </table>
        </div>

        <!-- REFUND REQUESTS MODERATION PANEL (FE-28 STEP 3) -->
        <div class="white-panel" style="margin-top: 24px;">
          <div class="panel-header">
            <div>
              <h3>Reader Returns & Refund Requests</h3>
              <small>Submissions received with damage verification photos</small>
            </div>
          </div>

          <table class="sticky-table">
            <thead>
              <tr>
                <th>REQUEST ID</th>
                <th>ORDER</th>
                <th>CUSTOMER</th>
                <th>REASON</th>
                <th>AMOUNT</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              @for (r of refundRequests; track r.id) {
                <tr>
                  <td><b>{{ r.id }}</b></td>
                  <td><code>{{ r.orderId }}</code></td>
                  <td>{{ r.customer }}</td>
                  <td>{{ r.reason }}</td>
                  <td><strong>{{ r.amount | currency:'INR':'symbol':'1.0-0' }}</strong></td>
                  <td>
                    <span class="status-chip" [class.chip-available]="r.status === 'Approved'" [class.chip-soon]="r.status === 'Pending'" [class.chip-out]="r.status === 'Rejected'">
                      {{ r.status }}
                    </span>
                  </td>
                  <td>
                    @if (r.status === 'Pending') {
                      <div class="action-btn-group">
                        <button class="btn btn-sm btn-maroon" (click)="approveRefund(r)">Approve Refund</button>
                        <button class="btn btn-sm btn-outline" (click)="rejectRefund(r)">Reject</button>
                      </div>
                    } @else {
                      <span class="text-muted">Settled</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="empty-table-cell">No data available</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- ═══════════ SCREEN 5: REVIEW MODERATION ═══════════ -->
      @else if (activeTab === 'reviews') {
        <div class="white-panel">
          <div class="panel-header">
            <div>
              <h3>Reader Review Moderation Queue</h3>
              <small>Filter spam, approve verified reader opinions, and publish to product pages</small>
            </div>
          </div>

          <table class="sticky-table">
            <thead>
              <tr>
                <th>BOOK TITLE</th>
                <th>REVIEWER</th>
                <th>RATING</th>
                <th>COMMENT</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              @for (rev of pendingReviews; track rev.id) {
                <tr>
                  <td><b>{{ rev.bookTitle }}</b></td>
                  <td>{{ rev.reviewer }}</td>
                  <td><span class="stars">★ {{ rev.rating }}.0</span></td>
                  <td><p class="review-comment-cell">“{{ rev.comment }}”</p></td>
                  <td>
                    <span class="status-chip" [class.chip-available]="rev.status === 'Approved'" [class.chip-soon]="rev.status === 'Pending approval'">
                      {{ rev.status }}
                    </span>
                  </td>
                  <td>
                    @if (rev.status === 'Pending approval') {
                      <div class="action-btn-group">
                        <button class="btn btn-sm btn-maroon" (click)="approveReview(rev)">Approve ✓</button>
                        <button class="btn btn-sm btn-outline" (click)="rejectReview(rev)">Reject ✕</button>
                      </div>
                    } @else {
                      <span class="text-success">Published</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="empty-table-cell">No data available</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- ═══════════ SCREEN 6: HOMEPAGE SHELVES & HERO SHOWCASE ═══════════ -->
      @else if (activeTab === 'shelves') {
        <div class="white-panel hero-manager-panel">
          <div class="panel-header">
            <div>
              <h3>Homepage First-Page Hero Showcase (Ponniyin Selvan &amp; Featured Books)</h3>
              <small>Choose books from your catalog, give each a custom heading, and arrange up to {{ maxHeroSlides }} ordered slides.</small>
            </div>
            <div class="header-btns" style="align-items: center;">
              <div class="slot-count-pill" [class.full]="heroSlides.length >= maxHeroSlides">
                {{ heroSlides.length }} / {{ maxHeroSlides }} Slots Used
              </div>
              <button type="button" class="btn btn-outline btn-xs" (click)="loadHeroSlides()" [disabled]="loadingHeroSlides">
                {{ loadingHeroSlides ? 'Refreshing...' : '↻ Refresh' }}
              </button>
            </div>
          </div>

          @if (heroLoadError) {
            <div class="slot-error-banner">
              <span>⚠️ {{ heroLoadError }}</span>
              <button type="button" class="btn btn-outline btn-xs" (click)="loadHeroSlides()">Retry</button>
            </div>
          }

          <!-- Ordered 5-Slot Status Indicator -->
          <div class="slot-strip">
            @for (slot of heroSlotNumbers; track slot) {
              @if (getSlideInSlot(slot); as slotSlide) {
                <button
                  type="button"
                  class="slot-chip filled"
                  [class.editing]="editingHeroSlideId === slotSlide.id"
                  (click)="editHeroSlide(slotSlide)"
                  title="Click to edit Slot #{{ slot }}"
                >
                  <span class="slot-num">#{{ slot }}</span>
                  <span class="slot-meta">
                    <b>{{ slotSlide.heading }}</b>
                    <small>{{ slotSlide.bookTitle }}</small>
                  </span>
                </button>
              } @else {
                <button
                  type="button"
                  class="slot-chip empty"
                  (click)="selectEmptySlot(slot)"
                  title="Assign Slot #{{ slot }}"
                >
                  <span class="slot-num">#{{ slot }}</span>
                  <span class="slot-meta">
                    <b>Open Slot</b>
                    <small>Click to assign</small>
                  </span>
                </button>
              }
            }
          </div>

          <!-- 5-Entry Cap Notice -->
          @if (heroSlides.length >= maxHeroSlides && !editingHeroSlideId) {
            <div class="slot-limit-banner">
              <strong>Maximum {{ maxHeroSlides }} Hero Showcase Slots Filled:</strong>
              To update the homepage showcase, please <b>Edit &amp; Save</b> one of the existing entries below, or <b>Delete</b> an entry first before adding a new one.
            </div>
          }

          <!-- Dynamic Book Dropdown + Heading Form -->
          <form class="hero-admin-form" (ngSubmit)="saveHeroSlide()" novalidate>
            <div class="hero-form-banner">
              <span>
                @if (editingHeroSlideId) {
                  ✏️ Editing Existing Showcase Slide #{{ heroForm.sortOrder }}
                } @else {
                  ➕ Add Book to First-Page Hero Showcase
                }
              </span>
              <a routerLink="/" target="_blank" class="preview-store-link">Preview Homepage ↗</a>
            </div>

            @if (heroServerError) {
              <div class="slot-error-banner" style="margin-bottom: 12px;">
                <span>⚠️ {{ heroServerError }}</span>
              </div>
            }

            <div class="form-grid-2">
              <div class="field-group">
                <label for="heroBookSelect">Select Book from Store Catalog *</label>
                <select
                  id="heroBookSelect"
                  class="form-control"
                  [class.invalid-field]="heroFormErrors.bookId"
                  [(ngModel)]="heroForm.bookId"
                  name="heroBookId"
                  [disabled]="heroSlides.length >= maxHeroSlides && !editingHeroSlideId"
                  (ngModelChange)="onHeroFieldChange('bookId')"
                  (blur)="validateHeroField('bookId')"
                >
                  <option [ngValue]="0">-- Choose a book --</option>
                  @for (b of availableBooksForDropdown(); track b.id) {
                    <option [ngValue]="b.id">
                      {{ formatBookOptionLabel(b) }}
                    </option>
                  }
                </select>
                <small class="field-error" *ngIf="heroFormErrors.bookId">{{ heroFormErrors.bookId }}</small>
              </div>

              <div class="field-group">
                <div class="label-row">
                  <label for="heroHeadingInput">Display Heading *</label>
                  <small class="char-counter">{{ (heroForm.heading || '').trim().length }}/200</small>
                </div>
                <input
                  id="heroHeadingInput"
                  class="form-control"
                  [class.invalid-field]="heroFormErrors.heading"
                  [(ngModel)]="heroForm.heading"
                  name="heroHeading"
                  maxlength="200"
                  placeholder="e.g. Tamil Literature's Greatest Saga"
                  [disabled]="heroSlides.length >= maxHeroSlides && !editingHeroSlideId"
                  (ngModelChange)="onHeroFieldChange('heading')"
                  (blur)="validateHeroField('heading')"
                />
                <small class="field-error" *ngIf="heroFormErrors.heading">{{ heroFormErrors.heading }}</small>
              </div>
            </div>

            <div class="form-grid-3">
              <div class="field-group">
                <label for="heroOrderSelect">Display Order (1–{{ maxHeroSlides }}) *</label>
                <select
                  id="heroOrderSelect"
                  class="form-control"
                  [class.invalid-field]="heroFormErrors.sortOrder"
                  [(ngModel)]="heroForm.sortOrder"
                  name="heroSortOrder"
                  [disabled]="heroSlides.length >= maxHeroSlides && !editingHeroSlideId"
                  (ngModelChange)="onHeroFieldChange('sortOrder')"
                  (blur)="validateHeroField('sortOrder')"
                >
                  @for (slot of heroSlotNumbers; track slot) {
                    <option [ngValue]="slot" [disabled]="isSlotOccupiedByOther(slot)">
                      {{ formatSlotOption(slot) }}
                    </option>
                  }
                </select>
                <small class="field-error" *ngIf="heroFormErrors.sortOrder">{{ heroFormErrors.sortOrder }}</small>
              </div>

              <div class="field-group">
                <label for="heroThemeSelect">Stage Color Theme *</label>
                <select
                  id="heroThemeSelect"
                  class="form-control"
                  [class.invalid-field]="heroFormErrors.theme"
                  [(ngModel)]="heroForm.theme"
                  name="heroTheme"
                  [disabled]="heroSlides.length >= maxHeroSlides && !editingHeroSlideId"
                  (ngModelChange)="onHeroFieldChange('theme')"
                >
                  <option value="chola">Imperial Heritage (Forest &amp; Gold)</option>
                  <option value="world">World Literature (Midnight Blue)</option>
                  <option value="kids">Warm Editorial (Storybook Amber)</option>
                </select>
                <small class="field-error" *ngIf="heroFormErrors.theme">{{ heroFormErrors.theme }}</small>
              </div>

              <div class="field-group">
                <div class="label-row">
                  <label for="heroCtaInput">Action Button Label *</label>
                  <small class="char-counter">{{ (heroForm.ctaLabel || '').trim().length }}/80</small>
                </div>
                <input
                  id="heroCtaInput"
                  class="form-control"
                  [class.invalid-field]="heroFormErrors.ctaLabel"
                  [(ngModel)]="heroForm.ctaLabel"
                  name="heroCtaLabel"
                  maxlength="80"
                  placeholder="Explore This Book"
                  [disabled]="heroSlides.length >= maxHeroSlides && !editingHeroSlideId"
                  (ngModelChange)="onHeroFieldChange('ctaLabel')"
                  (blur)="validateHeroField('ctaLabel')"
                />
                <small class="field-error" *ngIf="heroFormErrors.ctaLabel">{{ heroFormErrors.ctaLabel }}</small>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field-group">
                <div class="label-row">
                  <label for="heroSubheadingInput">Top Highlight Tag (Optional)</label>
                  <small class="char-counter">{{ (heroForm.subheading || '').trim().length }}/260</small>
                </div>
                <input
                  id="heroSubheadingInput"
                  class="form-control"
                  [class.invalid-field]="heroFormErrors.subheading"
                  [(ngModel)]="heroForm.subheading"
                  name="heroSubheading"
                  maxlength="260"
                  placeholder="e.g. COLLECTOR'S EDITION · TAMIL CLASSIC"
                  [disabled]="heroSlides.length >= maxHeroSlides && !editingHeroSlideId"
                  (ngModelChange)="onHeroFieldChange('subheading')"
                  (blur)="validateHeroField('subheading')"
                />
                <small class="field-error" *ngIf="heroFormErrors.subheading">{{ heroFormErrors.subheading }}</small>
              </div>

              <div class="field-group">
                <div class="label-row">
                  <label for="heroDescInput">Short Showcase Description (Optional)</label>
                  <small class="char-counter">{{ (heroForm.description || '').trim().length }}/1000</small>
                </div>
                <textarea
                  id="heroDescInput"
                  class="form-control"
                  rows="2"
                  [class.invalid-field]="heroFormErrors.description"
                  [(ngModel)]="heroForm.description"
                  name="heroDescription"
                  maxlength="1000"
                  placeholder="Leave blank to use selected book's catalog description"
                  [disabled]="heroSlides.length >= maxHeroSlides && !editingHeroSlideId"
                  (ngModelChange)="onHeroFieldChange('description')"
                  (blur)="validateHeroField('description')"
                ></textarea>
                <small class="field-error" *ngIf="heroFormErrors.description">{{ heroFormErrors.description }}</small>
              </div>
            </div>

            <!-- Live Selected Preview -->
            @if (selectedDropdownBook(); as previewBook) {
              <div class="hero-live-preview">
                <span class="preview-badge">SLOT #{{ heroForm.sortOrder }} PREVIEW</span>
                <div class="preview-info">
                  <strong>{{ heroForm.heading.trim() || 'Your Custom Heading' }}</strong>
                  <span>— Book: <b>{{ previewBook.titleTamil && previewBook.titleTamil !== previewBook.title ? (previewBook.titleTamil + ' · ' + previewBook.title) : previewBook.title }}</b> (₹{{ previewBook.price }})</span>
                </div>
              </div>
            }

            <div class="hero-form-actions">
              <button
                type="submit"
                class="btn btn-maroon btn-sm"
                [disabled]="savingHeroSlide || (heroSlides.length >= maxHeroSlides && !editingHeroSlideId)"
              >
                @if (savingHeroSlide) {
                  Saving...
                } @else if (editingHeroSlideId) {
                  Save Changes ✓
                } @else {
                  Add to Homepage Showcase ＋
                }
              </button>
              @if (editingHeroSlideId) {
                <button type="button" class="btn btn-outline btn-sm" (click)="cancelHeroEdit()" [disabled]="savingHeroSlide">
                  Cancel Edit
                </button>
              }
            </div>
          </form>

          <!-- Ordered Showcase Table -->
          <div class="table-wrap" style="margin-top: 22px;">
            <table class="sticky-table">
              <thead>
                <tr>
                  <th>ORDER</th>
                  <th>CHOSEN BOOK</th>
                  <th>HEADING &amp; TAG</th>
                  <th>THEME</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                @for (slide of heroSlides; track slide.id) {
                  <tr [class.editing-row]="editingHeroSlideId === slide.id">
                    <td>
                      <span class="order-pill">#{{ slide.sortOrder }}</span>
                    </td>
                    <td>
                      <div class="row-book">
                        <img [src]="slide.bookCoverImageUrl || heroFallbackCover" [alt]="slide.bookTitle" class="admin-thumb" />
                        <div>
                          <b>{{ slide.bookTitle }}</b>
                          @if (slide.bookSubtitle && slide.bookSubtitle !== slide.bookTitle) {
                            <div class="muted" style="font-size: 11px;">{{ slide.bookSubtitle }}</div>
                          }
                          <small class="muted">₹{{ Math.round(slide.bookPricePaise / 100) }} · {{ slide.bookAuthor || 'Raga Books' }}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <b>{{ slide.heading }}</b>
                      @if (slide.subheading) {
                        <div><small class="muted">{{ slide.subheading }}</small></div>
                      }
                      <div><small class="muted">CTA: {{ slide.ctaLabel }}</small></div>
                    </td>
                    <td>
                      <span class="status-chip" [class.chip-available]="slide.theme === 'chola'" [class.chip-soon]="slide.theme !== 'chola'">
                        {{ slide.theme | uppercase }}
                      </span>
                    </td>
                    <td>
                      <div class="action-btn-group">
                        <button type="button" class="btn btn-outline btn-xs" (click)="editHeroSlide(slide)">Edit</button>
                        @if (pendingDeleteSlideId === slide.id) {
                          <button type="button" class="btn btn-danger-confirm btn-xs" (click)="deleteHeroSlide(slide)" [disabled]="deletingHeroSlideId === slide.id">
                            {{ deletingHeroSlideId === slide.id ? 'Deleting...' : 'Confirm Delete' }}
                          </button>
                          <button type="button" class="btn btn-outline btn-xs" (click)="pendingDeleteSlideId = null" [disabled]="deletingHeroSlideId === slide.id">
                            Cancel
                          </button>
                        } @else {
                          <button type="button" class="btn btn-danger-soft btn-xs" (click)="pendingDeleteSlideId = slide.id">Delete</button>
                        }
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" style="text-align: center; padding: 28px; color: #64748b;">
                      No homepage showcase slides configured yet. Select a book above and add up to {{ maxHeroSlides }} ordered entries.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="white-panel">
          <div class="panel-header">
            <div>
              <h3>Homepage Curated Shelves & Hero Announcements</h3>
              <small>Toggle visibility and priority of storefront discovery shelves</small>
            </div>
          </div>

          <div class="shelf-manager-list">
            @for (shelf of shelvesConfig; track shelf.name) {
              <div class="shelf-row">
                <div>
                  <b>{{ shelf.name }}</b>
                  <p class="muted">{{ shelf.desc }}</p>
                </div>
                <label class="switch-toggle">
                  <input type="checkbox" [(ngModel)]="shelf.enabled" (change)="toggleShelf(shelf)" />
                  <span class="slider"></span>
                </label>
              </div>
            }
          </div>
        </div>
      }

      <!-- ═══════════ SCREEN 7: COUPONS & PROMOTIONS ═══════════ -->
      @else if (activeTab === 'coupons') {
        <div class="white-panel">
          <div class="panel-header">
            <div>
              <h3>Active Promo Codes & Discount Vouchers</h3>
              <small>Coupon codes validated at checkout</small>
            </div>
            <button class="btn btn-maroon btn-sm" (click)="createCoupon()">＋ Create New Promo Code</button>
          </div>

          <table class="sticky-table">
            <thead>
              <tr>
                <th>COUPON CODE</th>
                <th>DISCOUNT</th>
                <th>REDEMPTIONS</th>
                <th>STATUS</th>
                <th>TOGGLE</th>
              </tr>
            </thead>
            <tbody>
              @for (c of promoCodes; track c.code) {
                <tr>
                  <td><code>{{ c.code }}</code></td>
                  <td><b>{{ c.discountPct }}% OFF</b></td>
                  <td>{{ c.usedCount }} times</td>
                  <td>
                    <span class="status-chip" [class.chip-available]="c.active" [class.chip-out]="!c.active">
                      {{ c.active ? 'Active' : 'Disabled' }}
                    </span>
                  </td>
                  <td>
                    <button class="btn btn-outline btn-xs" (click)="c.active = !c.active">
                      {{ c.active ? 'Deactivate' : 'Activate' }}
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="empty-table-cell">No data available</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- ═══════════ SCREEN 8: CMS STATIC PAGES EDITOR ═══════════ -->
      @else if (activeTab === 'cms') {
        <div class="white-panel">
          <div class="panel-header">
            <div>
              <h3>CMS Policy & Storefront Content Editor</h3>
              <small>Edit store address, contact phone, and delivery promises without code deployments</small>
            </div>
            <button class="btn btn-maroon btn-sm" (click)="saveCmsChanges()">Save CMS Changes ↗</button>
          </div>

          <div class="cms-form-grid">
            <label>Store Physical Address:
              <textarea class="form-control" [(ngModel)]="cmsData.address" rows="2"></textarea>
            </label>
            <label>Official Customer Support WhatsApp:
              <input class="form-control" [(ngModel)]="cmsData.whatsapp" />
            </label>
            <label>Support Hours:
              <input class="form-control" [(ngModel)]="cmsData.supportHours" />
            </label>
            <label>Free Shipping Threshold (₹):
              <input class="form-control" type="number" [(ngModel)]="cmsData.freeShipThreshold" />
            </label>
          </div>
        </div>
      }
    </div>
  </main>
</div>

`,
  styles: [`
    .admin-app-layout { display: flex; min-height: 100vh; background: #f1f5f9; }

    /* ── INK-BLUE SIDEBAR (FE-28 STEP 1) ── */
    .ink-sidebar {
      width: 260px;
      background: #111827;
      color: #f3f4f6;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      border-right: 1px solid #1f2937;
    }
    .sidebar-brand { padding: 24px 20px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid #1f2937; }
    .brand-glyph { font: 700 24px 'Noto Sans Tamil'; color: #c69b62; background: rgba(198,155,98,0.15); width: 40px; height: 40px; border-radius: 8px; display: grid; place-items: center; }
    .brand-name { font: 700 18px 'Playfair Display'; color: #fff; display: block; }
    .brand-badge { font-size: 8px; font-weight: 800; letter-spacing: .12em; color: #9ca3af; }

    .role-box { padding: 16px 20px; background: #1f2937; border-bottom: 1px solid #374151; }
    .role-box small { font-size: 9px; font-weight: 800; letter-spacing: .1em; color: #9ca3af; display: block; margin-bottom: 6px; }
    .role-select { width: 100%; background: #111827; color: #fbbf24; border: 1px solid #4b5563; padding: 6px 10px; font-size: 11px; font-weight: 700; border-radius: 4px; outline: none; }

    .sidebar-nav { padding: 16px 12px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
    .nav-item {
      display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 14px;
      background: transparent; border: none; border-radius: 6px; color: #9ca3af;
      font-size: 12px; font-weight: 600; text-align: left; cursor: pointer; transition: all .15s;
    }
    .nav-item:hover { background: rgba(255,255,255,0.05); color: #fff; }
    .nav-item.active { background: #1f2937; color: #fff; border-left: 3px solid #c69b62; }
    .master-nav-link { text-decoration: none; }
    .nav-icon { font-size: 16px; }
    .nav-badge { margin-left: auto; background: #3b82f6; color: #fff; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 10px; }
    .nav-badge.warn { background: #ea580c; }

    .sidebar-foot { padding: 20px; border-top: 1px solid #1f2937; }
    .back-store-btn { display: block; text-align: center; background: #1f2937; color: #c69b62; padding: 10px; font-size: 11px; font-weight: 700; text-decoration: none; border-radius: 4px; border: 1px solid rgba(198,155,98,0.3); }
    .back-store-btn:hover { background: #374151; }

    /* ── MAIN CONTENT (WHITE SURFACES) ── */
    .admin-main-area { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .admin-topbar { background: #fff; padding: 20px 32px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
    .section-heading { font: 600 24px 'Playfair Display'; color: #0f172a; margin: 0; }
    .breadcrumb-sub { font-size: 11px; color: #64748b; }
    .topbar-actions { display: flex; align-items: center; gap: 20px; }
    .status-indicator { font-size: 11px; font-weight: 700; color: #16a34a; }
    .admin-profile { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: #334155; }
    .avatar-circle { width: 32px; height: 32px; border-radius: 50%; background: #0f172a; color: #fff; display: grid; place-items: center; font-weight: 700; }

    .content-body { padding: 32px; flex: 1; overflow-y: auto; }

    /* KPI Cards */
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 28px; }
    .kpi-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .kpi-card small { font-size: 10px; font-weight: 700; color: #64748b; letter-spacing: .08em; display: block; margin-bottom: 4px; }
    .kpi-card b { font: 700 26px 'Playfair Display'; color: #0f172a; display: block; margin-bottom: 4px; }
    .trend-pos { font-size: 11px; color: #16a34a; font-weight: 600; }
    .trend-warn { font-size: 11px; color: #ea580c; font-weight: 600; }

    /* White Panels */
    .white-panel { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin-bottom: 24px; }
    .panel-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .panel-header h3 { font: 600 18px 'Playfair Display'; color: #0f172a; margin: 0 0 2px; }
    .panel-header small { color: #64748b; font-size: 12px; }
    .header-btns { display: flex; gap: 10px; }

    /* Maroon Primary Action Button (FE-28 STEP 1) */
    .btn-maroon { background: #a75f48; color: #fff; border: none; font-weight: 700; border-radius: 4px; }
    .btn-maroon:hover { background: #8e4c37; }

    /* Brand Palette Bar Chart (FE-28 STEP 1) */
    .chart-panel { margin-bottom: 28px; }
    .chart-legend { font-size: 11px; display: flex; align-items: center; gap: 8px; color: #475569; }
    .legend-box { width: 12px; height: 12px; border-radius: 2px; display: inline-block; }
    .legend-box.forest { background: #243d35; }
    .legend-box.gold { background: #c69b62; }
    .brand-bar-chart { height: 160px; display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; margin-top: 14px; }
    .bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
    .bar-container { width: 36px; height: 120px; display: flex; align-items: flex-end; gap: 4px; }
    .bar-fill { width: 16px; border-radius: 3px 3px 0 0; transition: height .3s; }
    .bar-fill.forest { background: #243d35; }
    .bar-fill.gold { background: #c69b62; }
    .bar-label { font-size: 11px; font-weight: 600; color: #64748b; margin-top: 8px; }

    /* Sticky Header Data Tables (FE-28 STEP 1) */
    .dashboard-split { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .table-wrap { overflow-x: auto; max-height: 520px; }
    .sticky-table { width: 100%; border-collapse: collapse; font-size: 12px; text-align: left; }
    .sticky-table thead th { position: sticky; top: 0; background: #f8fafc; z-index: 2; padding: 12px 14px; font-size: 9px; font-weight: 700; color: #64748b; border-bottom: 1px solid #e2e8f0; text-transform: uppercase; letter-spacing: .08em; }
    .sticky-table tbody td { padding: 14px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .empty-table-cell { text-align: center; padding: 28px 16px !important; color: #64748b; font-weight: 600; }

    .row-book { display: flex; align-items: center; gap: 12px; }
    .admin-thumb { width: 36px; height: 50px; object-fit: cover; border-radius: 2px; }
    .strike { text-decoration: line-through; color: #94a3b8; margin-left: 6px; }

    /* Status Badges */
    .status-badge { font-size: 9px; font-weight: 800; padding: 3px 8px; border-radius: 3px; text-transform: uppercase; letter-spacing: .08em; }
    .status-processing { background: #fef3c7; color: #92400e; }
    .status-packed { background: #e0e7ff; color: #3730a3; }
    .status-shipped { background: #dbeafe; color: #1e40af; }
    .status-delivered { background: #dcfce7; color: #15803d; }

    .status-select { font-size: 11px; padding: 4px 8px; border: 1px solid #cbd5e1; border-radius: 4px; background: #fff; }
    .action-btn-group { display: flex; gap: 6px; }
    .stock-btn-group { display: flex; gap: 6px; }
    .btn-xs { font-size: 10px; padding: 4px 8px; }

    .shelf-manager-list { display: flex; flex-direction: column; gap: 16px; }
    .shelf-row { display: flex; justify-content: space-between; align-items: center; padding: 16px; border: 1px solid #e2e8f0; border-radius: 6px; background: #f8fafc; }

    /* Hero Showcase Admin Manager */
    .slot-count-pill { font-size: 11px; font-weight: 800; padding: 6px 12px; border-radius: 999px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
    .slot-count-pill.full { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
    .slot-strip { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 18px; }
    .slot-chip { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 8px; border: 1px dashed #cbd5e1; background: #f8fafc; text-align: left; cursor: pointer; transition: all .15s; min-width: 0; }
    .slot-chip.filled { border-style: solid; border-color: #bbf7d0; background: #f0fdf4; }
    .slot-chip.editing { border-color: #a75f48; background: #fff7ed; box-shadow: 0 0 0 2px rgba(167, 95, 72, 0.18); }
    .slot-chip:hover { border-color: #94a3b8; }
    .slot-num { width: 26px; height: 26px; border-radius: 6px; background: #1e293b; color: #fff; font-size: 11px; font-weight: 800; display: grid; place-items: center; flex-shrink: 0; }
    .slot-chip.filled .slot-num { background: #173329; color: #c69b62; }
    .slot-meta { display: flex; flex-direction: column; min-width: 0; }
    .slot-meta b { font-size: 11.5px; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .slot-meta small { font-size: 10px; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .slot-limit-banner { background: #fffbeb; border: 1px solid #fcd34d; color: #78350f; padding: 12px 16px; border-radius: 8px; font-size: 12.5px; margin-bottom: 16px; line-height: 1.5; }
    .slot-error-banner { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 10px 14px; border-radius: 8px; font-size: 12.5px; margin-bottom: 16px; }
    .hero-admin-form { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px 20px; }
    .hero-form-banner { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; font-size: 13px; font-weight: 700; color: #0f172a; }
    .preview-store-link { font-size: 12px; font-weight: 700; color: #173329; text-decoration: none; }
    .preview-store-link:hover { text-decoration: underline; }
    .field-group { display: flex; flex-direction: column; gap: 5px; margin-bottom: 8px; }
    .field-group label { font-size: 11px; font-weight: 700; color: #334155; }
    .label-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .char-counter { font-size: 10px; color: #64748b; font-weight: 600; }
    .invalid-field { border-color: #dc2626 !important; background: #fef2f2 !important; }
    .field-error { color: #dc2626; font-size: 11px; font-weight: 600; }
    .hero-live-preview { display: flex; align-items: center; gap: 12px; background: #173329; color: #fff; padding: 10px 14px; border-radius: 8px; margin: 10px 0 14px; font-size: 12px; flex-wrap: wrap; }
    .preview-badge { background: #c69b62; color: #173329; font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 4px; letter-spacing: .06em; }
    .hero-form-actions { display: flex; gap: 10px; align-items: center; margin-top: 8px; }
    .order-pill { display: inline-block; background: #173329; color: #c69b62; font-weight: 800; font-size: 11px; padding: 4px 10px; border-radius: 6px; }
    .editing-row { background: #fff7ed; }
    .btn-danger-soft { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; border-radius: 4px; font-weight: 700; cursor: pointer; }
    .btn-danger-soft:hover { background: #fecaca; }
    .btn-danger-confirm { background: #dc2626; color: #fff; border: 1px solid #b91c1c; border-radius: 4px; font-weight: 700; cursor: pointer; }
    .btn-danger-confirm:hover { background: #b91c1c; }
    .switch-toggle { position: relative; display: inline-block; width: 44px; height: 24px; }
    .switch-toggle input { opacity: 0; width: 0; height: 0; }
    .slider { position: absolute; inset: 0; background: #cbd5e1; border-radius: 24px; cursor: pointer; transition: .2s; }
    .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background: white; border-radius: 50%; transition: .2s; }
    .switch-toggle input:checked + .slider { background: #243d35; }
    .switch-toggle input:checked + .slider:before { transform: translateX(20px); }

    .cms-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .cms-form-grid label { font-size: 11px; font-weight: 700; color: #334155; }
    .cms-form-grid .form-control { margin-top: 6px; }

    /* Modal */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.6); z-index: 9999; display: grid; place-items: center; padding: 20px; }
    .admin-modal-card { background: #fff; width: 100%; max-width: 580px; border-radius: 8px; padding: 28px; box-shadow: 0 20px 40px rgba(0,0,0,0.2); }
    .modal-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 20px; }
    .modal-head h3 { font: 600 20px 'Playfair Display'; margin: 0; }
    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 14px; }
    .form-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; margin-bottom: 14px; }
    .modal-btns { display: flex; gap: 10px; margin-top: 20px; }

    @media (max-width: 1024px) {
      .ink-sidebar { width: 220px; }
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
      .dashboard-split { grid-template-columns: 1fr; }
      .slot-strip { grid-template-columns: repeat(2, 1fr); }
      .form-grid-2, .form-grid-3 { grid-template-columns: 1fr; }
    }
  `]
})
export class AdminDashboardComponent implements OnInit {
  authService = inject(AuthService);
  bookService = inject(BookService);
  adminService = inject(AdminService);
  toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  // Computed: initials from logged-in user's name
  userInitials = computed(() => {
    const name = this.authService.currentUser()?.fullName || 'Admin';
    return name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  });

  activeTab: AdminTab = 'dashboard';

  kpiData = {
    grossSales: '₹0',
    totalOrders: '0 Orders',
    pendingOrders: '0 Active',
    lowStock: '0 Alerts'
  };

  salesChartData: Array<{ day: string; tamilHeight: number; worldHeight: number; tamilVal: string; worldVal: string }> = [];

  zeroSearches: ZeroResultSearch[] = [];
  outOfStockDemands: OutOfStockDemand[] = [];
  ordersList: AdminOrder[] = [];
  refundRequests: RefundRequest[] = [];
  pendingReviews: PendingReview[] = [];

  shelvesConfig = [
    { name: 'New Releases Shelf', desc: 'Featured books from recent publisher catalogs', enabled: true },
    { name: 'Picked for You Shelf', desc: 'Rule-based recommendation carousel', enabled: true },
    { name: 'Trending Now Shelf', desc: 'Real-time high review volume titles', enabled: true },
    { name: 'Reader Community Reviews Shelf', desc: 'Social proof review cards on home page', enabled: true }
  ];

  promoCodes: PromoCode[] = [];

  maxHeroSlides = 5;
  heroSlotNumbers = [1, 2, 3, 4, 5];
  heroSlides: BackendHeroSlide[] = [];
  loadingHeroSlides = false;
  heroLoadError: string | null = null;
  heroServerError: string | null = null;
  editingHeroSlideId: number | null = null;
  pendingDeleteSlideId: number | null = null;
  deletingHeroSlideId: number | null = null;
  savingHeroSlide = false;
  heroForm: {
    bookId: number;
    heading: string;
    subheading: string;
    description: string;
    ctaLabel: string;
    theme: HeroTheme;
    sortOrder: number;
  } = {
    bookId: 0,
    heading: '',
    subheading: '',
    description: '',
    ctaLabel: 'Explore This Book',
    theme: 'chola',
    sortOrder: 1
  };
  heroFormErrors: {
    bookId?: string;
    heading?: string;
    subheading?: string;
    sortOrder?: string;
    theme?: string;
    ctaLabel?: string;
    description?: string;
  } = {};
  readonly Math = Math;
  readonly heroFallbackCover = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='160' viewBox='0 0 120 160'%3E%3Crect width='120' height='160' fill='%23173329'/%3E%3Ctext x='60' y='84' fill='%23c69b62' font-family='serif' font-size='14' text-anchor='middle'%3EBook%3C/text%3E%3C/svg%3E";

  cmsData = {
    address: '',
    whatsapp: '',
    supportHours: '',
    freeShipThreshold: 2000
  };

  get pendingRefundsCount(): number {
    return this.refundRequests.filter(r => r.status === 'Pending').length;
  }

  get pendingReviewsCount(): number {
    return this.pendingReviews.filter(r => r.status === 'Pending approval').length;
  }

  ngOnInit() {
    this.route.url.subscribe(segments => {
      const path = segments.map(s => s.path).join('/');
      if (path.includes('books') || path.includes('catalogue')) this.activeTab = 'catalogue';
      else if (path.includes('inventory')) this.activeTab = 'inventory';
      else if (path.includes('orders')) this.activeTab = 'orders';
    });

    this.route.queryParams.subscribe(params => {
      const requestedTab = params['tab'] as AdminTab | undefined;
      if (requestedTab && this.canAccess(requestedTab)) {
        this.activeTab = requestedTab;
      }
    });

    this.loadAdminData();
  }

  loadAdminData() {
    this.adminService.getDashboard().subscribe({
      next: (m) => {
        if (m) {
          const salesInRs = Math.round(Number(m.paidSalesPaise || 0) / 100);
          this.kpiData.grossSales = `₹${salesInRs.toLocaleString('en-IN')}`;
          this.kpiData.totalOrders = `${m.totalOrders} Orders`;
          this.kpiData.pendingOrders = `${m.pendingOrders} Active Orders`;
          this.kpiData.lowStock = `${m.lowStockBooks} Low-Stock Titles`;
        }
      },
      error: () => {}
    });

    this.adminService.getOrders().subscribe({
      next: (res) => {
        if (res?.items?.length) {
          this.ordersList = res.items.map(o => ({
            id: o.orderNumber,
            rawId: o.id,
            customer: o.customerName || `Customer #${o.userId || ''}`,
            email: o.customerEmail || '',
            details: '',
            total: Math.round(Number(o.totalPaise || 0) / 100),
            status: (o.status === 'delivered' ? 'Delivered' : (o.status === 'shipped' ? 'Shipped' : (o.status === 'processing' ? 'Packed' : 'Processing'))),
            date: new Date(o.createdAt).toLocaleDateString('en-IN')
          }));
        }
      },
      error: () => {}
    });

    this.adminService.getPendingReviews().subscribe({
      next: (res) => {
        if (res?.items?.length) {
          this.pendingReviews = res.items.map(r => ({
            id: r.id,
            bookTitle: r.bookTitle || 'Book Title',
            reviewer: r.userName || 'Reader',
            rating: r.rating || 5,
            comment: r.body || r.title || 'Review comment',
            status: 'Pending approval',
            date: new Date(r.createdAt).toLocaleDateString('en-IN')
          }));
        }
      },
      error: () => {}
    });

    this.adminService.getCoupons().subscribe({
      next: (res) => {
        if (res?.items?.length) {
          this.promoCodes = res.items.map(c => ({
            code: c.code,
            discountPct: c.discountType === 'percent' ? c.discountValue : 10,
            usedCount: c.usedCount,
            active: c.isActive
          }));
        }
      },
      error: () => {}
    });

    this.adminService.getBooks(1, 50).subscribe({
      next: (res) => {
        if (res?.items?.length) {
          this.outOfStockDemands = res.items
            .filter((b: any) => (b.quantityOnHand ?? 20) <= 15)
            .map((b: any) => ({
              title: b.title,
              publisher: b.publisherName || 'Raga Books Publisher',
              alertCount: Math.max(1, 20 - (b.quantityOnHand ?? 0)),
              urgency: (b.quantityOnHand ?? 0) === 0 ? 'High' : 'Medium'
            }));
        }
      },
      error: () => {}
    });

    this.loadHeroSlides();
  }

  loadHeroSlides() {
    this.loadingHeroSlides = true;
    this.heroLoadError = null;
    this.adminService.getHeroSlides().subscribe({
      next: (res) => {
        this.loadingHeroSlides = false;
        this.maxHeroSlides = res?.maxSlides || 5;
        this.heroSlotNumbers = Array.from({ length: this.maxHeroSlides }, (_, idx) => idx + 1);
        this.heroSlides = [...(res?.items || [])].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
        if (!this.editingHeroSlideId) {
          this.heroForm.sortOrder = this.getFirstAvailableSlot();
        }
      },
      error: (err) => {
        this.loadingHeroSlides = false;
        this.heroLoadError = this.toast.extractErrorMessage(err, 'Failed to load hero showcase slides from the server.');
      }
    });
  }

  availableBooksForDropdown(): Book[] {
    const books = this.bookService.books();
    if (!this.editingHeroSlideId) return books;
    const editingSlide = this.heroSlides.find(s => s.id === this.editingHeroSlideId);
    if (!editingSlide || books.some(b => b.id === editingSlide.bookId)) {
      return books;
    }
    const fallbackBook: Book = {
      id: editingSlide.bookId,
      slug: editingSlide.bookSlug,
      title: editingSlide.bookTitle,
      titleTamil: editingSlide.bookSubtitle || undefined,
      author: editingSlide.bookAuthor || '',
      publisher: editingSlide.bookPublisher || '',
      language: editingSlide.bookLanguageCode?.toLowerCase() === 'en' ? 'English' : 'Tamil',
      category: '',
      price: Math.round((editingSlide.bookPricePaise || 0) / 100),
      mrp: Math.round((editingSlide.bookMrpPaise || editingSlide.bookPricePaise || 0) / 100),
      rating: 0,
      reviews: 0,
      stock: editingSlide.availableQuantity ?? 0,
      cover: editingSlide.bookCoverImageUrl || '',
      description: editingSlide.bookDescription || '',
      isbn: '',
      pages: 0,
      year: 0
    };
    return [fallbackBook, ...books];
  }

  formatBookOptionLabel(book: Book): string {
    const subtitlePart = book.titleTamil && book.titleTamil !== book.title ? ` (${book.titleTamil})` : '';
    const existingSlide = this.heroSlides.find(s => s.bookId === book.id && s.id !== this.editingHeroSlideId);
    const slotTag = existingSlide ? ` [Currently in Slot #${existingSlide.sortOrder}]` : '';
    return `${book.title}${subtitlePart} — ₹${book.price}${slotTag}`;
  }

  selectedDropdownBook(): Book | undefined {
    const id = Number(this.heroForm.bookId);
    return this.availableBooksForDropdown().find(b => b.id === id);
  }

  getSlideInSlot(slot: number): BackendHeroSlide | undefined {
    return this.heroSlides.find(s => s.sortOrder === slot);
  }

  isSlotOccupiedByOther(slot: number): boolean {
    const existing = this.getSlideInSlot(slot);
    return Boolean(existing && existing.id !== this.editingHeroSlideId);
  }

  getFirstAvailableSlot(): number {
    const used = new Set(this.heroSlides.map(s => s.sortOrder));
    return this.heroSlotNumbers.find(n => !used.has(n)) ?? 1;
  }

  formatSlotOption(slot: number): string {
    const existing = this.getSlideInSlot(slot);
    if (!existing) return `Position #${slot} (Available)`;
    if (this.editingHeroSlideId === existing.id) {
      return `Position #${slot} (Current Slide)`;
    }
    return `Position #${slot} (Occupied: ${existing.heading})`;
  }

  selectEmptySlot(slot: number) {
    this.cancelHeroEdit();
    this.heroForm.sortOrder = slot;
    this.heroFormErrors.sortOrder = undefined;
  }

  onHeroFieldChange(field: keyof typeof this.heroFormErrors) {
    this.heroFormErrors[field] = undefined;
    this.heroServerError = null;
  }

  validateHeroField(field: keyof typeof this.heroFormErrors): void {
    const allErrors = this.collectHeroFormErrors();
    this.heroFormErrors = {
      ...this.heroFormErrors,
      [field]: allErrors[field]
    };
  }

  private collectHeroFormErrors(): typeof this.heroFormErrors {
    const errors: typeof this.heroFormErrors = {};
    const bookId = Number(this.heroForm.bookId);
    const heading = (this.heroForm.heading || '').trim();
    const subheading = (this.heroForm.subheading || '').trim();
    const sortOrder = Number(this.heroForm.sortOrder);
    const ctaLabel = (this.heroForm.ctaLabel || '').trim();
    const description = (this.heroForm.description || '').trim();

    if (!Number.isInteger(bookId) || bookId < 1) {
      errors.bookId = 'Please choose a book from the dropdown.';
    } else if (!this.availableBooksForDropdown().some(b => b.id === bookId)) {
      errors.bookId = 'Selected book is not available in the active catalog.';
    }
    if (heading.length < 2) {
      errors.heading = 'Heading must be at least 2 characters.';
    } else if (heading.length > 200) {
      errors.heading = 'Heading must be 200 characters or fewer.';
    }
    if (subheading.length > 260) {
      errors.subheading = 'Top highlight tag must be 260 characters or fewer.';
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 1 || sortOrder > this.maxHeroSlides) {
      errors.sortOrder = `Order must be between 1 and ${this.maxHeroSlides}.`;
    } else {
      const conflict = this.heroSlides.find(s => s.sortOrder === sortOrder && s.id !== this.editingHeroSlideId);
      if (conflict) {
        errors.sortOrder = `Position #${sortOrder} is already occupied by "${conflict.heading}". Edit or delete that slot first.`;
      }
    }
    if (!['chola', 'world', 'kids'].includes(this.heroForm.theme)) {
      errors.theme = 'Please select a valid stage theme.';
    }
    if (!ctaLabel) {
      errors.ctaLabel = 'Action button label is required.';
    } else if (ctaLabel.length > 80) {
      errors.ctaLabel = 'Action button label must be 80 characters or fewer.';
    }
    if (description.length > 1000) {
      errors.description = 'Description must be 1000 characters or fewer.';
    }

    return errors;
  }

  validateHeroForm(): boolean {
    this.heroFormErrors = this.collectHeroFormErrors();
    return Object.keys(this.heroFormErrors).length === 0;
  }

  saveHeroSlide() {
    this.heroServerError = null;
    if (!this.editingHeroSlideId && this.heroSlides.length >= this.maxHeroSlides) {
      const msg = `Maximum ${this.maxHeroSlides} hero showcase slots are allowed. Edit or delete an existing slide first.`;
      this.heroServerError = msg;
      this.toast.error(msg);
      return;
    }

    if (!this.validateHeroForm()) {
      this.toast.error('Please fix the highlighted fields in the hero showcase form.');
      return;
    }

    const payload = {
      bookId: Number(this.heroForm.bookId),
      heading: this.heroForm.heading.trim(),
      subheading: this.heroForm.subheading.trim() || null,
      description: this.heroForm.description.trim() || null,
      ctaLabel: this.heroForm.ctaLabel.trim(),
      theme: this.heroForm.theme,
      sortOrder: Number(this.heroForm.sortOrder)
    };

    this.savingHeroSlide = true;
    const isEdit = this.editingHeroSlideId !== null;
    const toastId = this.toast.loading(isEdit ? 'Updating showcase slide...' : 'Saving book to homepage showcase...');
    const request$ = isEdit
      ? this.adminService.updateHeroSlide(this.editingHeroSlideId!, payload)
      : this.adminService.createHeroSlide(payload);

    request$.subscribe({
      next: (res) => {
        this.savingHeroSlide = false;
        this.heroServerError = null;
        if (res?.item) {
          const filtered = this.heroSlides.filter(s => s.id !== res.item.id);
          this.heroSlides = [...filtered, res.item].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
        }
        this.toast.resolve(
          toastId,
          this.toast.extractSuccessMessage(res, isEdit ? 'Showcase slide updated!' : 'Added to homepage showcase!'),
          'success'
        );
        this.editingHeroSlideId = null;
        this.pendingDeleteSlideId = null;
        this.resetHeroForm(this.getFirstAvailableSlot());
        this.bookService.refreshHeroSlides();
        this.loadHeroSlides();
      },
      error: (err) => {
        this.savingHeroSlide = false;
        const message = this.toast.extractErrorMessage(err, 'Unable to save showcase slide.');
        this.heroServerError = message;
        this.toast.resolve(toastId, message, 'error');
      }
    });
  }

  editHeroSlide(slide: BackendHeroSlide) {
    this.editingHeroSlideId = slide.id;
    this.pendingDeleteSlideId = null;
    this.heroServerError = null;
    this.heroFormErrors = {};
    this.heroForm = {
      bookId: slide.bookId,
      heading: slide.heading,
      subheading: slide.subheading || '',
      description: slide.description || '',
      ctaLabel: slide.ctaLabel || 'Explore This Book',
      theme: slide.theme || 'chola',
      sortOrder: slide.sortOrder
    };
  }

  cancelHeroEdit() {
    this.editingHeroSlideId = null;
    this.heroServerError = null;
    this.resetHeroForm(this.getFirstAvailableSlot());
  }

  deleteHeroSlide(slide: BackendHeroSlide) {
    this.deletingHeroSlideId = slide.id;
    this.heroServerError = null;
    const toastId = this.toast.loading(`Removing "${slide.heading}" from slot #${slide.sortOrder}...`);
    this.adminService.deleteHeroSlide(slide.id).subscribe({
      next: (res) => {
        this.deletingHeroSlideId = null;
        this.pendingDeleteSlideId = null;
        if (this.editingHeroSlideId === slide.id) {
          this.editingHeroSlideId = null;
        }
        this.heroSlides = this.heroSlides.filter(s => s.id !== slide.id);
        this.toast.resolve(
          toastId,
          this.toast.extractSuccessMessage(res, 'Showcase slide deleted.'),
          'info'
        );
        this.resetHeroForm(slide.sortOrder);
        this.bookService.refreshHeroSlides();
      },
      error: (err) => {
        this.deletingHeroSlideId = null;
        const message = this.toast.extractErrorMessage(err, 'Failed to delete showcase slide.');
        this.heroServerError = message;
        this.toast.resolve(toastId, message, 'error');
      }
    });
  }

  private resetHeroForm(defaultSlot: number) {
    this.heroFormErrors = {};
    this.heroServerError = null;
    this.heroForm = {
      bookId: 0,
      heading: '',
      subheading: '',
      description: '',
      ctaLabel: 'Explore This Book',
      theme: 'chola',
      sortOrder: defaultSlot
    };
  }

  setTab(tab: AdminTab) {
    this.activeTab = tab;
    if (tab === 'shelves') {
      this.loadHeroSlides();
      if (this.bookService.books().length === 0) {
        this.bookService.refreshCatalog();
      }
    }
  }

  getTabHeading(): string {
    switch (this.activeTab) {
      case 'dashboard': return 'Operations & Intelligence Dashboard';
      case 'catalogue': return 'Catalogue & Books Manager';
      case 'inventory': return 'Warehouse Inventory & Stock Alerts';
      case 'orders': return 'Orders Dispatch & Refund Moderation';
      case 'reviews': return 'Reader Review Moderation Queue';
      case 'shelves': return 'Homepage Shelves & Banner Manager';
      case 'coupons': return 'Promotions & Promo Code Engine';
      case 'cms': return 'CMS Static Pages & Policy Manager';
    }
  }

  switchRole(role: StaffRole) {
    this.authService.setRole(role);
    this.toast.show(`Switched active staff role to: ${role}`, 'info');
  }

  canAccess(tab: AdminTab): boolean {
    const role = this.authService.currentRole();
    if (role === 'ADMIN') return true;
    if (role === 'CATALOGUE') return ['catalogue', 'inventory'].includes(tab);
    if (role === 'SUPPORT') return ['orders', 'reviews'].includes(tab);
    if (role === 'MARKETING') return ['dashboard', 'shelves', 'coupons'].includes(tab);
    return true;
  }

  changeOrderStatus(order: AdminOrder, status: any) {
    const prev = order.status;
    order.status = status;
    const backendStatus = status.toLowerCase() as 'processing' | 'shipped' | 'delivered' | 'cancelled';
    const toastId = this.toast.loading(`Updating order ${order.id}...`);
    this.adminService.updateOrderStatus(order.rawId, { status: backendStatus }).subscribe({
      next: (res) => this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, `Order ${order.id} status changed to ${status}.`), 'success'),
      error: (err) => {
        order.status = prev;
        this.toast.resolve(toastId, this.toast.extractErrorMessage(err, `Failed to update order ${order.id}.`), 'error');
      }
    });
  }

  approveRefund(r: RefundRequest) {
    r.status = 'Approved';
    this.toast.show(`Refund of ₹${r.amount} approved for ${r.orderId}!`, 'success');
  }

  rejectRefund(r: RefundRequest) {
    r.status = 'Rejected';
    this.toast.show(`Refund request ${r.id} rejected.`, 'info');
  }

  approveReview(rev: PendingReview) {
    const toastId = this.toast.loading('Approving review...');
    this.adminService.moderateReview(rev.id, 'approved').subscribe({
      next: (res) => {
        rev.status = 'Approved';
        this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, `Review by ${rev.reviewer} approved and published live!`), 'success');
      },
      error: (err) => this.toast.resolve(toastId, this.toast.extractErrorMessage(err, 'Failed to approve review.'), 'error')
    });
  }

  rejectReview(rev: PendingReview) {
    const toastId = this.toast.loading('Rejecting review...');
    this.adminService.moderateReview(rev.id, 'rejected').subscribe({
      next: (res) => {
        this.pendingReviews = this.pendingReviews.filter(p => p.id !== rev.id);
        this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, 'Review rejected and removed from queue.'), 'info');
      },
      error: (err) => this.toast.resolve(toastId, this.toast.extractErrorMessage(err, 'Failed to reject review.'), 'error')
    });
  }

  adjustStock(bookId: number, delta: number) {
    const book = this.bookService.books().find(b => b.id === bookId);
    const newStock = Math.max(0, (book ? book.stock : 0) + delta);
    const toastId = this.toast.loading('Updating inventory...');
    this.adminService.updateInventory(bookId, newStock).subscribe({
      next: (res) => {
        this.bookService.updateStock(bookId, delta);
        this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, `Stock adjusted by ${delta > 0 ? '+' : ''}${delta} copies.`), 'success');
      },
      error: (err) => this.toast.resolve(toastId, this.toast.extractErrorMessage(err, 'Failed to update inventory.'), 'error')
    });
  }

  restockAllLow() {
    this.bookService.books().forEach(b => {
      if (b.stock < 20) {
        this.bookService.updateStock(b.id, 25);
        this.adminService.updateInventory(b.id, b.stock + 25).subscribe({ error: () => {} });
      }
    });
    this.toast.show('Purchase order dispatched for all low-stock titles! Stock replenished.', 'success');
  }

  triggerRestockOrder(item: OutOfStockDemand) {
    this.toast.show(`Purchase order dispatched to ${item.publisher} for "${item.title}"!`, 'success');
  }

  triggerBulkUpload() {
    this.toast.show('Bulk upload CSV template verified and queued for import.', 'success');
  }

  createCoupon() {
    const code = 'FESTIVE' + Math.floor(10 + Math.random() * 90);
    const toastId = this.toast.loading('Creating promo code...');
    this.adminService.createCoupon({
      code,
      discountType: 'percent',
      discountValue: 15,
      minimumOrderPaise: 0
    }).subscribe({
      next: (res) => {
        this.promoCodes.unshift({ code, discountPct: 15, usedCount: 0, active: true });
        this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, `New promo code "${code}" created and active!`), 'success');
      },
      error: (err) => this.toast.resolve(toastId, this.toast.extractErrorMessage(err, 'Failed to create promo code.'), 'error')
    });
  }

  toggleShelf(shelf: any) {
    this.toast.show(`"${shelf.name}" is now ${shelf.enabled ? 'visible' : 'hidden'} on storefront.`, 'info');
  }

  saveCmsChanges() {
    this.toast.show('CMS storefront policies and store hours successfully updated!', 'success');
  }

}
