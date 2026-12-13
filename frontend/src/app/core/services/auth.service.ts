import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiUser, AuthResponse } from '../models/api.model';

export type StaffRole = 'ADMIN' | 'CATALOGUE' | 'SUPPORT' | 'MARKETING' | 'CUSTOMER';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'bookhaven_token';
  private readonly userKey = 'bookhaven_user';
  private readonly roleKey = 'bh_staff_role';

  readonly token = signal<string | null>(this.getStoredToken());
  readonly currentUser = signal<ApiUser | null>(this.getStoredUser());
  readonly currentRole = signal<StaffRole>(this.getStoredRole());
  readonly isAdmin = signal<boolean>(this.currentRole() === 'ADMIN');

  constructor(private http: HttpClient) {
    if (this.token()) {
      this.fetchMe().subscribe();
    }
  }

  private getStoredToken(): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(this.tokenKey);
  }

  private getStoredUser(): ApiUser | null {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(this.userKey);
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private getStoredRole(): StaffRole {
    if (typeof localStorage === 'undefined') return 'CUSTOMER';
    const stored = localStorage.getItem(this.roleKey) as StaffRole | null;
    if (stored) return stored;
    const user = this.getStoredUser();
    return user?.role === 'admin' ? 'ADMIN' : 'CUSTOMER';
  }

  setRole(role: StaffRole) {
    this.currentRole.set(role);
    this.isAdmin.set(role === 'ADMIN');
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.roleKey, role);
    }
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, {
      email: email.trim().toLowerCase(),
      password
    }, { withCredentials: true }).pipe(
      tap(res => this.handleAuthSuccess(res))
    );
  }

  register(fullName: string, email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/register`, {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password
    }, { withCredentials: true }).pipe(
      tap(res => this.handleAuthSuccess(res))
    );
  }

  fetchMe(): Observable<ApiUser | null> {
    return this.http.get<ApiUser>(`${environment.apiUrl}/auth/me`).pipe(
      tap(user => {
        this.currentUser.set(user);
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(this.userKey, JSON.stringify(user));
        }
        if (user.role === 'admin') {
          this.setRole('ADMIN');
        }
      }),
      catchError(() => {
        // Token may be invalid/expired
        return of(null);
      })
    );
  }

  refreshAccessToken(): Observable<string> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/refresh`, {}, { withCredentials: true }).pipe(
      tap(res => this.handleAuthSuccess(res)),
      map(res => res.accessToken),
      catchError(error => {
        this.clearLocalSession();
        return throwError(() => error);
      })
    );
  }

  setSession(token: string, role: StaffRole = 'CUSTOMER', user?: ApiUser) {
    this.token.set(token);
    this.setRole(role);
    if (user) {
      this.currentUser.set(user);
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.tokenKey, token);
      if (user) {
        localStorage.setItem(this.userKey, JSON.stringify(user));
      }
    }
  }

  logout() {
    this.http.post<void>(`${environment.apiUrl}/auth/logout`, {}, { withCredentials: true }).pipe(catchError(() => of(undefined))).subscribe();
    this.clearLocalSession();
  }

  private clearLocalSession() {
    this.token.set(null);
    this.currentUser.set(null);
    this.isAdmin.set(false);
    this.currentRole.set('CUSTOMER');
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.userKey);
      localStorage.removeItem(this.roleKey);
    }
  }

  private handleAuthSuccess(res: AuthResponse) {
    const role: StaffRole = res.user.role === 'admin' ? 'ADMIN' : 'CUSTOMER';
    this.setSession(res.accessToken, role, res.user);
  }
}
