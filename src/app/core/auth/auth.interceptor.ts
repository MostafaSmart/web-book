import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TokenStorageService } from './token-storage.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenStorage = inject(TokenStorageService);
  const router = inject(Router);
  const storeBase = environment.storeApiBaseUrl.replace(/\/$/, '');
  const isStoreApiRequest = req.url.startsWith(storeBase);
  const token = tokenStorage.getUserToken();

  const authReq =
    isStoreApiRequest && token
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`
          }
        })
      : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isStoreApiRequest &&
        token
      ) {
        tokenStorage.clearSession();
        void router.navigate(['/auth/login']);
      }

      return throwError(() => error);
    })
  );
};
