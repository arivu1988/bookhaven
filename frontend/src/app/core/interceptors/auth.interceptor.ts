import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

let refreshInFlight: Observable<string> | null = null;

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token() ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('bookhaven_token') : null);
  const authenticatedRequest = request.clone({
    withCredentials: true,
    ...(token ? { setHeaders: { Authorization: `Bearer ${token}` } } : {})
  });
  const isAuthEndpoint = /\/auth\/(login|register|refresh|logout)(?:\?|$)/.test(request.url);

  return next(authenticatedRequest).pipe(catchError((error: unknown) => {
    if (!(error instanceof HttpErrorResponse) || error.status !== 401 || isAuthEndpoint) {
      return throwError(() => error);
    }

    if (!token) {
      auth.logout();
      void router.navigate(['/sign-in'], { queryParams: { returnUrl: router.url } });
      return throwError(() => error);
    }

    if (!refreshInFlight) {
      refreshInFlight = auth.refreshAccessToken().pipe(
        finalize(() => { refreshInFlight = null; }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }

    return refreshInFlight.pipe(
      switchMap(freshToken => next(request.clone({
        withCredentials: true,
        setHeaders: { Authorization: `Bearer ${freshToken}` }
      }))),
      catchError(refreshError => {
        auth.logout();
        void router.navigate(['/sign-in'], { queryParams: { returnUrl: router.url } });
        return throwError(() => refreshError);
      })
    );
  }));
};
