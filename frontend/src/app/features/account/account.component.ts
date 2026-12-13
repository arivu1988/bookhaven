import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { BookService } from '../../core/services/book.service';
import { ToastService } from '../../core/services/toast.service';
import { OrderService } from '../../core/services/order.service';
import { AccountService } from '../../core/services/account.service';
import { Book } from '../../core/models/book.model';

interface OrderItem {
  title: string;
  author: string;
  price: number;
  qty: number;
  cover: string;
}

interface Order {
  id: string;
  date: string;
  status: 'Delivered' | 'In Transit' | 'Processing';
  total: number;
  items: OrderItem[];
  tracking: {
    step: number;
    statusDate: string;
    courier: string;
    trackingNo: string;
    events: { time: string; desc: string }[];
  };
}

interface LedgerEntry {
  id: number;
  date: string;
  type: 'Credit' | 'Debit';
  amount: number;
  desc: string;
  source: string;
  expiry?: string;
}

interface ReadingList {
  id: number;
  name: string;
  isPublic: boolean;
  books: Book[];
}

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, CurrencyPipe],
  template: `
<main class="account-container">
  <!-- USER GREETING BANNER -->
  <div class="account-banner">
    <div class="container banner-inner">
      <div class="user-meta">
        <div class="user-avatar">
          <span>{{ user.name.slice(0, 1) }}</span>
        </div>
        <div>
          <div class="greeting-sub">வணக்கம் · Welcome back</div>
          <h1 class="user-name">{{ user.name }}</h1>
          <div class="user-tier">
            <span class="tier-badge">Curious Reader</span>
            <span class="pts">★ 350 Reading Points</span>
          </div>
        </div>
      </div>
      <div class="banner-stats">
        <div class="stat-box">
          <b>{{ orders.length }}</b>
          <small>Total Orders</small>
        </div>
        <div class="stat-box">
          <b>{{ activeOrdersCount }}</b>
          <small>Active Orders</small>
        </div>
        <div class="stat-box">
          <b>₹{{ cart.walletBalance() }}</b>
          <small>Wallet Credits</small>
        </div>
      </div>
    </div>
  </div>

  <div class="container account-body">
    <!-- LEFT MENU NAV (FE-17 STEP 1) -->
    <aside class="account-nav">
      <button [class.active]="activeTab === 'orders'" (click)="setTab('orders')">
        <span class="nav-icon">📦</span> Orders & Tracking
      </button>
      <button [class.active]="activeTab === 'profile'" (click)="setTab('profile')">
        <span class="nav-icon">👤</span> Profile & Security
      </button>
      <button [class.active]="activeTab === 'addresses'" (click)="setTab('addresses')">
        <span class="nav-icon">📍</span> Saved Addresses
      </button>
      <button [class.active]="activeTab === 'wallet'" (click)="setTab('wallet')">
        <span class="nav-icon">🎁</span> Wallet & Referral
      </button>
      <button [class.active]="activeTab === 'shelves'" (click)="setTab('shelves')">
        <span class="nav-icon">📚</span> Custom Reading Lists
      </button>
      <button [class.active]="activeTab === 'notifications'" (click)="setTab('notifications')">
        <span class="nav-icon">🔔</span> Communication Settings
      </button>
      <button class="logout-btn" (click)="logout()">
        <span class="nav-icon">🚪</span> Sign Out
      </button>
    </aside>

    <!-- MAIN TAB CONTENT AREA -->
    <section class="account-content">

      <!-- ═══════ TAB 1: ORDERS & TRACKING (FE-17) ═══════ -->
      @if (activeTab === 'orders') {
        <div class="tab-panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Your Orders & Deliveries</h2>
              <p class="panel-desc">Track live dispatches, download GST invoices, and request hassle-free returns.</p>
            </div>
            <a routerLink="/books" class="btn btn-outline btn-sm">BROWSE SHELVES</a>
          </div>

          <div class="orders-list">
            @for (order of orders; track order.id) {
              <div class="order-card">
                <div class="order-top">
                  <div class="order-info">
                    <span class="order-number">{{ order.id }}</span>
                    <span class="order-date">Placed on {{ order.date }}</span>
                  </div>
                  <div class="order-status-wrap">
                    <span class="status-chip" [ngClass]="'chip-' + order.status.toLowerCase().replace(' ', '-')">
                      {{ order.status }}
                    </span>
                    <strong class="order-total">{{ order.total | currency:'INR':'symbol':'1.0-0' }}</strong>
                  </div>
                </div>

                <!-- 4-STEP LIVE TRACKING TIMELINE (FE-17 STEP 3) -->
                <div class="tracking-timeline">
                  <div class="timeline-step" [class.done]="order.tracking.step >= 1">
                    <div class="timeline-dot">1</div>
                    <span>Placed</span>
                  </div>
                  <div class="timeline-bar" [class.done]="order.tracking.step >= 2"></div>
                  <div class="timeline-step" [class.done]="order.tracking.step >= 2">
                    <div class="timeline-dot">2</div>
                    <span>Packed</span>
                  </div>
                  <div class="timeline-bar" [class.done]="order.tracking.step >= 3"></div>
                  <div class="timeline-step" [class.done]="order.tracking.step >= 3">
                    <div class="timeline-dot">3</div>
                    <span>Shipped</span>
                  </div>
                  <div class="timeline-bar" [class.done]="order.tracking.step >= 4"></div>
                  <div class="timeline-step" [class.done]="order.tracking.step >= 4">
                    <div class="timeline-dot">4</div>
                    <span>Delivered</span>
                  </div>
                </div>

                <div class="courier-note">
                  Courier: <b>{{ order.tracking.courier }}</b> · AWB: <code>{{ order.tracking.trackingNo }}</code>
                  <span class="status-date">{{ order.tracking.statusDate }}</span>
                </div>

                <!-- ORDER ITEMS -->
                <div class="order-items">
                  @for (item of order.items; track item.title) {
                    <div class="order-item">
                      <img [src]="item.cover" [alt]="item.title" class="item-thumb" />
                      <div class="item-meta">
                        <b>{{ item.title }}</b>
                        <small>{{ item.author }}</small>
                        <span class="item-qty">Qty: {{ item.qty }} · {{ item.price | currency:'INR':'symbol':'1.0-0' }}</span>
                      </div>
                      <div class="item-actions">
                        <button class="text-link" (click)="reorder(item)">Buy Again</button>
                      </div>
                    </div>
                  }
                </div>

                <!-- ORDER ACTIONS: GST INVOICE & RETURN REQUEST (FE-17 STEP 2 & 4) -->
                <div class="order-foot-actions">
                  <button class="btn btn-outline btn-sm" (click)="downloadInvoice(order)">
                    📄 Download Tax Invoice (GST)
                  </button>
                  <button class="return-request-btn" (click)="openReturnModal(order)">
                    ↩️ Cancel / Return / Refund Request
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- ═══════ TAB 2: PROFILE ═══════ -->
      @if (activeTab === 'profile') {
        <div class="tab-panel">
          <div class="panel-header">
            <h2 class="panel-title">Profile & Security</h2>
          </div>

          <form class="account-form" (ngSubmit)="saveProfile()">
            <div class="form-row-2">
              <label>Full Name
                <input class="form-control" [(ngModel)]="user.name" name="name" required />
              </label>
              <label>Email Address
                <input class="form-control" type="email" [(ngModel)]="user.email" name="email" required />
              </label>
            </div>
            <div class="form-row-2">
              <label>Phone Number
                <input class="form-control" [(ngModel)]="user.phone" name="phone" />
              </label>
              <label>Preferred Language
                <select class="form-control" [(ngModel)]="user.lang" name="lang">
                  <option value="ta">தமிழ் (Tamil)</option>
                  <option value="en">English</option>
                  <option value="both">Bilingual</option>
                </select>
              </label>
            </div>
            <button type="submit" class="btn">SAVE CHANGES</button>
          </form>
        </div>
      }

      <!-- ═══════ TAB 3: ADDRESSES ═══════ -->
      @if (activeTab === 'addresses') {
        <div class="tab-panel">
          <div class="panel-header">
            <h2 class="panel-title">Saved Delivery Addresses</h2>
            <button class="btn btn-gold btn-sm" (click)="showNewAddress = !showNewAddress">+ ADD NEW ADDRESS</button>
          </div>

          @if (showNewAddress) {
            <div class="new-address-box">
              <h3>Add Delivery Address</h3>
              <div class="form-row-2">
                <input class="form-control" [(ngModel)]="newAddr.tag" placeholder="Label (Home, Office, etc.)" />
                <input class="form-control" [(ngModel)]="newAddr.recipient" placeholder="Recipient Name" />
              </div>
              <input class="form-control" [(ngModel)]="newAddr.street" placeholder="Street Address / Door No." style="margin: 8px 0;" />
              <div class="form-row-2">
                <input class="form-control" [(ngModel)]="newAddr.city" placeholder="City" />
                <input class="form-control" [(ngModel)]="newAddr.pin" placeholder="PIN Code" />
              </div>
              <div style="margin-top: 12px; display: flex; gap: 10px;">
                <button class="btn btn-sm" (click)="addAddress()">Save Address</button>
                <button class="btn btn-outline btn-sm" (click)="showNewAddress = false">Cancel</button>
              </div>
            </div>
          }

          <div class="addresses-grid">
            @for (addr of addresses; track addr.id) {
              <div class="address-card" [class.is-default]="addr.isDefault">
                <div class="addr-header">
                  <span class="addr-tag">{{ addr.tag }}</span>
                  <span class="default-badge" *ngIf="addr.isDefault">DEFAULT</span>
                </div>
                <b>{{ addr.recipient }}</b>
                <p>{{ addr.street }}</p>
                <p>{{ addr.city }} — {{ addr.pin }}</p>
                <p class="addr-phone">Phone: {{ addr.phone }}</p>
                <div class="addr-actions">
                  <button class="text-link" (click)="setDefaultAddress(addr.id)">Set Default</button>
                  <button class="text-link remove-link" (click)="removeAddress(addr.id)">Remove</button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- ═══════ TAB 4: WALLET, LEDGER & REFERRAL (FE-20) ═══════ -->
      @if (activeTab === 'wallet') {
        <div class="tab-panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Raga Books Wallet & Store Credits</h2>
              <p class="panel-desc">Earn rewards for referrals, verified book reviews, and book club activities.</p>
            </div>
          </div>

          <div class="wallet-overview">
            <div class="wallet-card">
              <span class="wallet-label">AVAILABLE STORE CREDITS</span>
              <strong class="wallet-amount">₹{{ cart.walletBalance() }}.00</strong>
              <small>Auto-applied during checkout on book orders</small>
            </div>

            <!-- REFER A FRIEND (FE-20 STEP 2) -->
            <div class="referral-box">
              <div class="ref-title">Refer a Fellow Reader 📚</div>
              <p>Give your friends <b>₹100 off</b> their first book order. You earn <b>₹100 credit</b> as soon as their parcel arrives!</p>
              <div class="code-box">
                <code>BH-READER99</code>
                <button class="btn btn-gold btn-sm" (click)="copyReferral()">COPY CODE</button>
                <a [href]="waReferUrl" target="_blank" class="wa-refer-btn">💬 Share on WhatsApp</a>
              </div>
            </div>
          </div>

          <!-- WALLET LEDGER TABLE (FE-20 STEP 1) -->
          <div class="ledger-section">
            <h3 class="sub-head">Credits & Debits Ledger</h3>
            <table class="ledger-table">
              <thead>
                <tr>
                  <th>DATE</th>
                  <th>SOURCE / DESCRIPTION</th>
                  <th>TYPE</th>
                  <th>EXPIRY</th>
                  <th>AMOUNT</th>
                </tr>
              </thead>
              <tbody>
                @for (entry of walletLedger; track entry.id) {
                  <tr>
                    <td>{{ entry.date }}</td>
                    <td><b>{{ entry.source }}</b><br><small>{{ entry.desc }}</small></td>
                    <td>
                      <span class="ledger-pill" [class.credit]="entry.type === 'Credit'" [class.debit]="entry.type === 'Debit'">
                        {{ entry.type }}
                      </span>
                    </td>
                    <td>{{ entry.expiry || 'No expiry' }}</td>
                    <td>
                      <b [style.color]="entry.type === 'Credit' ? 'var(--success)' : 'var(--terra)'">
                        {{ entry.type === 'Credit' ? '+' : '-' }}₹{{ entry.amount }}
                      </b>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ═══════ TAB 5: READING LISTS & SHELVES (FE-19) ═══════ -->
      @if (activeTab === 'shelves') {
        <div class="tab-panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Custom Reading Lists & Shareable Shelves</h2>
              <p class="panel-desc">Curate thematic reading challenges, wishlists, and share with your book club.</p>
            </div>
            <button class="btn btn-gold btn-sm" (click)="showNewList = !showNewList">+ CREATE NEW LIST</button>
          </div>

          @if (showNewList) {
            <div class="new-list-box">
              <h4>Create Named Reading List</h4>
              <div style="display: flex; gap: 10px; margin-top: 8px;">
                <input class="form-control" [(ngModel)]="newListName" placeholder="e.g. 2024 Tamil Historical Novels / Gift Ideas" />
                <button class="btn btn-sm" (click)="createList()">Create</button>
              </div>
            </div>
          }

          <div class="reading-lists-container">
            @for (rl of readingLists; track rl.id) {
              <div class="list-block">
                <div class="list-head-row">
                  <div>
                    <h3 class="list-name">{{ rl.name }}</h3>
                    <small>{{ rl.books.length }} titles</small>
                  </div>
                  <div class="list-actions">
                    <!-- BULK ADD LIST TO CART (FE-19 STEP 4) -->
                    <button class="btn btn-sm" (click)="addAllListToCart(rl)">
                      Add Entire List to Bag 🛍
                    </button>
                    <!-- PUBLIC SHARE LINK FOR WHATSAPP (FE-19 STEP 2) -->
                    <button class="btn btn-outline btn-sm" (click)="shareList(rl)">
                      🔗 Share List (WhatsApp)
                    </button>
                  </div>
                </div>

                <div class="list-items-grid">
                  @for (b of rl.books; track b.id) {
                    <div class="list-book-card">
                      <img [src]="b.cover" [alt]="b.title" />
                      <div>
                        <b>{{ b.titleTamil || b.title }}</b>
                        <small>{{ b.author }}</small>
                        <span class="l-price">₹{{ b.price }}</span>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- ═══════ TAB 6: COMMUNICATION PREFERENCES (FE-24) ═══════ -->
      @if (activeTab === 'notifications') {
        <div class="tab-panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Preference Centre & Communication Channels</h2>
              <p class="panel-desc">Control where and how you receive literary digests and order updates.</p>
            </div>
          </div>

          <div class="pref-list">
            <label class="pref-row">
              <input type="checkbox" checked />
              <div>
                <b>WhatsApp Live Order Tracking & Dispatch Alerts</b>
                <small>Get courier AWB events and delivery day reminders directly on WhatsApp.</small>
              </div>
            </label>

            <label class="pref-row">
              <input type="checkbox" checked />
              <div>
                <b>Email Literary Monthly Newsletter</b>
                <small>New translations, editorial essays, author spotlight features, and book club picks.</small>
              </div>
            </label>

            <label class="pref-row">
              <input type="checkbox" checked />
              <div>
                <b>Web Push Notifications (Opt-in)</b>
                <small>Instant alerts when out-of-stock titles are restocked.</small>
              </div>
            </label>

            <div class="wa-channel-box">
              <div class="wa-box-icon">💬</div>
              <div>
                <h4>Join the Raga Books Official WhatsApp Channel</h4>
                <p>Over 12,000 Tamil readers get daily quotes, author news, and flash discount alerts.</p>
                <a href="https://whatsapp.com" target="_blank" class="btn btn-sm btn-gold">Join WhatsApp Channel ↗</a>
              </div>
            </div>
          </div>
        </div>
      }

    </section>
  </div>

  <!-- CANCEL / RETURN / REFUND MODAL (FE-17 STEP 4) -->
  <div class="modal-backdrop" *ngIf="activeReturnOrder" (click)="activeReturnOrder = null">
    <div class="return-modal" (click)="$event.stopPropagation()">
      <div class="modal-head">
        <div>
          <h3>Return / Refund Request</h3>
          <small>Order {{ activeReturnOrder.id }}</small>
        </div>
        <button class="close-btn" (click)="activeReturnOrder = null">✕</button>
      </div>

      <form (ngSubmit)="submitReturnRequest()" class="return-form">
        <label>Reason for Request *
          <select class="form-control" [(ngModel)]="returnForm.reason" name="reason">
            <option>Damaged or bent book cover in transit</option>
            <option>Missing pages or misprinted text</option>
            <option>Received wrong title or language edition</option>
            <option>Parcel delayed / no longer needed</option>
          </select>
        </label>

        <label>Detailed Comments *
          <textarea class="form-control" [(ngModel)]="returnForm.notes" name="notes" rows="3" required placeholder="Describe the issue with the book..."></textarea>
        </label>

        <!-- PHOTO UPLOAD SIMULATION (FE-17 STEP 4) -->
        <label>Attach Photos of Issue (optional)
          <div class="photo-upload-zone">
            <span>📷 Click or Drag Photos of the Damaged Book</span>
          </div>
        </label>

        <button type="submit" class="btn" style="width: 100%;">SUBMIT RETURN & REFUND REQUEST ↗</button>
      </form>
    </div>
  </div>

</main>
`,
  styles: [`
    .account-container { min-height: 80vh; background: var(--ivory); padding-bottom: 60px; }
    .account-banner { background: var(--forest); color: #fff; padding: 40px 0; border-bottom: 1px solid rgba(255,255,255,0.1); }
    .banner-inner { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 24px; }
    .user-meta { display: flex; align-items: center; gap: 20px; }
    .user-avatar { width: 68px; height: 68px; border-radius: 50%; background: var(--gold); color: var(--forest); display: grid; place-items: center; font: 700 28px 'Playfair Display'; }
    .greeting-sub { font-size: 11px; letter-spacing: .12em; color: rgba(255,255,255,0.7); text-transform: uppercase; }
    .user-name { font: 600 28px 'Playfair Display'; margin: 4px 0; color: #fff; }
    .user-tier { display: flex; align-items: center; gap: 12px; font-size: 11px; }
    .tier-badge { background: rgba(198,155,98,0.25); color: var(--gold); border: 1px solid var(--gold); padding: 2px 8px; border-radius: 2px; font-weight: 700; text-transform: uppercase; }
    .pts { color: rgba(255,255,255,0.8); }
    .banner-stats { display: flex; gap: 20px; }
    .stat-box { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); padding: 12px 20px; border-radius: 4px; text-align: center; }
    .stat-box b { display: block; font: 600 20px 'Playfair Display'; color: var(--gold); }
    .stat-box small { font-size: 10px; color: rgba(255,255,255,0.7); text-transform: uppercase; letter-spacing: .08em; }

    .account-body { display: grid; grid-template-columns: 250px 1fr; gap: 36px; padding-top: 36px; }
    .account-nav { display: flex; flex-direction: column; gap: 4px; }
    .account-nav button { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border: none; background: transparent; color: var(--ink); font-size: 12px; font-weight: 600; text-align: left; cursor: pointer; border-radius: 4px; transition: background .15s; }
    .account-nav button:hover { background: rgba(36,61,53,0.06); }
    .account-nav button.active { background: var(--forest); color: #fff; }
    .account-nav button.logout-btn { margin-top: 24px; color: var(--terra); border-top: 1px solid var(--line); border-radius: 0; padding-top: 16px; }
    .nav-icon { font-size: 16px; }

    .tab-panel { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 28px; box-shadow: var(--shadow-sm); }
    .panel-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; border-bottom: 1px solid var(--line); padding-bottom: 16px; }
    .panel-title { font: 600 24px 'Playfair Display'; color: var(--forest); margin: 0 0 4px; }
    .panel-desc { font-size: 12px; color: var(--muted); margin: 0; }

    .orders-list { display: flex; flex-direction: column; gap: 20px; }
    .order-card { border: 1px solid var(--line); border-radius: 6px; padding: 20px; background: #faf8f5; }
    .order-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .order-number { font-weight: 700; color: var(--forest); font-size: 14px; }
    .order-date { display: block; font-size: 11px; color: var(--muted); margin-top: 2px; }
    .order-status-wrap { display: flex; align-items: center; gap: 16px; }
    .order-total { font-size: 16px; color: var(--forest); }

    .tracking-timeline { display: flex; align-items: center; justify-content: space-between; margin: 20px 0 12px; padding: 0 10px; }
    .timeline-step { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 10px; color: var(--muted); font-weight: 600; text-transform: uppercase; }
    .timeline-step.done { color: var(--forest); }
    .timeline-dot { width: 26px; height: 26px; border-radius: 50%; background: #e5e0d8; color: #777; display: grid; place-items: center; font-weight: 700; font-size: 11px; }
    .timeline-step.done .timeline-dot { background: var(--forest); color: #fff; }
    .timeline-bar { flex: 1; height: 3px; background: #e5e0d8; margin: -14px 8px 0; }
    .timeline-bar.done { background: var(--forest); }
    .courier-note { font-size: 11px; color: var(--muted); background: #f0eae1; padding: 8px 12px; border-radius: 3px; margin-bottom: 16px; }
    .courier-note code { font-weight: 700; color: var(--forest); }
    .status-date { float: right; color: var(--forest); font-weight: 600; }

    .order-items { display: flex; flex-direction: column; gap: 12px; border-top: 1px solid var(--line); padding-top: 14px; }
    .order-item { display: flex; align-items: center; gap: 14px; }
    .item-thumb { width: 50px; height: 68px; object-fit: cover; border-radius: 3px; }
    .item-meta { flex: 1; }
    .item-meta b { font: 600 13px 'Playfair Display'; color: var(--forest); display: block; }
    .item-meta small { color: var(--muted); display: block; font-size: 11px; }
    .item-qty { font-size: 11px; color: var(--forest); }

    .order-foot-actions { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--line); margin-top: 16px; padding-top: 14px; }
    .return-request-btn { border: none; background: transparent; color: var(--terra); font-size: 11px; font-weight: 700; cursor: pointer; }

    .chip-delivered { background: #dcfce7; color: #166534; padding: 4px 10px; border-radius: 2px; font-weight: 700; font-size: 10px; }
    .chip-in-transit { background: #fef3c7; color: #92400e; padding: 4px 10px; border-radius: 2px; font-weight: 700; font-size: 10px; }
    .chip-processing { background: #e0f2fe; color: #0369a1; padding: 4px 10px; border-radius: 2px; font-weight: 700; font-size: 10px; }

    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
    .account-form label { font-size: 11px; font-weight: 700; color: var(--forest); display: block; }

    .addresses-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
    .address-card { border: 1px solid var(--line); border-radius: 4px; padding: 18px; position: relative; background: #faf8f5; }
    .address-card.is-default { border-color: var(--gold); background: #fffdf9; }
    .addr-header { display: flex; justify-content: space-between; margin-bottom: 10px; }
    .addr-tag { font-size: 10px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--forest); background: #eee7dc; padding: 2px 6px; border-radius: 2px; }
    .default-badge { font-size: 9px; font-weight: 700; color: var(--gold); border: 1px solid var(--gold); padding: 1px 6px; border-radius: 2px; }
    .addr-actions { margin-top: 14px; display: flex; gap: 14px; }
    .remove-link { color: var(--terra); }

    .wallet-overview { display: grid; grid-template-columns: 1fr 1.3fr; gap: 20px; margin-bottom: 30px; }
    .wallet-card { background: var(--forest); color: #fff; padding: 24px; border-radius: 6px; }
    .wallet-label { font-size: 9px; letter-spacing: .14em; color: var(--gold); font-weight: 700; }
    .wallet-amount { display: block; font: 600 36px 'Playfair Display'; margin: 8px 0; }
    .wallet-card small { font-size: 11px; color: rgba(255,255,255,0.7); }
    .referral-box { border: 1px dashed var(--gold); padding: 22px; border-radius: 6px; background: #fffdf9; }
    .ref-title { font: 600 16px 'Playfair Display'; color: var(--forest); margin-bottom: 6px; }
    .referral-box p { font-size: 12px; color: var(--muted); margin-bottom: 14px; line-height: 1.5; }
    .code-box { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .code-box code { background: #eee7dc; padding: 8px 14px; font-size: 14px; font-weight: 700; color: var(--forest); letter-spacing: .1em; border-radius: 3px; }
    .wa-refer-btn { font-size: 11px; font-weight: 700; color: #166534; text-decoration: none; border: 1px solid #86efac; background: #f0fdf4; padding: 6px 12px; border-radius: 3px; }

    /* LEDGER TABLE (FE-20 STEP 1) */
    .ledger-section { margin-top: 30px; }
    .ledger-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .ledger-table th { text-align: left; padding: 10px; border-bottom: 2px solid var(--line); font-size: 10px; color: var(--muted); letter-spacing: .08em; }
    .ledger-table td { padding: 12px 10px; border-bottom: 1px solid var(--line); }
    .ledger-pill { font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 2px; }
    .ledger-pill.credit { background: #dcfce7; color: #166534; }
    .ledger-pill.debit { background: #fee2e2; color: #991b1b; }

    /* READING LISTS (FE-19) */
    .reading-lists-container { display: flex; flex-direction: column; gap: 24px; margin-top: 20px; }
    .list-block { border: 1px solid var(--line); border-radius: 6px; padding: 20px; background: #faf8f5; }
    .list-head-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid var(--line); padding-bottom: 12px; }
    .list-name { font: 600 18px 'Playfair Display'; color: var(--forest); margin: 0 0 2px; }
    .list-actions { display: flex; gap: 10px; }
    .list-items-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
    .list-book-card { display: flex; gap: 10px; background: #fff; border: 1px solid var(--line); border-radius: 4px; padding: 10px; }
    .list-book-card img { width: 45px; height: 60px; object-fit: cover; border-radius: 2px; }
    .list-book-card b { display: block; font: 600 12px 'Playfair Display'; color: var(--forest); }
    .list-book-card small { display: block; color: var(--muted); font-size: 10px; }
    .l-price { font-size: 11px; font-weight: 700; color: var(--forest); margin-top: 4px; display: block; }

    .pref-list { display: flex; flex-direction: column; gap: 18px; }
    .pref-row { display: flex; gap: 12px; align-items: flex-start; cursor: pointer; }
    .pref-row input { margin-top: 3px; }
    .pref-row b { display: block; font-size: 13px; color: var(--forest); }
    .pref-row small { font-size: 11px; color: var(--muted); line-height: 1.4; }

    .wa-channel-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 20px; display: flex; gap: 16px; align-items: center; margin-top: 14px; }
    .wa-box-icon { font-size: 32px; }
    .wa-channel-box h4 { font: 600 16px 'Playfair Display'; color: #166534; margin: 0 0 4px; }
    .wa-channel-box p { font-size: 12px; color: #15803d; margin: 0 0 12px; }

    /* RETURN MODAL */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 10000; display: grid; place-items: center; padding: 20px; }
    .return-modal { background: #fff; border-radius: 8px; max-width: 500px; width: 100%; box-shadow: var(--shadow-lg); overflow: hidden; }
    .modal-head { padding: 16px 20px; background: #faf8f5; border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; }
    .modal-head h3 { font: 600 18px 'Playfair Display'; color: var(--forest); margin: 0; }
    .close-btn { border: none; background: transparent; font-size: 18px; cursor: pointer; color: var(--muted); }
    .return-form { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
    .photo-upload-zone { border: 2px dashed var(--line); border-radius: 4px; padding: 20px; text-align: center; color: var(--muted); font-size: 12px; cursor: pointer; }

    @media (max-width: 860px) {
      .account-body { grid-template-columns: 1fr; }
      .wallet-overview { grid-template-columns: 1fr; }
      .list-items-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class AccountComponent implements OnInit {
  auth = inject(AuthService);
  cart = inject(CartService);
  private bookService = inject(BookService);
  private orderService = inject(OrderService);
  private accountService = inject(AccountService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  activeTab: 'orders' | 'profile' | 'addresses' | 'wallet' | 'shelves' | 'notifications' = 'orders';
  showNewAddress = false;
  showNewList = false;
  newListName = '';

  activeReturnOrder: Order | null = null;
  returnForm = {
    reason: 'Damaged or bent book cover in transit',
    notes: ''
  };

  user = {
    name: '',
    email: '',
    phone: '',
    lang: 'ta'
  };

  newAddr = { tag: 'Home', recipient: '', street: '', city: '', pin: '' };

  addresses: Array<{
    id: number;
    tag: string;
    recipient: string;
    street: string;
    city: string;
    pin: string;
    phone: string;
    isDefault: boolean;
  }> = [];

  orders: Order[] = [];

  walletLedger: LedgerEntry[] = [];

  readingLists: ReadingList[] = [];

  get activeOrdersCount(): number {
    return this.orders.filter(o => o.status !== 'Delivered').length;
  }

  ngOnInit() {
    if (this.auth.currentUser()) {
      const u = this.auth.currentUser()!;
      this.user.name = u.fullName || '';
      this.user.email = u.email || '';
      if (u.phone) this.user.phone = u.phone;
    }

    if (this.auth.token()) {
      this.loadAddresses();
      this.loadOrders();
    }

    this.route.url.subscribe(segments => {
      const path = segments.map(s => s.path).join('/');
      if (path.includes('profile')) this.activeTab = 'profile';
      else if (path.includes('orders')) this.activeTab = 'orders';
    });
  }

  loadAddresses() {
    this.accountService.getAddresses().subscribe({
      next: (res) => {
        if (res?.items?.length) {
          this.addresses = res.items.map(a => ({
            id: a.id,
            tag: a.locality || 'Address',
            recipient: a.recipientName,
            street: [a.addressLine1, a.addressLine2].filter(Boolean).join(', '),
            city: a.city,
            pin: a.postalCode,
            phone: a.phone,
            isDefault: a.isDefault
          }));
        }
      },
      error: () => {}
    });
  }

  loadOrders() {
    this.orderService.getOrders().subscribe({
      next: (res) => {
        if (res?.items?.length) {
          const apiOrders: Order[] = res.items.map(o => {
            const placed = o.placedAt || o.createdAt;
            const dateStr = new Date(placed).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
            const statusMap: Record<string, 'Delivered' | 'In Transit' | 'Processing'> = {
              'delivered': 'Delivered',
              'shipped': 'In Transit',
              'processing': 'Processing',
              'confirmed': 'Processing',
              'pending_payment': 'Processing'
            };
            const mappedStatus = statusMap[o.status] || 'Processing';
            const step = mappedStatus === 'Delivered' ? 4 : (mappedStatus === 'In Transit' ? 3 : 2);
            const orderObj: Order = {
              id: o.orderNumber,
              date: dateStr,
              status: mappedStatus,
              total: Math.round(Number(o.totalPaise || 0) / 100),
              tracking: {
                step,
                statusDate: mappedStatus === 'Delivered' ? 'Delivered' : `Status: ${o.status}`,
                courier: 'Pending assignment',
                trackingNo: o.orderNumber,
                events: [
                  { time: dateStr, desc: `Order ${o.status.toUpperCase()}` }
                ]
              },
              items: (o.items || []).map(i => ({
                title: i.title,
                author: '',
                price: Math.round(Number(i.unitPricePaise || 0) / 100),
                qty: i.quantity,
                cover: ''
              }))
            };
            this.orderService.getOrder(o.id).subscribe({
              next: (detail) => {
                if (detail.items?.length) {
                  orderObj.items = detail.items.map(i => ({
                    title: i.title,
                    author: '',
                    price: Math.round(Number(i.unitPricePaise || 0) / 100),
                    qty: i.quantity,
                    cover: ''
                  }));
                }
                const ship = detail.shipments?.[0];
                if (ship) {
                  orderObj.tracking.courier = ship.carrier || orderObj.tracking.courier;
                  orderObj.tracking.trackingNo = ship.trackingNumber || orderObj.tracking.trackingNo;
                }
              },
              error: () => {}
            });
            return orderObj;
          });
          this.orders = apiOrders;
        }
      },
      error: () => {}
    });
  }

  get waReferUrl(): string {
    const text = encodeURIComponent(`Join Raga Books with my referral code RB-READER99 and get ₹100 off your first book delivery! ${window.location.origin}`);
    return `https://api.whatsapp.com/send?text=${text}`;
  }

  setTab(tab: any) {
    this.activeTab = tab;
  }

  reorder(item: OrderItem) {
    const book = this.bookService.books().find(b => b.title === item.title || b.titleTamil === item.title);
    if (book) {
      this.cart.add(book);
      this.toast.show(`Added "${item.title}" to bag!`, 'success');
    }
  }

  saveProfile() {
    this.toast.show('Your profile details have been updated.', 'success');
  }

  setDefaultAddress(id: number) {
    const prevStates = this.addresses.map(a => ({ id: a.id, isDefault: a.isDefault }));
    this.addresses.forEach(a => a.isDefault = (a.id === id));
    if (this.auth.token()) {
      const toastId = this.toast.loading('Updating default delivery address...');
      this.accountService.setDefaultAddress(id).subscribe({
        next: (res) => this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, 'Default delivery address updated.'), 'success'),
        error: (err) => {
          this.addresses.forEach(a => {
            const match = prevStates.find(p => p.id === a.id);
            if (match) a.isDefault = match.isDefault;
          });
          this.toast.resolve(toastId, this.toast.extractErrorMessage(err, 'Unable to update default address.'), 'error');
        }
      });
    } else {
      this.toast.show('Default delivery address updated.', 'success');
    }
  }

  removeAddress(id: number) {
    const backup = [...this.addresses];
    this.addresses = this.addresses.filter(a => a.id !== id);
    if (this.auth.token()) {
      const toastId = this.toast.loading('Removing delivery address...');
      this.accountService.deleteAddress(id).subscribe({
        next: (res) => this.toast.resolve(toastId, this.toast.extractSuccessMessage(res, 'Address removed.'), 'info'),
        error: (err) => {
          this.addresses = backup;
          this.toast.resolve(toastId, this.toast.extractErrorMessage(err, 'Unable to remove address.'), 'error');
        }
      });
    } else {
      this.toast.show('Address removed.', 'info');
    }
  }

  addAddress() {
    if (!this.newAddr.recipient || !this.newAddr.street) {
      this.toast.show('Please fill in all address fields.', 'error');
      return;
    }

    if (this.auth.token()) {
      const toastId = this.toast.loading('Saving delivery address...');
      this.accountService.createAddress({
        recipientName: this.newAddr.recipient,
        phone: this.user.phone || '',
        addressLine1: this.newAddr.street,
        city: this.newAddr.city || 'Chennai',
        state: 'Tamil Nadu',
        postalCode: this.newAddr.pin || '',
        countryCode: 'IN',
        isDefault: false
      }).subscribe({
        next: (created) => {
          this.addresses.push({
            id: created.id,
            tag: this.newAddr.tag || 'Other',
            recipient: created.recipientName,
            street: created.addressLine1,
            city: created.city,
            pin: created.postalCode,
            phone: created.phone,
            isDefault: created.isDefault
          });
          this.showNewAddress = false;
          this.toast.resolve(toastId, this.toast.extractSuccessMessage(created, 'New delivery address saved!'), 'success');
        },
        error: (err) => {
          this.toast.resolve(toastId, this.toast.extractErrorMessage(err, 'Unable to save address. Please check your details.'), 'error');
        }
      });
    } else {
      this.toast.show('Please sign in to save delivery addresses.', 'error');
    }
  }

  logout() {
    this.auth.logout();
    this.toast.show('Signed out successfully.', 'info');
    this.router.navigate(['/sign-in']);
  }

  copyReferral() {
    navigator.clipboard?.writeText('BH-READER99');
    this.toast.show('Referral code copied: BH-READER99', 'success');
  }

  downloadInvoice(order: Order) {
    window.print();
    this.toast.show(`Preparing GST Tax Invoice for Order ${order.id}...`, 'info');
  }

  openReturnModal(order: Order) {
    this.activeReturnOrder = order;
    this.returnForm = { reason: 'Damaged or bent book cover in transit', notes: '' };
  }

  submitReturnRequest() {
    this.toast.show('Return request initiated! Our pickup partner will verify the copy.', 'success');
    this.activeReturnOrder = null;
  }

  createList() {
    if (!this.newListName.trim()) return;
    this.readingLists.push({
      id: Date.now(),
      name: this.newListName.trim(),
      isPublic: true,
      books: [this.bookService.books()[0]]
    });
    this.toast.show(`Created list "${this.newListName}"!`, 'success');
    this.newListName = '';
    this.showNewList = false;
  }

  addAllListToCart(rl: ReadingList) {
    rl.books.forEach(b => this.cart.add(b));
    this.toast.show(`Added all ${rl.books.length} books from "${rl.name}" to shopping bag!`, 'success');
  }

  shareList(rl: ReadingList) {
    const text = encodeURIComponent(`Explore my reading list "${rl.name}" on Raga Books: ${window.location.origin}/lists/${rl.id}`);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
    this.toast.show('Opened WhatsApp to share reading list!', 'info');
  }
}
