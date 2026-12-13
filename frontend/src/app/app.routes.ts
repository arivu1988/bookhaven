import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { CatalogComponent } from './features/catalog/catalog.component';
import { BookDetailsComponent } from './features/book-details/book-details.component';
import { CartComponent } from './features/cart/cart.component';
import { CheckoutComponent } from './features/checkout/checkout.component';
import { AuthComponent } from './features/auth/auth.component';
import { AccountComponent } from './features/account/account.component';
import { WishlistComponent } from './features/account/wishlist.component';
import { DiscoveryComponent } from './features/discovery/discovery.component';
import { ProfileDetailComponent } from './features/discovery/profile-detail.component';
import { ArticlesComponent } from './features/editorial/articles.component';
import { EventsComponent } from './features/events/events.component';
import { StaticPageComponent } from './features/static/static-page.component';
import { GiftCardsComponent } from './features/gifting/gift-cards.component';
import { AdminDashboardComponent } from './admin/dashboard/admin-dashboard.component';
import { AdminListComponent } from './admin/dashboard/admin-list.component';
import { AdminMastersComponent } from './admin/dashboard/admin-masters.component';
import { NotFoundComponent } from './features/not-found/not-found.component';
import { adminGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'Raga Books — Stories worth keeping' },
  { path: 'books', component: CatalogComponent, title: 'Books | Raga Books' },
  { path: 'search', component: CatalogComponent, title: 'Search books | Raga Books' },
  { path: 'books/:slug', component: BookDetailsComponent, title: 'Book details | Raga Books' },
  // Clean alias redirect (FE-27 step 4)
  { path: 'book/:slug', redirectTo: 'books/:slug', pathMatch: 'full' },
  { path: 'cart', component: CartComponent, title: 'Shopping bag | Raga Books' },
  { path: 'checkout', component: CheckoutComponent, title: 'Checkout | Raga Books' },
  { path: 'sign-in', component: AuthComponent, title: 'Sign in | Raga Books' },
  { path: 'account', component: AccountComponent, title: 'My account | Raga Books' },
  { path: 'account/orders', component: AccountComponent, title: 'My orders | Raga Books' },
  { path: 'account/profile', component: AccountComponent, title: 'Profile | Raga Books' },
  { path: 'wishlist', component: WishlistComponent, title: 'Wishlist | Raga Books' },
  { path: 'authors', component: DiscoveryComponent, data: { kind: 'Authors' }, title: 'Authors | Raga Books' },
  { path: 'authors/:slug', component: ProfileDetailComponent, title: 'Author Profile | Raga Books' },
  { path: 'publishers', component: DiscoveryComponent, data: { kind: 'Publishers' }, title: 'Publishers | Raga Books' },
  { path: 'publishers/:slug', component: ProfileDetailComponent, title: 'Publisher Profile | Raga Books' },
  { path: 'articles', component: ArticlesComponent, title: 'Book Reviews & Articles | Raga Books' },
  { path: 'articles/:slug', component: ArticlesComponent, title: 'Article | Raga Books' },
  { path: 'events', component: EventsComponent, title: 'Events & Community | Raga Books' },
  { path: 'offers', component: StaticPageComponent, title: 'Offers, Combos & Deals | Raga Books' },
  { path: 'gift-cards', component: GiftCardsComponent, title: 'Literary Gift Cards | Raga Books' },
  { path: 'refer', redirectTo: 'account' },
  
  // Documentary and static policy pages (FE-25)
  { path: 'about', component: StaticPageComponent, title: 'About Raga Books | Tamil & World Literature' },
  { path: 'contact', component: StaticPageComponent, title: 'Contact Us & Store Location | Raga Books' },
  { path: 'delivery', component: StaticPageComponent, title: 'Shipping & Delivery Policy | Raga Books' },
  { path: 'shipping', component: StaticPageComponent, title: 'Shipping Policy | Raga Books' },
  { path: 'returns', component: StaticPageComponent, title: 'Returns & Refunds | Raga Books' },
  { path: 'international-shipping', component: StaticPageComponent, title: 'International Shipping & Diaspora Care | Raga Books' },
  { path: 'faq', component: StaticPageComponent, title: 'Frequently Asked Questions | Raga Books' },
  { path: 'privacy', component: StaticPageComponent, title: 'Privacy Policy | Raga Books' },
  { path: 'terms', component: StaticPageComponent, title: 'Terms & Conditions of Sale | Raga Books' },
  { path: 'sitemap', component: StaticPageComponent, title: 'Storefront Sitemap & Category Index | Raga Books' },
  { path: 'brands', component: StaticPageComponent, title: 'Heritage Publishing Brands | Raga Books' },

  // Role-gated Admin Console UI (FE-28)
  { path: 'admin', component: AdminDashboardComponent, canActivate: [adminGuard], title: 'Admin Console | Raga Books' },
  { path: 'admin/books', component: AdminListComponent, canActivate: [adminGuard], data: { title: 'Books' }, title: 'Manage Books | Raga Books' },
  { path: 'admin/orders', component: AdminListComponent, canActivate: [adminGuard], data: { title: 'Orders' }, title: 'Manage Orders | Raga Books' },
  { path: 'admin/inventory', component: AdminListComponent, canActivate: [adminGuard], data: { title: 'Inventory' }, title: 'Inventory | Raga Books' },
  { path: 'admin/customers', component: AdminListComponent, canActivate: [adminGuard], data: { title: 'Customers' }, title: 'Customers | Raga Books' },
  { path: 'admin/catalog-masters', component: AdminMastersComponent, canActivate: [adminGuard], title: 'Book Master Details | Raga Books' },

  // 404 Page Not Found with Search Box (FE-01 step 9)
  { path: '404', component: NotFoundComponent, title: 'Page Not Found | Raga Books' },
  { path: '**', component: NotFoundComponent }
];
