import { Injectable, signal, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { Book, parseWeightGrams } from '../models/book.model';
import {
  BackendAuthor,
  BackendBookDetail,
  BackendBooksResponse,
  BackendBookSummary,
  BackendCategory,
  BackendHeroSlide,
  BackendHeroSlidesResponse,
  BackendPublisher,
  BackendReviewsResponse
} from '../models/api.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class BookService {
  private readonly all = signal<Book[]>([]);
  readonly books = this.all.asReadonly();
  private readonly heroSlidesState = signal<BackendHeroSlide[]>([]);
  readonly heroSlides = this.heroSlidesState.asReadonly();
  private readonly heroSlidesLoadedState = signal(false);
  readonly heroSlidesLoaded = this.heroSlidesLoadedState.asReadonly();
  private readonly maxHeroSlidesState = signal(5);
  readonly maxHeroSlides = this.maxHeroSlidesState.asReadonly();

  constructor(private http: HttpClient) {
    this.refreshCatalog();
    this.refreshHeroSlides();
  }

  refreshCatalog(): void {
    this.loadBooks({ limit: 100 }).subscribe(books => {
      if (books && books.length > 0) {
        this.all.set(books);
      }
    });
  }

  getHeroSlides(): Observable<BackendHeroSlidesResponse> {
    return this.http.get<BackendHeroSlidesResponse>(`${environment.apiUrl}/hero-slides`).pipe(
      catchError(() => of({ items: [], maxSlides: 5 }))
    );
  }

  refreshHeroSlides(): void {
    this.getHeroSlides().subscribe(res => {
      const sorted = [...(res.items || [])].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
      this.heroSlidesState.set(sorted);
      this.maxHeroSlidesState.set(res.maxSlides || 5);
      this.heroSlidesLoadedState.set(true);
    });
  }

  loadBooks(params?: {
    q?: string;
    category?: string;
    subject?: string;
    language?: string;
    publisher?: string;
    author?: string;
    minPricePaise?: number;
    maxPricePaise?: number;
    inStock?: boolean;
    sort?: string;
    page?: number;
    limit?: number;
  }): Observable<Book[]> {
    return this.loadBooksPage(params).pipe(map(res => res.items));
  }

  loadBooksPage(params?: {
    q?: string;
    category?: string;
    subject?: string;
    language?: string;
    publisher?: string;
    author?: string;
    minPricePaise?: number;
    maxPricePaise?: number;
    inStock?: boolean;
    sort?: string;
    page?: number;
    limit?: number;
  }): Observable<{ items: Book[]; pagination: BackendBooksResponse['pagination'] }> {
    let httpParams = new HttpParams();
    if (params?.q?.trim()) httpParams = httpParams.set('q', params.q.trim());
    if (params?.category && params.category !== 'All') httpParams = httpParams.set('category', params.category);
    if (params?.subject && params.subject !== 'All') httpParams = httpParams.set('subject', params.subject);
    if (params?.language && params.language !== 'All') {
      const code = params.language.toLowerCase().startsWith('ta') ? 'ta' : params.language.toLowerCase().startsWith('en') ? 'en' : params.language.toLowerCase();
      httpParams = httpParams.set('language', code);
    }
    if (params?.publisher) httpParams = httpParams.set('publisher', params.publisher);
    if (params?.author) httpParams = httpParams.set('author', params.author);
    if (params?.minPricePaise !== undefined) httpParams = httpParams.set('minPrice', String(params.minPricePaise));
    if (params?.maxPricePaise !== undefined) httpParams = httpParams.set('maxPrice', String(params.maxPricePaise));
    if (params?.inStock) httpParams = httpParams.set('inStock', 'true');
    if (params?.sort) {
      const sortMap: Record<string, string> = {
        'price-low': 'price_asc',
        'price-high': 'price_desc',
        'price_asc': 'price_asc',
        'price_desc': 'price_desc',
        'newest': 'newest',
        'title': 'title'
      };
      if (sortMap[params.sort]) httpParams = httpParams.set('sort', sortMap[params.sort]);
    }
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.limit) httpParams = httpParams.set('limit', String(params.limit));

    return this.http.get<BackendBooksResponse>(`${environment.apiUrl}/books`, { params: httpParams }).pipe(
      map(res => ({ items: (res.items || []).map(item => this.mapSummaryToBook(item)), pagination: res.pagination })),
      tap(res => {
        if (!params?.q && (!params?.category || params.category === 'All') && (!params?.language || params.language === 'All')) {
          if (params?.page === 1 || !params?.page) this.all.set(res.items);
        }
      }),
      catchError(() => of({ items: [], pagination: { page: params?.page || 1, limit: params?.limit || 24, total: 0, pages: 0 } }))
    );
  }

  getBookBySlug(slug: string): Observable<Book | undefined> {
    return this.http.get<BackendBookDetail>(`${environment.apiUrl}/books/${slug}`).pipe(
      map(detail => this.mapDetailToBook(detail)),
      catchError(() => of(undefined))
    );
  }

  getCategories(): Observable<BackendCategory[]> {
    return this.http.get<{ items: BackendCategory[] }>(`${environment.apiUrl}/categories`).pipe(
      map(res => res.items || []),
      catchError(() => of([]))
    );
  }

  getBookLanguages(): Observable<string[]> {
    return this.http.get<{ languages: string[] }>(`${environment.apiUrl}/book-facets`).pipe(
      map(res => (res.languages || []).map(code => this.languageLabel(code))),
      catchError(() => of([]))
    );
  }

  getPublishers(): Observable<BackendPublisher[]> {
    return this.http.get<{ items: BackendPublisher[] }>(`${environment.apiUrl}/publishers`).pipe(
      map(res => res.items || []),
      catchError(() => of([]))
    );
  }

  getPublisherBySlug(slug: string): Observable<BackendPublisher | null> {
    return this.http.get<BackendPublisher>(`${environment.apiUrl}/publishers/${slug}`).pipe(
      catchError(() => of(null))
    );
  }

  getPublisherBooks(slug: string, page = 1, limit = 24): Observable<Book[]> {
    const params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    return this.http.get<{ publisher: any; items: BackendBookSummary[] }>(`${environment.apiUrl}/publishers/${slug}/books`, { params }).pipe(
      map(res => (res.items || []).map(b => this.mapSummaryToBook(b))),
      catchError(() => of([]))
    );
  }

  getAuthors(): Observable<BackendAuthor[]> {
    return this.http.get<{ items: BackendAuthor[] }>(`${environment.apiUrl}/authors`).pipe(
      map(res => res.items || []),
      catchError(() => of([]))
    );
  }

  getAuthorBySlug(slug: string): Observable<BackendAuthor | null> {
    return this.http.get<BackendAuthor & { books?: BackendBookSummary[] }>(`${environment.apiUrl}/authors/${slug}`).pipe(
      catchError(() => of(null))
    );
  }

  getReviews(bookId: number): Observable<BackendReviewsResponse> {
    return this.http.get<BackendReviewsResponse>(`${environment.apiUrl}/books/${bookId}/reviews`).pipe(
      catchError(() => of({ summary: { averageRating: 0, reviewCount: 0 }, items: [] }))
    );
  }

  submitReview(bookId: number, rating: number, title?: string, body?: string): Observable<{ id: number; status: string; message?: string }> {
    return this.http.post<{ id: number; status: string; message?: string }>(`${environment.apiUrl}/books/${bookId}/reviews`, {
      rating,
      title: title?.trim(),
      body: body?.trim()
    });
  }

  updateStock(id: number, delta: number) {
    this.all.update(list => list.map(b => {
      if (b.id === id) {
        return { ...b, stock: Math.max(0, b.stock + delta) };
      }
      return b;
    }));
  }

  getBySlug(slug: string): Book | undefined {
    return this.all().find(b => b.slug === slug);
  }

  private mapSummaryToBook(s: BackendBookSummary): Book {
    const isTa = s.languageCode?.toLowerCase() === 'ta';
    const people = s.authors || [];
    const authorName = people.find(person => person.authorRole === 'author')?.name || people[0]?.name || '';
    const translatorName = s.translatedBy || people.filter(person => person.authorRole === 'translator').map(person => person.name).join(', ');
    const categoryName = s.categories?.find(category => category.parentId === null)?.name || s.categories?.[0]?.name || '';
    const subjectName = s.categories?.find(category => category.parentId !== null)?.name || '';
    return {
      id: Number(s.id),
      slug: s.slug,
      title: s.title,
      titleTamil: s.subtitle || (isTa ? s.title : undefined),
      author: authorName,
      translator: translatorName || undefined,
      publisher: s.publisherName || '',
      language: this.languageLabel(s.languageCode),
      category: categoryName,
      subject: subjectName || undefined,
      price: Math.round(Number(s.pricePaise || 0) / 100),
      mrp: s.mrpPaise ? Math.round(Number(s.mrpPaise) / 100) : Math.round(Number(s.pricePaise || 0) / 100),
      rating: 0,
      reviews: 0,
      stock: Number(s.availableQuantity ?? 0),
      badge: Number(s.availableQuantity ?? 0) === 0 ? 'Out of Stock' : undefined,
      cover: s.coverImageUrl || '',
      description: s.subtitle || '',
      isbn: s.isbn13 || '',
      pages: s.pageCount || 0,
      year: Number(s.publicationYear || (s.publicationDate ? new Date(s.publicationDate).getFullYear() : 0)),
      format: s.format === 'hardcover' ? 'hardcover' : 'paperback',
      weight: s.weight || (s.weightGrams ? `${s.weightGrams}g` : ''),
      weightGrams: s.weightGrams || parseWeightGrams(s.weight) || 0
    };
  }

  private mapDetailToBook(d: BackendBookDetail): Book {
    const isTa = d.languageCode?.toLowerCase() === 'ta';
    const authorName = d.authors?.find(person => person.authorRole === 'author')?.name || d.authors?.[0]?.name || '';
    const translatorName = d.translatedBy || d.authors?.filter(person => person.authorRole === 'translator').map(person => person.name).join(', ');
    const categoryName = d.categories?.find(category => category.parentId === null)?.name || d.categories?.[0]?.name || '';
    const subjectName = d.categories?.find(category => category.parentId !== null)?.name || '';
    return {
      id: Number(d.id),
      slug: d.slug,
      title: d.title,
      titleTamil: d.subtitle || (isTa ? d.title : undefined),
      author: authorName,
      translator: translatorName || undefined,
      authorBio: authorName ? `Works by ${authorName}.` : undefined,
      publisher: d.publisherName || '',
      language: this.languageLabel(d.languageCode),
      category: categoryName,
      subject: subjectName || undefined,
      price: Math.round(Number(d.pricePaise || 0) / 100),
      mrp: d.mrpPaise ? Math.round(Number(d.mrpPaise) / 100) : Math.round(Number(d.pricePaise || 0) / 100),
      rating: 0,
      reviews: 0,
      stock: Number(d.availableQuantity ?? 0),
      badge: Number(d.availableQuantity ?? 0) === 0 ? 'Out of Stock' : undefined,
      cover: d.coverImageUrl || '',
      description: d.description || d.subtitle || '',
      isbn: d.isbn13 || '',
      pages: d.pageCount || 0,
      year: Number(d.publicationYear || (d.publicationDate ? new Date(d.publicationDate).getFullYear() : 0)),
      format: d.format === 'hardcover' ? 'hardcover' : 'paperback',
      edition: d.edition || undefined,
      weight: d.weight || (d.weightGrams ? `${d.weightGrams}g` : ''),
      weightGrams: d.weightGrams || parseWeightGrams(d.weight) || 0
    };
  }

  private languageLabel(languageCode: string | null | undefined): string {
    const code = languageCode?.toLowerCase() || '';
    const labels: Record<string, string> = {
      ta: 'Tamil', en: 'English', ml: 'Malayalam', hi: 'Hindi', sa: 'Sanskrit',
      te: 'Telugu', kn: 'Kannada', bn: 'Bengali', mr: 'Marathi', ur: 'Urdu'
    };
    return labels[code] || code.toUpperCase();
  }
}
