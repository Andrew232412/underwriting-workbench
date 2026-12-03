import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { retry, throwError, timer } from 'rxjs';

export const MAX_RETRIES = 2;
const BASE_DELAY_MS = 300;

/**
 * Retries idempotent GETs on transient failures (network down, 5xx) with exponential backoff:
 * 300 ms, then 900 ms. Writes are never retried automatically: repeating a POST can duplicate data.
 */
export const retryInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'GET') return next(req);
  return next(req).pipe(
    retry({
      count: MAX_RETRIES,
      delay: (error: unknown, attempt: number) =>
        isTransient(error) ? timer(BASE_DELAY_MS * 3 ** (attempt - 1)) : throwError(() => error),
    }),
  );
};

function isTransient(error: unknown): boolean {
  if (!(error instanceof HttpErrorResponse)) return false;
  return error.status === 0 || (error.status >= 500 && error.status !== 501);
}
