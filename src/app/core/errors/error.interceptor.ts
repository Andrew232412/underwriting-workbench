import { HttpContextToken, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Toasts } from '../notifications/toasts';
import { toAppError } from './app-error';

/**
 * Set on requests whose failures are shown inline (form submit, async validators),
 * so the user doesn't get the same error twice.
 */
export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);

/**
 * Central error handling: maps every HTTP failure to an AppError, shows a user-friendly toast
 * (unless the request opted out) and rethrows the AppError so callers can still react.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toasts = inject(Toasts);
  return next(req).pipe(
    catchError((error: unknown) => {
      const appError = toAppError(error);
      if (!req.context.get(SKIP_ERROR_TOAST)) toasts.error(appError.userMessage);
      return throwError(() => appError);
    }),
  );
};
