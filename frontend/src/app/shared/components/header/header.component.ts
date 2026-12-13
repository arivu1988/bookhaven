import {
    Component,
    inject,
    signal,
    computed,
    OnInit,
    OnDestroy,
    PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { BookService } from '../../../core/services/book.service';

export interface MegaLink {
    label: string;
    labelTa: string;
    route: string;
    queryParams?: any;
}

export interface MegaColumn {
    title: string;
    titleTa: string;
    items: MegaLink[];
}

export interface NavItem {
    label: string;
    labelTa?: string;
    route?: string;
    queryParams?: any;
    external?: boolean;
    mega?: 'allBooks' | 'children';
    children?: { label: string; labelTa?: string; route: string; queryParams?: any }[];
}

const FREE_SHIPPING_THRESHOLD = 2000;

const ANNOUNCEMENTS = [
    'Browse books by author, subject, publisher, or language',
    `📖 ₹${FREE_SHIPPING_THRESHOLD} க்கு மேல் ஆர்டர்களுக்கு இலவச விரைவு டெலிவரி · வாட்ஸ்அப் உதவி: +91-91766-51806`,
    'Browse books by author, subject, publisher, or language',
    '✦ புதிய வருகை 2026: பொன்னியின் செல்வன் சித்திரப் பதிப்பு — இப்போதே ஆர்டர் செய்யுங்கள்',
];

const ALL_BOOKS_MEGA: MegaColumn[] = [
    {
        title: 'Languages',
        titleTa: 'மொழிகள்',
        items: [
            { label: 'Tamil Literature', labelTa: 'தமிழ் இலக்கியம்', route: '/books', queryParams: { lang: 'tamil' } },
            { label: 'English Classics & Translations', labelTa: 'ஆங்கில நூல்கள் & மொழிபெயர்ப்பு', route: '/books', queryParams: { lang: 'english' } },
            { label: 'Malayalam Literature', labelTa: 'மலையாள இலக்கியம்', route: '/books', queryParams: { lang: 'malayalam' } },
            { label: 'Bilingual & Reference Works', labelTa: 'இருமொழி & அகராதி நூல்கள்', route: '/books', queryParams: { category: 'reference' } },
        ]
    },
    {
        title: 'Categories (Axis 1)',
        titleTa: 'வகைகள் (Axis 1)',
        items: [
            { label: 'Novels', labelTa: 'நாவல்கள்', route: '/books', queryParams: { category: 'novel' } },
            { label: 'Translations', labelTa: 'மொழிபெயர்ப்புகள்', route: '/books', queryParams: { category: 'translation' } },
            { label: 'Travelogue', labelTa: 'பயண இலக்கியம்', route: '/books', queryParams: { category: 'travelogue' } },
            { label: 'Poetry & Sangam', labelTa: 'கவிதை & சங்க இலக்கியம்', route: '/books', queryParams: { category: 'poetry' } },
            { label: 'Essays & Critique', labelTa: 'கட்டுரைகள் & விமர்சனம்', route: '/books', queryParams: { category: 'essay' } },
            { label: 'Letter & Diary / Memoir', labelTa: 'கடிதங்கள் / நினைவுக்குறிப்பு', route: '/books', queryParams: { category: 'memoir' } },
            { label: 'Speeches & Debates', labelTa: 'சொற்பொழிவுகள் & உரைகள்', route: '/books', queryParams: { category: 'speech' } },
            { label: 'Grammar & Linguistics', labelTa: 'இலக்கணம் & மொழி ஆய்வு', route: '/books', queryParams: { category: 'grammar' } },
            { label: 'Short Stories', labelTa: 'சிறுகதைகள்', route: '/books', queryParams: { category: 'short-stories' } },
            { label: 'History & Epigraphy', labelTa: 'வரலாறு & கல்வெட்டியல்', route: '/books', queryParams: { category: 'history' } },
        ]
    },
    {
        title: 'Subjects (Axis 2)',
        titleTa: 'துறைகள் (Axis 2)',
        items: [
            { label: 'Heritage & Archaeology', labelTa: 'மரபு & தொல்லியல்', route: '/books', queryParams: { subject: 'heritage' } },
            { label: 'Tamilnadu Politics', labelTa: 'தமிழக அரசியல்', route: '/books', queryParams: { subject: 'politics' } },
            { label: 'Cinema, Drama & Arts', labelTa: 'திரைப்படம், நாடகம் & கலை', route: '/books', queryParams: { subject: 'cinema' } },
            { label: 'Philosophy & Ideology', labelTa: 'தத்துவம் & சிந்தனை', route: '/books', queryParams: { subject: 'philosophy' } },
            { label: 'Marxism & Labor Studies', labelTa: 'மார்க்சியம் & தொழிலாளர் வர்க்கம்', route: '/books', queryParams: { subject: 'marxism' } },
            { label: 'Social Justice & Dravidian', labelTa: 'சமூக நீதி & திராவிட இயக்கம்', route: '/books', queryParams: { subject: 'social-justice' } },
            { label: 'Prison Experience & Resistance', labelTa: 'சிறை அனுபவங்கள் & போராட்டம்', route: '/books', queryParams: { subject: 'prison-experience' } },
        ]
    },
    {
        title: 'Publishers & Authors',
        titleTa: 'பதிப்பகங்கள் & எழுத்தாளர்கள்',
        items: []
    }
];

const NAV_ITEMS: NavItem[] = [
    { label: 'All Books', labelTa: 'அனைத்து புத்தகங்கள்', mega: 'allBooks', route: '/books' },
    { label: 'Children Books', labelTa: 'குழந்தைகள் புத்தகங்கள்', mega: 'children', route: '/books' },
    { label: 'Authors', labelTa: 'ஆசிரியர்கள்', route: '/authors' },
    { label: 'Publishers', labelTa: 'பதிப்பகங்கள்', route: '/publishers' },
    { label: 'Articles', labelTa: 'கட்டுரைகள்', route: '/articles' },
    { label: 'Events', labelTa: 'நிகழ்வுகள்', route: '/events' },
    { label: 'Combo Offers', labelTa: 'கூட்டு சலுகைகள்', route: '/offers' },
    { label: 'Offer Zone', labelTa: 'சலுகை மண்டலம்', route: '/offers' },
    { label: 'New Arrivals', labelTa: 'புதிய வருகை', route: '/books', queryParams: { sort: 'newest' } },
    { label: 'Gift Cards', labelTa: 'பரிசு அட்டைகள்', route: '/gift-cards' },
];

const QUICK_CHIPS = [
    { label: 'Novels', labelTa: 'நாவல்கள்', route: '/books?category=novel' },
    { label: 'Translations', labelTa: 'மொழிபெயர்ப்புகள்', route: '/books?category=translation' },
    { label: 'Short Stories', labelTa: 'சிறுகதைகள்', route: '/books?category=short-stories' },
    { label: 'Sangam Poetry', labelTa: 'சங்க இலக்கியம்', route: '/books?category=poetry' },
    { label: 'Children Books', labelTa: 'குழந்தைகள்', route: '/books?age=children' },
    { label: 'Tamil Politics', labelTa: 'தமிழக அரசியல்', route: '/books?subject=politics' },
    { label: 'Social Justice', labelTa: 'சமூக நீதி', route: '/books?subject=social-justice' },
];

@Component({
    selector: 'app-header',
    standalone: true,
    imports: [CommonModule, RouterLink, FormsModule],
    template: `
    <!-- Top Announcement Ribbon -->
    <div class="announcement-ribbon">
      <div class="ribbon-inner">
        <span class="ribbon-badge">LITERARY HAVEN</span>
        <span class="announcement-text" [attr.data-idx]="announcementIdx()">{{ announcements[announcementIdx()] }}</span>
        <a routerLink="/delivery" class="ribbon-link">Delivery Details →</a>
      </div>
    </div>

    <!-- Minimalist Utility & Social Bar -->
    <div class="utility-strip">
      <div class="utility-inner">
        <div class="utility-left">
          <a href="tel:+919176651806" class="util-item">
            <svg class="util-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            <span>+91 91766 51806</span>
          </a>
          <span class="util-sep">·</span>
          <a href="https://wa.me/919176651806" target="_blank" rel="noopener" class="util-item">
            <svg class="util-svg text-whatsapp" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
            <span>WhatsApp Support</span>
          </a>
          <span class="util-sep">·</span>
          <a routerLink="/contact" class="util-item store-badge">
            <svg class="util-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>Keelkattalai, Chennai</span>
          </a>
        </div>
        <div class="utility-right">
          <a routerLink="/gift-cards" class="util-item">Gift Cards</a>
          <span class="util-sep">·</span>
          <a routerLink="/account" [queryParams]="{tab: 'wallet'}" class="util-item">Refer & Earn</a>
          <span class="util-sep">·</span>
          <a routerLink="/account/orders" class="util-item">Track Orders</a>
          <span class="util-sep">·</span>
          <button class="lang-switch-btn" (click)="toggleLanguage()" [attr.aria-label]="'Switch language'">
            <span class="lang-pill" [class.active]="!isTamil()">EN</span>
            <span class="lang-pill" [class.active]="isTamil()">தமிழ்</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Main Navigation Header (Sticky Glassmorphic) -->
    <header class="main-header">
      <div class="header-inner">
        <!-- Brand Logo -->
        <a routerLink="/" class="logo-brand" aria-label="Raga Books Home">
          <div class="logo-emblem">
            <span class="logo-tamil">ப</span>
          </div>
          <div class="logo-copy">
            <span class="brand-title">Raga Books</span>
            <span class="brand-subtitle">STORIES WORTH KEEPING</span>
          </div>
        </a>

        <!-- Modern Search Bar with Quick Action -->
        <div class="search-container">
          <div class="search-input-box">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="search"
              class="search-field"
              [placeholder]="isTamil() ? 'புத்தகம், எழுத்தாளர் அல்லது பதிப்பகம் தேடுங்கள்...' : 'Search titles, authors, translators, publishers, or ISBN...'"
              [(ngModel)]="searchQuery"
              (ngModelChange)="onSearchChange($event)"
              (keydown.enter)="doSearch()"
              aria-label="Search bookstore"
            />
            <span class="search-kbd" title="Press Enter to search">↵</span>
            <button class="search-action-btn" (click)="doSearch()" aria-label="Search">
              <span>Find</span>
            </button>
          </div>
        </div>

        <!-- Header Interactive Actions -->
        <div class="header-actions">
          <a routerLink="/wishlist" class="action-circle-btn" [attr.aria-label]="'Wishlist'" title="Saved Wishlist">
            <svg class="action-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
          </a>

          <!-- Show user chip when logged in, else Login button -->
          @if (authService.currentUser()) {
            <div class="user-name-chip">
              <span class="user-avatar">{{ userInitials() }}</span>
              <a routerLink="/account" class="user-name-label" title="My Account">{{ authService.currentUser()?.fullName }}</a>
              @if (authService.isAdmin()) {
                <a routerLink="/admin" class="admin-badge-link" title="Admin Console">Admin ↗</a>
              }
              <button class="logout-chip-btn" (click)="logout()" title="Sign Out">✕</button>
            </div>
          } @else {
            <a routerLink="/sign-in" class="login-btn" title="Sign In to your account">
              <svg class="action-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              <span>Login</span>
            </a>
          }

          <button class="cart-pill-btn" (click)="openCart($event)" [attr.aria-label]="'Shopping Bag'">
            <div class="cart-icon-wrap">
              <svg class="action-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <path d="M16 10a4 4 0 0 1-8 0"></path>
              </svg>
              <span class="cart-badge-dot" *ngIf="cartCount() > 0">{{ cartCount() }}</span>
            </div>
            <span class="cart-label">Bag</span>
          </button>

          <!-- Mobile Hamburger -->
          <button class="hamburger-btn" (click)="toggleDrawer()" [attr.aria-expanded]="drawerOpen()" aria-label="Toggle Menu">
            <span class="ham-line"></span>
            <span class="ham-line"></span>
            <span class="ham-line"></span>
          </button>
        </div>
      </div>
    </header>

    <!-- Desktop Primary Mega Navigation -->
    <nav class="primary-nav" aria-label="Main navigation">
      <div class="nav-inner">
        <ul class="nav-list">
          <li
            *ngFor="let item of navItems"
            class="nav-item"
            [class.has-dropdown]="item.children || item.mega"
            (mouseenter)="openDropdown(item.label)"
            (mouseleave)="closeDropdown()"
          >
            <!-- Standard Route Link -->
            <a
              *ngIf="item.route && !item.children && !item.mega"
              [routerLink]="item.route"
              [queryParams]="item.queryParams"
              class="nav-link"
              [class.external]="item.external"
              [class.highlight-promo]="item.label === 'Combo Offers' || item.label === 'Offer Zone'"
            >
              {{ isTamil() && item.labelTa ? item.labelTa : item.label }}
              <span class="promo-dot" *ngIf="item.label === 'Combo Offers' || item.label === 'Offer Zone'"></span>
            </a>

            <!-- Mega Trigger Button -->
            <button
              *ngIf="item.mega"
              class="nav-link nav-btn"
              [attr.aria-expanded]="activeDropdown() === item.label"
              [attr.aria-haspopup]="true"
            >
              <span>{{ isTamil() && item.labelTa ? item.labelTa : item.label }}</span>
              <svg class="chevron-svg" [class.rotated]="activeDropdown() === item.label" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </button>

            <!-- Modern Frosted Mega Dropdown Menu -->
            <div
              class="mega-dropdown-panel"
              *ngIf="item.mega && activeDropdown() === item.label"
              [ngClass]="item.mega === 'allBooks' ? 'all-books-panel' : 'children-panel'"
              role="menu"
            >
              <div class="mega-grid" [ngClass]="item.mega === 'allBooks' ? 'all-books-grid' : 'children-grid'">
                @for (col of (item.mega === 'allBooks' ? allBooksMega : childrenMega); track col.title) {
                  <div class="mega-col">
                    <h4 class="mega-col-title">
                      <span class="gold-indicator"></span>
                      <span>{{ isTamil() ? col.titleTa : col.title }}</span>
                    </h4>
                    <ul class="mega-links-list">
                      @for (link of col.items; track link.label) {
                        <li>
                          <a
                            [routerLink]="link.route"
                            [queryParams]="link.queryParams"
                            class="mega-link"
                            (click)="closeDropdown()"
                          >
                            <span class="link-en">{{ link.label }}</span>
                            <span class="link-ta" *ngIf="link.labelTa">{{ link.labelTa }}</span>
                          </a>
                        </li>
                      }
                    </ul>
                  </div>
                }
              </div>
              <div class="mega-foot-banner">
                <div class="mf-item">
                  <span class="mf-dot">●</span> Browse Tamil and world literature
                </div>
                <div class="mf-item">
                  <span class="mf-dot">●</span> Delivery options shown at checkout
                </div>
                <div class="mf-item">
                  <span class="mf-dot">●</span> Contact Raga Books for order support
                </div>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </nav>

    <!-- Quick Filter Category Pills -->
    <div class="quick-chips-strip">
      <div class="chips-inner">
        <span class="chips-heading">POPULAR TOPICS:</span>
        <div class="chips-scroller">
          <a
            *ngFor="let chip of quickChips"
            [routerLink]="chip.route"
            [queryParams]="chip.queryParams"
            class="chip-pill"
          >
            {{ isTamil() && chip.labelTa ? chip.labelTa : chip.label }}
          </a>
        </div>
      </div>
    </div>

    <!-- Mobile Drawer Overlay -->
    <div class="drawer-overlay" [class.open]="drawerOpen()" (click)="closeDrawer()" aria-hidden="true"></div>

    <!-- Mobile Slide-in Drawer -->
    <aside class="mobile-drawer" [class.open]="drawerOpen()" aria-label="Mobile navigation">
      <div class="drawer-header">
        <div class="drawer-brand">
          <div class="logo-emblem-sm">ப</div>
          <span class="drawer-title">Raga Books</span>
        </div>
        <button class="drawer-close-btn" (click)="closeDrawer()" aria-label="Close menu">✕</button>
      </div>

      <div class="drawer-body">
        <div class="drawer-lang-toggle">
          <button class="btn btn-sm btn-outline" style="width: 100%;" (click)="toggleLanguage()">
            🌐 {{ isTamil() ? 'Switch to English' : 'தமிழில் படிக்கவும்' }}
          </button>
        </div>

        <ul class="drawer-list">
          <li *ngFor="let item of navItems" class="drawer-item">
            <a
              *ngIf="!item.mega"
              [routerLink]="item.route"
              [queryParams]="item.queryParams"
              class="drawer-link"
              (click)="closeDrawer()"
            >
              {{ isTamil() && item.labelTa ? item.labelTa : item.label }}
            </a>

            <!-- Accordion -->
            <div *ngIf="item.mega">
              <button
                class="drawer-link drawer-accordion"
                (click)="toggleAccordion(item.label)"
                [attr.aria-expanded]="openAccordion() === item.label"
              >
                <span>{{ isTamil() && item.labelTa ? item.labelTa : item.label }}</span>
                <span class="caret" [class.rotated]="openAccordion() === item.label">▾</span>
              </button>
              <div class="accordion-body" *ngIf="openAccordion() === item.label">
                @for (col of (item.mega === 'allBooks' ? allBooksMega : childrenMega); track col.title) {
                  <div class="mobile-subcol">
                    <span class="subcol-heading">{{ isTamil() ? col.titleTa : col.title }}</span>
                    @for (link of col.items; track link.label) {
                      <a
                        [routerLink]="link.route"
                        [queryParams]="link.queryParams"
                        class="accordion-sublink"
                        (click)="closeDrawer()"
                      >
                        {{ isTamil() && link.labelTa ? link.labelTa : link.label }}
                      </a>
                    }
                  </div>
                }
              </div>
            </div>
          </li>
        </ul>

        <div class="drawer-utils">
          <a href="tel:+919176651806" class="drawer-util-item">📞 +91 91766 51806</a>
          <a href="https://wa.me/919176651806" target="_blank" class="drawer-util-item">💬 WhatsApp Support</a>
          <a routerLink="/contact" class="drawer-util-item" (click)="closeDrawer()">📍 Keelkattalai Address & Contact</a>
          <a routerLink="/gift-cards" class="drawer-util-item" (click)="closeDrawer()">🎁 Literary Gift Cards</a>
          <a routerLink="/sign-in" class="drawer-util-item" (click)="closeDrawer()">👤 Reader Login / Register</a>
        </div>
      </div>
    </aside>

    <!-- Floating WhatsApp Action -->
    <a
      href="https://wa.me/919176651806"
      target="_blank"
      rel="noopener"
      class="whatsapp-float-btn"
      [attr.aria-label]="isTamil() ? 'WhatsApp-ல் தொடர்பு கொள்ளுங்கள்' : 'Contact us on WhatsApp'"
      title="Chat with bookstore curator (Mon–Sat 11am–6pm)"
    >
      <svg class="wa-float-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
      <span class="wa-float-text">Book Inquiries</span>
    </a>

    <!-- Mini-Cart Slide-out Drawer -->
    <div class="mini-cart-backdrop" *ngIf="cartService.isMiniCartOpen()" (click)="cartService.toggleMiniCart(false)">
      <aside class="mini-cart-drawer" (click)="$event.stopPropagation()">
        <div class="mc-head">
          <div class="mc-head-title">
            <h3>Shopping Bag</h3>
            <span class="mc-count-badge">{{ cartCount() }} items</span>
          </div>
          <button class="mc-close" (click)="cartService.toggleMiniCart(false)">✕</button>
        </div>

        <!-- Free shipping bar -->
        <div class="mc-shipping-bar">
          <div class="mc-ship-text">
            <span *ngIf="cartService.freeShippingRemaining() > 0">
              Add <strong>₹{{ cartService.freeShippingRemaining() }}</strong> more to unlock <strong>FREE Delivery</strong>
            </span>
            <span *ngIf="cartService.freeShippingRemaining() === 0" class="mc-ship-free">
              🎉 <strong>FREE Standard Delivery</strong> Unlocked!
            </span>
          </div>
          <div class="mc-progress-bg">
            <div class="mc-progress-fill" [style.width]="cartService.freeShippingProgress() + '%'"></div>
          </div>
        </div>

        <!-- Lines -->
        <div class="mc-body" *ngIf="cartService.items().length > 0; else mcEmpty">
          <div class="mc-line" *ngFor="let item of cartService.items()">
            <img [src]="item.book.cover" [alt]="item.book.title" class="mc-thumb">
            <div class="mc-meta">
              <b class="mc-book-title">{{ item.book.titleTamil || item.book.title }}</b>
              <small class="mc-author">{{ item.book.author }}</small>
              <div class="mc-stepper-row">
                <div class="mc-stepper">
                  <button (click)="cartService.update(item.book.id, item.quantity - 1)" [disabled]="item.quantity <= 1">−</button>
                  <span>{{ item.quantity }}</span>
                  <button (click)="cartService.update(item.book.id, item.quantity + 1)">+</button>
                </div>
                <strong class="mc-price">₹{{ item.book.price * item.quantity }}</strong>
              </div>
            </div>
            <button class="mc-remove" (click)="cartService.remove(item.book.id)" title="Remove item">✕</button>
          </div>
        </div>

        <ng-template #mcEmpty>
          <div class="mc-empty">
            <div class="mc-empty-icon">📚</div>
            <h4>Your bag is currently empty</h4>
            <p>Explore classic Tamil literature, contemporary works and global bestsellers.</p>
            <a routerLink="/books" (click)="cartService.toggleMiniCart(false)" class="btn btn-primary btn-sm" style="margin-top: 16px;">
              Explore Catalog ↗
            </a>
          </div>
        </ng-template>

        <div class="mc-foot" *ngIf="cartService.items().length > 0">
          <div class="mc-subtotal">
            <span>Subtotal</span>
            <strong>₹{{ cartService.rawSubtotal() }}</strong>
          </div>
          <div class="mc-actions">
            <a routerLink="/cart" (click)="cartService.toggleMiniCart(false)" class="btn btn-outline" style="text-align: center;">VIEW BAG</a>
            <a routerLink="/checkout" (click)="cartService.toggleMiniCart(false)" class="btn btn-gold" style="text-align: center;">CHECKOUT ↗</a>
          </div>
        </div>
      </aside>
    </div>
  `,
    styles: [`
    :host {
      display: block;
      position: relative;
      z-index: 500;
    }

    /* ══════ Announcement Ribbon ══════ */
    .announcement-ribbon {
      background: linear-gradient(90deg, #10241d 0%, #173329 50%, #10241d 100%);
      color: #f7eedf;
      padding: 7px 16px;
      font-size: 12px;
      border-bottom: 1px solid rgba(201, 152, 82, 0.25);
    }
    .ribbon-inner {
      max-width: 1240px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      font-weight: 500;
      flex-wrap: wrap;
    }
    .ribbon-badge {
      background: var(--gold);
      color: #173329;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .12em;
      padding: 2px 7px;
      border-radius: 3px;
    }
    .announcement-text {
      animation: ribbonFade 0.4s ease;
    }
    @keyframes ribbonFade {
      from { opacity: 0; transform: translateY(-4px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .ribbon-link {
      color: var(--gold-light);
      text-decoration: underline;
      font-size: 11px;
      font-weight: 600;
    }
    .ribbon-link:hover { color: #fff; }

    /* ══════ Utility Strip ══════ */
    .utility-strip {
      background: #f7f1e7;
      border-bottom: 1px solid var(--line);
      font-size: 11.5px;
      color: #555750;
    }
    .utility-inner {
      max-width: 1240px;
      margin: 0 auto;
      padding: 6px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
    .utility-left, .utility-right {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .util-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: #52554e;
      text-decoration: none;
      font-weight: 500;
      transition: color .2s;
    }
    .util-item:hover { color: var(--terra); }
    .util-svg {
      width: 13px;
      height: 13px;
    }
    .text-whatsapp { color: #16a34a; }
    .util-sep { color: #cbbfaf; font-size: 10px; }
    .store-badge {
      background: #ffffff;
      padding: 2px 8px;
      border-radius: 12px;
      border: 1px solid #dfd6c8;
    }
    .lang-switch-btn {
      display: inline-flex;
      background: #eae2d3;
      border: 1px solid #d5cbba;
      border-radius: 20px;
      padding: 2px;
      cursor: pointer;
    }
    .lang-pill {
      padding: 2px 8px;
      border-radius: 16px;
      font-size: 10.5px;
      font-weight: 700;
      color: #63665e;
      transition: all .2s;
    }
    .lang-pill.active {
      background: var(--forest);
      color: #ffffff;
      box-shadow: 0 1px 3px rgba(0,0,0,0.15);
    }

    /* ══════ Main Header (Sticky Glassmorphic) ══════ */
    .main-header {
      background: rgba(252, 249, 244, 0.94);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid rgba(230, 221, 206, 0.85);
      position: sticky;
      top: 0;
      z-index: 500;
      box-shadow: 0 4px 20px rgba(23, 51, 41, 0.04);
      transition: all .2s ease;
    }
    .header-inner {
      max-width: 1240px;
      margin: 0 auto;
      padding: 14px 24px;
      display: flex;
      align-items: center;
      gap: 24px;
    }

    /* Brand Logo */
    .logo-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      flex-shrink: 0;
    }
    .logo-emblem {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: linear-gradient(135deg, var(--forest) 0%, #0d221a 100%);
      border: 1.5px solid var(--gold);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 10px rgba(23, 51, 41, 0.18);
    }
    .logo-tamil {
      font-family: 'Noto Sans Tamil', serif;
      font-size: 22px;
      font-weight: 700;
      color: var(--gold-light);
      line-height: 1;
    }
    .logo-copy {
      display: flex;
      flex-direction: column;
    }
    .brand-title {
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 24px;
      font-weight: 700;
      color: var(--forest);
      line-height: 1.1;
      letter-spacing: -0.02em;
    }
    .brand-subtitle {
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: .18em;
      color: var(--gold-dark);
      margin-top: 1px;
    }

    /* Modern Search Container */
    .search-container {
      flex: 1;
      max-width: 580px;
    }
    .search-input-box {
      display: flex;
      align-items: center;
      background: #ffffff;
      border: 1.5px solid var(--line);
      border-radius: var(--radius-pill);
      padding: 4px 6px 4px 14px;
      transition: all .25s ease;
      box-shadow: 0 2px 6px rgba(23, 51, 41, 0.03);
    }
    .search-input-box:focus-within {
      border-color: var(--forest);
      box-shadow: 0 0 0 3.5px rgba(23, 51, 41, 0.08);
    }
    .search-icon {
      width: 17px;
      height: 17px;
      color: var(--muted);
      flex-shrink: 0;
      margin-right: 8px;
    }
    .search-field {
      flex: 1;
      border: none;
      outline: none;
      background: transparent;
      font-size: 13.5px;
      color: var(--ink);
      font-family: inherit;
    }
    .search-field::placeholder {
      color: #9ea298;
      font-size: 13px;
    }
    .search-kbd {
      font-size: 11px;
      color: var(--muted-light);
      padding: 2px 6px;
      border: 1px solid #e2d9cb;
      border-radius: 4px;
      background: #fbf8f2;
      margin-right: 6px;
    }
    .search-action-btn {
      background: var(--forest);
      color: #ffffff;
      border: none;
      padding: 7px 16px;
      border-radius: var(--radius-pill);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .05em;
      cursor: pointer;
      transition: background .2s;
    }
    .search-action-btn:hover {
      background: var(--terra);
    }

    /* Actions */
    .header-actions {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-left: auto;
    }
    .action-circle-btn {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #ffffff;
      border: 1px solid var(--line);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--forest);
      text-decoration: none;
      transition: all .2s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: 0 1px 3px rgba(0,0,0,0.03);
    }
    .action-circle-btn:hover {
      transform: translateY(-2px);
      border-color: var(--gold);
      color: var(--terra);
      box-shadow: var(--shadow-sm);
    }
    .action-svg {
      width: 18px;
      height: 18px;
    }

    /* ══════ User Name Chip (logged-in state) ══════ */
    .user-name-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--ivory);
      border: 1px solid var(--gold);
      border-radius: var(--radius-pill);
      padding: 5px 12px 5px 5px;
      max-width: 200px;
    }
    .user-avatar {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--forest);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      letter-spacing: .04em;
    }
    .user-name-label {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--forest);
      text-decoration: none;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100px;
    }
    .user-name-label:hover { color: var(--terra); }
    .admin-badge-link {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .05em;
      color: var(--gold-dark);
      background: rgba(198,155,98,0.15);
      padding: 2px 7px;
      border-radius: 10px;
      text-decoration: none;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .admin-badge-link:hover { background: var(--gold); color: #fff; }
    .logout-chip-btn {
      background: none;
      border: none;
      color: #9ea298;
      cursor: pointer;
      font-size: 13px;
      padding: 0 4px;
      line-height: 1;
      transition: color .2s;
    }
    .logout-chip-btn:hover {
      color: var(--terra);
    }
    .login-btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 9px 20px;
      border-radius: var(--radius-pill);
      background: #ffffff;
      border: 1.5px solid var(--forest);
      color: var(--forest);
      font-size: 13px;
      font-weight: 700;
      letter-spacing: .02em;
      text-decoration: none;
      transition: all .25s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: 0 2px 6px rgba(23, 51, 41, 0.08);
    }
    .login-btn:hover {
      background: var(--forest);
      color: #ffffff;
      transform: translateY(-2px);
      box-shadow: 0 4px 14px rgba(23, 51, 41, 0.22);
    }
    .cart-pill-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--forest);
      color: #ffffff;
      border: none;
      padding: 9px 18px;
      border-radius: var(--radius-pill);
      cursor: pointer;
      font-family: inherit;
      font-weight: 700;
      font-size: 12px;
      box-shadow: 0 3px 10px rgba(23, 51, 41, 0.22);
      transition: all .25s ease;
    }
    .cart-pill-btn:hover {
      background: var(--forest-2);
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(23, 51, 41, 0.3);
    }
    .cart-icon-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }
    .cart-badge-dot {
      position: absolute;
      top: -8px;
      right: -10px;
      background: linear-gradient(135deg, var(--gold) 0%, #d97706 100%);
      color: #ffffff;
      font-size: 10px;
      font-weight: 800;
      border-radius: 10px;
      padding: 1px 5px;
      min-width: 16px;
      text-align: center;
      box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    }
    .cart-label {
      letter-spacing: .04em;
    }

    /* Mobile Hamburger */
    .hamburger-btn {
      display: none;
      background: #fff;
      border: 1px solid var(--line);
      width: 40px;
      height: 40px;
      border-radius: 8px;
      cursor: pointer;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }
    .ham-line {
      display: block;
      width: 18px;
      height: 2px;
      background: var(--forest);
      border-radius: 2px;
    }

    /* ══════ Primary Mega Nav ══════ */
    .primary-nav {
      background: linear-gradient(180deg, #183329 0%, #132a22 100%);
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      position: relative;
      z-index: 400;
    }
    .nav-inner {
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 24px;
      position: relative;
    }
    .nav-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      align-items: center;
      gap: 2px;
    }
    .nav-item {
      position: relative;
    }
    .nav-link {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 11px 13px;
      color: rgba(255, 255, 255, 0.9);
      text-decoration: none;
      font-size: 12.5px;
      font-weight: 600;
      white-space: nowrap;
      transition: all .2s;
      border-radius: 4px;
      letter-spacing: 0.01em;
      position: relative;
    }
    .nav-btn {
      background: none;
      border: none;
      cursor: pointer;
      font-family: inherit;
    }
    .nav-link:hover, .nav-link:focus {
      color: var(--gold-light);
      background: rgba(255, 255, 255, 0.08);
    }
    .chevron-svg {
      width: 12px;
      height: 12px;
      transition: transform .25s ease;
    }
    .chevron-svg.rotated { transform: rotate(180deg); }
    .highlight-promo {
      color: #fef08a !important;
      font-weight: 700;
    }
    .promo-dot {
      width: 5px;
      height: 5px;
      background: #facc15;
      border-radius: 50%;
      margin-left: 2px;
    }

    /* Mega Menu Dropdown */
    .mega-dropdown-panel {
      position: absolute;
      top: 100%;
      left: 0;
      background: #ffffff;
      border: 1px solid var(--line);
      border-top: 3px solid var(--gold);
      border-radius: 0 0 12px 12px;
      box-shadow: 0 24px 60px rgba(18, 41, 33, 0.22);
      z-index: 800;
      animation: megaDrop .25s cubic-bezier(0.16, 1, 0.3, 1);
      padding: 26px 30px;
    }
    .all-books-panel {
      width: 980px;
      max-width: 92vw;
    }
    .children-panel {
      width: 800px;
      max-width: 90vw;
    }
    @keyframes megaDrop {
      from { opacity: 0; transform: translateY(-8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .all-books-grid {
      display: grid;
      grid-template-columns: 190px 1.2fr 1.2fr 1.3fr;
      gap: 24px;
    }
    .children-grid {
      display: grid;
      grid-template-columns: 1.2fr 1.3fr 1.1fr;
      gap: 28px;
    }
    .mega-col-title {
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 14px;
      font-weight: 700;
      color: var(--forest);
      margin: 0 0 12px;
      padding-bottom: 6px;
      border-bottom: 2px solid var(--gold);
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .gold-indicator {
      display: inline-block;
      width: 4px;
      height: 14px;
      background: var(--gold);
      border-radius: 2px;
    }
    .mega-links-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .mega-link {
      text-decoration: none;
      display: flex;
      flex-direction: column;
      padding: 5px 8px;
      border-radius: 4px;
      transition: all .15s ease;
    }
    .mega-link:hover {
      background: var(--ivory);
      transform: translateX(4px);
    }
    .link-en {
      font-size: 13px;
      font-weight: 600;
      color: #272a27;
    }
    .mega-link:hover .link-en {
      color: var(--terra);
    }
    .link-ta {
      font-family: 'Noto Sans Tamil', serif;
      font-size: 11px;
      color: #7a756c;
      margin-top: 1px;
    }
    .mega-foot-banner {
      margin-top: 22px;
      padding: 12px 18px;
      border-top: 1px solid #ede3d4;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11.5px;
      color: #4b4f47;
      background: #fbf7ee;
      border-radius: 6px;
    }
    .mf-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
    }
    .mf-dot {
      color: var(--gold);
      font-size: 9px;
    }

    /* ══════ Quick Chips Strip ══════ */
    .quick-chips-strip {
      background: var(--ivory);
      border-bottom: 1px solid var(--line);
      padding: 8px 0;
    }
    .chips-inner {
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 24px;
      display: flex;
      align-items: center;
      gap: 14px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .chips-inner::-webkit-scrollbar { display: none; }
    .chips-heading {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: .12em;
      color: var(--gold-dark);
      white-space: nowrap;
    }
    .chips-scroller {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .chip-pill {
      display: inline-flex;
      align-items: center;
      padding: 5px 14px;
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: var(--radius-pill);
      font-size: 11.5px;
      font-weight: 600;
      color: var(--forest);
      text-decoration: none;
      white-space: nowrap;
      transition: all .2s;
      box-shadow: 0 1px 2px rgba(0,0,0,0.02);
    }
    .chip-pill:hover {
      background: var(--forest);
      color: #ffffff;
      border-color: var(--forest);
      transform: translateY(-1px);
    }

    /* ══════ Mobile Drawer ══════ */
    .drawer-overlay {
      position: fixed;
      inset: 0;
      background: rgba(14, 32, 25, 0.6);
      backdrop-filter: blur(4px);
      z-index: 998;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.3s;
    }
    .drawer-overlay.open {
      opacity: 1;
      pointer-events: all;
    }
    .mobile-drawer {
      position: fixed;
      top: 0;
      left: 0;
      bottom: 0;
      width: min(340px, 86vw);
      background: #ffffff;
      z-index: 999;
      transform: translateX(-100%);
      transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      display: flex;
      flex-direction: column;
      box-shadow: 6px 0 30px rgba(0,0,0,0.25);
    }
    .mobile-drawer.open { transform: translateX(0); }
    .drawer-header {
      background: var(--forest);
      color: #fff;
      padding: 18px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .drawer-brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .logo-emblem-sm {
      width: 32px;
      height: 32px;
      background: var(--gold);
      color: var(--forest);
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 18px;
    }
    .drawer-title {
      font-family: 'Playfair Display', serif;
      font-size: 18px;
      font-weight: 700;
    }
    .drawer-close-btn {
      background: none;
      border: none;
      color: #fff;
      font-size: 20px;
      cursor: pointer;
    }
    .drawer-body {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
    }
    .drawer-lang-toggle { margin-bottom: 20px; }
    .drawer-list {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .drawer-item { border-bottom: 1px solid #f2ede4; }
    .drawer-link {
      display: block;
      padding: 12px 6px;
      color: var(--ink);
      text-decoration: none;
      font-size: 14px;
      font-weight: 600;
      width: 100%;
      text-align: left;
      background: none;
      border: none;
      cursor: pointer;
      font-family: inherit;
    }
    .drawer-accordion {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .accordion-body {
      background: #fbf8f2;
      padding: 12px;
      border-radius: 6px;
      margin-bottom: 10px;
    }
    .mobile-subcol { margin-bottom: 14px; }
    .subcol-heading {
      display: block;
      font-size: 11px;
      font-weight: 700;
      color: var(--forest);
      text-transform: uppercase;
      letter-spacing: .08em;
      margin-bottom: 6px;
      border-bottom: 1px solid #e7ded2;
      padding-bottom: 3px;
    }
    .accordion-sublink {
      display: block;
      padding: 6px 8px;
      font-size: 12.5px;
      color: #4b5247;
      text-decoration: none;
    }
    .drawer-utils {
      padding: 16px 0;
      border-top: 1px solid var(--line);
      margin-top: 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .drawer-util-item {
      font-size: 13px;
      color: var(--ink-secondary);
      text-decoration: none;
    }

    /* ══════ Floating WhatsApp Action ══════ */
    .whatsapp-float-btn {
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #25d366;
      color: #ffffff;
      border-radius: 50px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      text-decoration: none;
      box-shadow: 0 6px 24px rgba(37, 211, 102, 0.4);
      z-index: 9000;
      transition: all .25s ease;
      border: 2px solid #ffffff;
    }
    .whatsapp-float-btn:hover {
      transform: scale(1.05) translateY(-3px);
      box-shadow: 0 10px 32px rgba(37, 211, 102, 0.55);
    }
    .wa-float-icon {
      width: 20px;
      height: 20px;
    }
    .wa-float-text {
      font-size: 12px;
      font-weight: 700;
    }

    /* ══════ Mini-Cart Drawer ══════ */
    .mini-cart-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(14, 32, 25, 0.6);
      backdrop-filter: blur(4px);
      z-index: 10000;
      display: flex;
      justify-content: flex-end;
    }
    .mini-cart-drawer {
      width: min(100%, 420px);
      background: #ffffff;
      height: 100%;
      display: flex;
      flex-direction: column;
      box-shadow: -8px 0 36px rgba(0,0,0,0.2);
      animation: cartDrawerSlide .3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes cartDrawerSlide {
      from { transform: translateX(100%); }
      to   { transform: translateX(0); }
    }
    .mc-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      border-bottom: 1px solid var(--line);
      background: var(--ivory);
    }
    .mc-head-title h3 {
      font: 700 20px 'Playfair Display', serif;
      color: var(--forest);
      margin: 0;
    }
    .mc-count-badge {
      font-size: 11px;
      color: var(--muted);
      font-weight: 600;
    }
    .mc-close {
      border: none;
      background: #f0e9df;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      cursor: pointer;
      color: var(--forest);
      font-size: 14px;
      font-weight: 700;
      transition: all .2s;
    }
    .mc-close:hover {
      background: var(--terra);
      color: #fff;
    }
    .mc-shipping-bar {
      background: #fffdfa;
      border-bottom: 1px solid var(--line);
      padding: 14px 24px;
    }
    .mc-ship-text {
      font-size: 12px;
      color: var(--forest);
      margin-bottom: 8px;
    }
    .mc-ship-free {
      color: var(--success);
    }
    .mc-progress-bg {
      height: 7px;
      background: #eee5d7;
      border-radius: 4px;
      overflow: hidden;
    }
    .mc-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--gold) 0%, #16a34a 100%);
      border-radius: 4px;
      transition: width .35s ease;
    }
    .mc-body {
      flex: 1;
      overflow-y: auto;
      padding: 20px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .mc-line {
      display: flex;
      gap: 14px;
      align-items: center;
      border-bottom: 1px solid #f2ede4;
      padding-bottom: 16px;
    }
    .mc-thumb {
      width: 54px;
      height: 76px;
      object-fit: cover;
      border-radius: 4px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.1);
    }
    .mc-meta { flex: 1; }
    .mc-book-title {
      font: 600 13.5px 'Playfair Display', serif;
      color: var(--forest);
      display: block;
      line-height: 1.35;
    }
    .mc-author {
      color: var(--muted);
      font-size: 11px;
      display: block;
      margin: 2px 0 8px;
    }
    .mc-stepper-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .mc-stepper {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--line);
      border-radius: 4px;
      background: #fff;
    }
    .mc-stepper button {
      width: 26px;
      height: 26px;
      border: none;
      background: transparent;
      cursor: pointer;
      font-size: 14px;
      font-weight: 700;
    }
    .mc-stepper span {
      font-size: 12px;
      font-weight: 700;
      width: 22px;
      text-align: center;
    }
    .mc-price {
      font-size: 14px;
      color: var(--forest);
    }
    .mc-remove {
      border: none;
      background: transparent;
      color: var(--muted-light);
      cursor: pointer;
      font-size: 16px;
      padding: 4px;
      transition: color .2s;
    }
    .mc-remove:hover { color: var(--error); }
    .mc-empty {
      text-align: center;
      padding: 50px 24px;
      color: var(--muted);
    }
    .mc-empty-icon { font-size: 44px; margin-bottom: 12px; }
    .mc-empty h4 { font: 600 18px 'Playfair Display'; color: var(--forest); margin-bottom: 6px; }
    .mc-empty p { font-size: 12.5px; line-height: 1.5; }
    .mc-foot {
      border-top: 1px solid var(--line);
      padding: 20px 24px;
      background: var(--ivory);
    }
    .mc-subtotal {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-size: 14px;
      margin-bottom: 16px;
      color: var(--forest);
    }
    .mc-subtotal strong {
      font-size: 20px;
    }
    .mc-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    /* ══════ Responsive ══════ */
    @media (max-width: 1040px) {
      .search-container { max-width: 380px; }
      .mega-dropdown-panel { display: none; }
    }
    @media (max-width: 820px) {
      .primary-nav, .quick-chips-strip { display: none; }
      .utility-left .util-item:not(:first-child), .utility-left .util-sep { display: none; }
      .hamburger-btn { display: flex; }
      .search-container { max-width: 240px; }
      .header-inner { padding: 12px 16px; gap: 14px; }
      .cart-label { display: none; }
      .cart-pill-btn { padding: 9px 12px; }
    }
    @media (max-width: 520px) {
      .search-container { display: none; }
      .brand-title { font-size: 20px; }
      .brand-subtitle { display: none; }
      .utility-strip { display: none; }
    }
  `],
})
export class HeaderComponent implements OnInit, OnDestroy {
    private router = inject(Router);
    cartService = inject(CartService);
    authService = inject(AuthService);
    private bookService = inject(BookService);
    private platformId = inject(PLATFORM_ID);

    // Computed: initials from logged-in user's full name
    userInitials = computed(() => {
        const name = this.authService.currentUser()?.fullName || '';
        return name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || '?';
    });

    // Signals
    isTamil = signal<boolean>(false);
    drawerOpen = signal<boolean>(false);
    activeDropdown = signal<string | null>(null);
    openAccordion = signal<string | null>(null);
    announcementIdx = signal<number>(0);
    cartCount = this.cartService.count;

    searchQuery = '';
    navItems = NAV_ITEMS;
    quickChips: Array<{ label: string; labelTa?: string; route: string; queryParams?: Record<string, string> }> = [];
    announcements = ANNOUNCEMENTS;
    allBooksMega = ALL_BOOKS_MEGA;
    childrenMega: MegaColumn[] = [];

    private searchTimer: ReturnType<typeof setTimeout> | null = null;
    private announcementTimer: ReturnType<typeof setInterval> | null = null;

    ngOnInit(): void {
        this.navItems = NAV_ITEMS.filter(item => item.label !== 'Children Books');
        this.allBooksMega.forEach(column => { if (column.title !== 'Publishers & Authors') column.items = []; });

        if (isPlatformBrowser(this.platformId)) {
            const stored = localStorage.getItem('bh_lang');
            this.isTamil.set(stored === 'ta');
        }

        // Populate the discovery menu from the same masters used when adding books.
        this.bookService.getPublishers().subscribe(pubs => {
            const pubItems: MegaLink[] = pubs.filter(p => (p.bookCount ?? 0) > 0).slice(0, 8).map(p => ({
                label: p.name,
                labelTa: p.name,
                route: `/publishers/${p.slug}`
            }));
            const col = this.allBooksMega.find(c => c.title === 'Publishers & Authors');
            if (col) {
                col.items = [...pubItems, ...col.items.filter(i => i.route.startsWith('/authors/'))];
            }
        });
        this.bookService.getAuthors().subscribe(auths => {
            const authItems: MegaLink[] = auths.filter(a => (a.bookCount ?? 0) > 0).slice(0, 8).map(a => ({
                label: a.name,
                labelTa: a.name,
                route: `/authors/${a.slug}`
            }));
            const col = this.allBooksMega.find(c => c.title === 'Publishers & Authors');
            if (col) {
                col.items = [...col.items.filter(i => i.route.startsWith('/publishers/')), ...authItems];
            }
        });

        this.bookService.getCategories().subscribe(categories => {
            const categoryColumns = this.allBooksMega.filter(c => c.title === 'Categories (Axis 1)' || c.title === 'Subjects (Axis 2)');
            const parentCategories = categories.filter(c => c.isActive !== false && c.parentId === null);
            const childCategories = categories.filter(c => c.isActive !== false && c.parentId !== null);
            const toLink = (category: typeof categories[number], axis: 'category' | 'subject'): MegaLink => ({
                label: category.name,
                labelTa: category.name,
                route: '/books',
                queryParams: { [axis]: category.name }
            });
            if (categoryColumns[0]) categoryColumns[0].items = parentCategories.slice(0, 12).map(category => toLink(category, 'category'));
            if (categoryColumns[1]) categoryColumns[1].items = childCategories.slice(0, 12).map(category => toLink(category, 'subject'));
            this.quickChips = categories.filter(c => c.isActive !== false).slice(0, 7).map(category => {
                const queryParams: Record<string, string> = {};
                queryParams[category.parentId === null ? 'category' : 'subject'] = category.name;
                return { label: category.name, labelTa: category.name, route: '/books', queryParams };
            });
        });

        // Only expose languages currently attached to listed books. New language
        // values appear here as soon as a book is added with that language.
        this.bookService.getBookLanguages().subscribe(languages => {
            const languageColumn = this.allBooksMega.find(c => c.title === 'Languages');
            if (!languageColumn) return;
            languageColumn.items = languages.map(language => ({
                label: language,
                labelTa: language,
                route: '/books',
                queryParams: { language }
            }));
        });

        // Rotate announcements every 4s
        this.announcementTimer = setInterval(() => {
            this.announcementIdx.update(i => (i + 1) % this.announcements.length);
        }, 4000);
    }

    ngOnDestroy(): void {
        if (this.announcementTimer) clearInterval(this.announcementTimer);
        if (this.searchTimer) clearTimeout(this.searchTimer);
    }

    toggleLanguage(): void {
        const next = !this.isTamil();
        this.isTamil.set(next);
        if (isPlatformBrowser(this.platformId)) {
            localStorage.setItem('bh_lang', next ? 'ta' : 'en');
        }
    }

    toggleDrawer(): void {
        this.drawerOpen.update(v => !v);
        if (isPlatformBrowser(this.platformId)) {
            document.body.style.overflow = this.drawerOpen() ? 'hidden' : '';
        }
    }

    closeDrawer(): void {
        this.drawerOpen.set(false);
        if (isPlatformBrowser(this.platformId)) {
            document.body.style.overflow = '';
        }
    }

    openDropdown(label: string): void {
        this.activeDropdown.set(label);
    }

    closeDropdown(): void {
        this.activeDropdown.set(null);
    }

    toggleAccordion(label: string): void {
        this.openAccordion.update(v => (v === label ? null : label));
    }

    onSearchChange(value: string): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
            if (value.trim().length >= 2) {
                this.router.navigate(['/books'], { queryParams: { q: value.trim() } });
            }
        }, 300);
    }

    openCart(e: Event): void {
        e.preventDefault();
        this.cartService.toggleMiniCart(true);
    }

    doSearch(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
        const q = this.searchQuery.trim();
        if (q) {
            this.router.navigate(['/books'], { queryParams: { q } });
        }
    }

    logout(): void {
        this.authService.logout();
        this.router.navigate(['/']);
    }
}
