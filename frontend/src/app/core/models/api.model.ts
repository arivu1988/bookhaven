export interface ApiUser {
  id: number;
  fullName: string;
  email: string | null;
  phone?: string | null;
  role: 'customer' | 'admin';
}

export interface AuthResponse {
  message?: string;
  user: ApiUser;
  accessToken: string;
}

export interface BackendBookSummary {
  id: number;
  title: string;
  subtitle: string | null;
  slug: string;
  isbn13: string | null;
  languageCode: string;
  format: string;
  edition: string | null;
  pageCount: number | null;
  publicationDate?: string | null;
  publicationYear?: number | null;
  translatedBy?: string | null;
  coverImageUrl: string | null;
  pricePaise: number;
  mrpPaise: number | null;
  publisherId: number | null;
  publisherName: string | null;
  publisherSlug: string | null;
  availableQuantity: number;
  authors?: Array<{ id: number | string; name: string; slug: string; authorRole: string }>;
  categories?: Array<{ id: number | string; name: string; slug: string; parentId?: number | null }>;
  weight?: string | null;
  weightGrams?: number | null;
}

export interface BackendBookDetail extends BackendBookSummary {
  description: string | null;
  publicationDate: string | null;
  authors: Array<{
    id: string | number;
    name: string;
    slug: string;
    authorRole: string;
  }>;
  categories: Array<{
    id: string | number;
    name: string;
    slug: string;
    parentId?: number | null;
  }>;
}

export interface BackendPagination {
  page: number;
  limit: number;
  total?: number;
  pages?: number;
}

export interface BackendBooksResponse {
  items: BackendBookSummary[];
  pagination: BackendPagination;
}

export interface BackendPublisher {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  websiteUrl?: string | null;
  status?: 'active' | 'inactive';
  bookCount?: number;
}

export interface BackendAuthor {
  id: number;
  name: string;
  slug: string;
  biography: string | null;
  bookCount?: number;
  books?: BackendBookSummary[];
}

export interface BackendCategory {
  id: number;
  parentId: number | null;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive?: boolean;
}

export interface BackendReview {
  id?: number;
  rating: number;
  title: string | null;
  body: string | null;
  createdAt: string;
  reviewerName: string;
}

export interface BackendReviewsResponse {
  summary: {
    averageRating: number | null;
    reviewCount: number;
  };
  items: BackendReview[];
}

export interface BackendCartItem {
  bookId: number;
  quantity: number;
  title: string;
  slug: string;
  coverImageUrl: string | null;
  pricePaise: number;
  mrpPaise: number | null;
  availableQuantity: number;
  weight?: string | null;
  weightGrams?: number | null;
}

export interface BackendCartResponse {
  items: BackendCartItem[];
  subtotalPaise: number;
}

export interface BackendAddress {
  id: number;
  message?: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  locality?: string | null;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  isDefault: boolean;
}

export interface BackendOrderItem {
  title: string;
  isbn13: string | null;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface BackendShipment {
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  status: string;
  shippedAt: string | null;
  deliveredAt: string | null;
}

export interface BackendOrder {
  id: number;
  orderNumber: string;
  userId?: number;
  customerName?: string;
  customerEmail?: string;
  status: string;
  currency: string;
  subtotalPaise?: number;
  shippingPaise?: number;
  discountPaise?: number;
  taxPaise?: number;
  totalPaise: number;
  recipientName?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string | null;
  locality?: string | null;
  city?: string;
  state?: string;
  postalCode?: string;
  countryCode?: string;
  placedAt?: string | null;
  createdAt: string;
  items?: BackendOrderItem[];
  shipments?: BackendShipment[];
}

export interface BackendCheckoutResponse {
  message?: string;
  order: {
    id: number;
    orderNumber: string;
    status: string;
    currency: string;
    subtotalPaise: number;
    shippingPaise: number;
    discountPaise: number;
    taxPaise: number;
    totalPaise: number;
  };
  payment: {
    provider: string;
    status: string;
  };
}

export interface BackendCoupon {
  id: number;
  code: string;
  discountType: 'fixed' | 'percent';
  discountValue: number;
  minimumOrderPaise: number;
  maximumDiscountPaise: number | null;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
}

export interface BackendAdminDashboard {
  totalOrders: string;
  pendingOrders: string;
  activeBooks: string;
  lowStockBooks: string;
  paidSalesPaise: string;
}

export interface BackendAuditLog {
  id: number;
  actorUserId: number;
  method: string;
  path: string;
  responseStatus: number;
  createdAt: string;
}

export type HeroTheme = 'chola' | 'world' | 'kids';

export interface BackendHeroSlide {
  id: number;
  bookId: number;
  heading: string;
  subheading: string | null;
  description: string | null;
  ctaLabel: string;
  theme: HeroTheme;
  sortOrder: number;
  bookTitle: string;
  bookSubtitle: string | null;
  bookSlug: string;
  bookDescription: string | null;
  bookCoverImageUrl: string | null;
  bookPricePaise: number;
  bookMrpPaise: number | null;
  bookLanguageCode: string;
  bookFormat: string;
  bookEdition: string | null;
  bookAuthor: string | null;
  bookPublisher: string | null;
  availableQuantity: number;
}

export interface BackendHeroSlidesResponse {
  items: BackendHeroSlide[];
  maxSlides: number;
}

export interface HeroSlidePayload {
  bookId: number;
  heading: string;
  subheading?: string | null;
  description?: string | null;
  ctaLabel?: string;
  theme: HeroTheme;
  sortOrder?: number;
}
