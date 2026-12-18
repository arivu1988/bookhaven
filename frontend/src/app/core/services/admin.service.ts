import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BackendAdminDashboard,
  BackendAuditLog,
  BackendBookSummary,
  BackendCoupon,
  BackendHeroSlide,
  BackendHeroSlidesResponse,
  BackendOrder,
  BackendAuthor,
  BackendCategory,
  BackendPublisher,
  HeroSlidePayload
} from '../models/api.model';

@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private http: HttpClient) {}

  getDashboard(): Observable<BackendAdminDashboard> {
    return this.http.get<BackendAdminDashboard>(`${environment.apiUrl}/admin/dashboard`);
  }

  getAuditLogs(limit = 100): Observable<{ items: BackendAuditLog[] }> {
    const params = new HttpParams().set('limit', String(limit));
    return this.http.get<{ items: BackendAuditLog[] }>(`${environment.apiUrl}/admin/audit-logs`, { params });
  }

  getBooks(page = 1, limit = 50, q = ''): Observable<{ items: any[]; pagination: { page: number; limit: number; total?: number; pages?: number } }> {
    const params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    const searchParams = q.trim() ? params.set('q', q.trim()) : params;
    return this.http.get<{ items: any[]; pagination: { page: number; limit: number; total?: number; pages?: number } }>(`${environment.apiUrl}/admin/books`, { params: searchParams });
  }

  getCustomers(page = 1, limit = 50, q = ''): Observable<{ items: any[]; pagination: { page: number; limit: number; total?: number; pages?: number } }> {
    let params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    if (q.trim()) params = params.set('q', q.trim());
    return this.http.get<{ items: any[]; pagination: { page: number; limit: number; total?: number; pages?: number } }>(`${environment.apiUrl}/admin/customers`, { params });
  }

  getAuthors(): Observable<{ items: BackendAuthor[] }> {
    return this.http.get<{ items: BackendAuthor[] }>(`${environment.apiUrl}/admin/authors`);
  }

  getCategories(): Observable<{ items: BackendCategory[] }> {
    return this.http.get<{ items: BackendCategory[] }>(`${environment.apiUrl}/admin/categories`);
  }

  getPublishers(): Observable<{ items: BackendPublisher[] }> {
    return this.http.get<{ items: BackendPublisher[] }>(`${environment.apiUrl}/admin/publishers`);
  }

  uploadBookCover(file: File) {
    return this.http.post<{ filename: string }>(`${environment.apiUrl}/admin/book-covers`, file);
  }

  createBook(book: {
    publisherId: number;
    title: string;
    subtitle?: string | null;
    slug: string;
    description?: string | null;
    isbn13?: string | null;
    languageCode: string;
    format: 'paperback' | 'hardcover';
    edition?: string | null;
    pageCount?: number | null;
    publicationDate?: string | null;
    publicationYear?: number | null;
    coverImageUrl?: string | null;
    pricePaise: number;
    mrpPaise?: number | null;
    stockQuantity: number;
    status: 'draft' | 'active' | 'archived';
    authorIds: number[];
    translatorIds: number[];
    categoryIds: number[];
  }): Observable<{ id: number; slug: string; status: string; message?: string }> {
    return this.http.post<{ id: number; slug: string; status: string; message?: string }>(`${environment.apiUrl}/admin/books`, book);
  }

  updateBook(id: number, book: any): Observable<{ id: number; message: string }> {
    return this.http.patch<{ id: number; message: string }>(`${environment.apiUrl}/admin/books/${id}`, book);
  }

  updateInventory(id: number, quantityOnHand: number): Observable<{ bookId: number; quantityOnHand: number; message?: string }> {
    return this.http.put<{ bookId: number; quantityOnHand: number; message?: string }>(`${environment.apiUrl}/admin/books/${id}/inventory`, {
      quantityOnHand
    });
  }

  importBooksCsv(csvText: string): Observable<{ imported: number }> {
    const headers = new HttpHeaders({ 'Content-Type': 'text/csv' });
    return this.http.post<{ imported: number }>(`${environment.apiUrl}/admin/books/import`, csvText, { headers });
  }

  createPublisher(publisher: {
    name: string;
    slug: string;
    description?: string | null;
    logoUrl?: string | null;
    websiteUrl?: string | null;
  }): Observable<{ id: number; slug: string }> {
    return this.http.post<{ id: number; slug: string }>(`${environment.apiUrl}/admin/publishers`, publisher);
  }

  updatePublisher(id: number, publisher: any): Observable<{ id: number; message: string }> {
    return this.http.patch<{ id: number; message: string }>(`${environment.apiUrl}/admin/publishers/${id}`, publisher);
  }

  deletePublisher(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/admin/publishers/${id}`);
  }

  createAuthor(author: {
    name: string;
    slug: string;
    biography?: string | null;
  }): Observable<{ id: number; slug: string }> {
    return this.http.post<{ id: number; slug: string }>(`${environment.apiUrl}/admin/authors`, author);
  }

  updateAuthor(id: number, author: any): Observable<{ id: number; message: string }> {
    return this.http.patch<{ id: number; message: string }>(`${environment.apiUrl}/admin/authors/${id}`, author);
  }

  deleteAuthor(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/admin/authors/${id}`);
  }

  createCategory(category: {
    parentId?: number | null;
    name: string;
    slug: string;
    description?: string | null;
    sortOrder: number;
  }): Observable<{ id: number; slug: string }> {
    return this.http.post<{ id: number; slug: string }>(`${environment.apiUrl}/admin/categories`, category);
  }

  updateCategory(id: number, category: any): Observable<{ id: number; message: string }> {
    return this.http.patch<{ id: number; message: string }>(`${environment.apiUrl}/admin/categories/${id}`, category);
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/admin/categories/${id}`);
  }

  getCoupons(): Observable<{ items: BackendCoupon[] }> {
    return this.http.get<{ items: BackendCoupon[] }>(`${environment.apiUrl}/admin/coupons`);
  }

  createCoupon(coupon: {
    code: string;
    discountType: 'fixed' | 'percent';
    discountValue: number;
    minimumOrderPaise: number;
    maximumDiscountPaise?: number | null;
    startsAt?: string | null;
    endsAt?: string | null;
    usageLimit?: number | null;
  }): Observable<{ id: number; code: string; message?: string }> {
    return this.http.post<{ id: number; code: string; message?: string }>(`${environment.apiUrl}/admin/coupons`, coupon);
  }

  toggleCouponStatus(id: number, isActive: boolean): Observable<{ id: number; isActive: boolean; message?: string }> {
    return this.http.patch<{ id: number; isActive: boolean; message?: string }>(`${environment.apiUrl}/admin/coupons/${id}/status`, { isActive });
  }

  getOrders(status?: string): Observable<{ items: BackendOrder[] }> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<{ items: BackendOrder[] }>(`${environment.apiUrl}/admin/orders`, { params });
  }

  getOrderDetails(id: number): Observable<BackendOrder> {
    return this.http.get<BackendOrder>(`${environment.apiUrl}/admin/orders/${id}`);
  }

  updateOrderStatus(id: number, payload: {
    status: 'processing' | 'shipped' | 'delivered' | 'cancelled';
    carrier?: string;
    trackingNumber?: string;
    trackingUrl?: string;
  }): Observable<{ id: number; status: string; message?: string }> {
    return this.http.patch<{ id: number; status: string; message?: string }>(`${environment.apiUrl}/admin/orders/${id}/status`, payload);
  }

  getPendingReviews(): Observable<{ items: any[] }> {
    return this.http.get<{ items: any[] }>(`${environment.apiUrl}/admin/reviews/pending`);
  }

  moderateReview(id: number, status: 'approved' | 'rejected'): Observable<{ id: number; status: string; message?: string }> {
    return this.http.patch<{ id: number; status: string; message?: string }>(`${environment.apiUrl}/admin/reviews/${id}`, { status });
  }

  getHeroSlides(): Observable<BackendHeroSlidesResponse> {
    return this.http.get<BackendHeroSlidesResponse>(`${environment.apiUrl}/admin/hero-slides`);
  }

  createHeroSlide(payload: HeroSlidePayload): Observable<{ item: BackendHeroSlide; maxSlides: number; message?: string }> {
    return this.http.post<{ item: BackendHeroSlide; maxSlides: number; message?: string }>(`${environment.apiUrl}/admin/hero-slides`, payload);
  }

  updateHeroSlide(id: number, payload: HeroSlidePayload): Observable<{ item: BackendHeroSlide; maxSlides: number; message?: string }> {
    return this.http.put<{ item: BackendHeroSlide; maxSlides: number; message?: string }>(`${environment.apiUrl}/admin/hero-slides/${id}`, payload);
  }

  deleteHeroSlide(id: number): Observable<{ id: number; maxSlides: number; message?: string }> {
    return this.http.delete<{ id: number; maxSlides: number; message?: string }>(`${environment.apiUrl}/admin/hero-slides/${id}`);
  }
}
