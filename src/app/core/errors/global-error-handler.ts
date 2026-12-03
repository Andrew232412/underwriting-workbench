import { HttpErrorResponse } from '@angular/common/http';
import { type ErrorHandler, Injectable, inject } from '@angular/core';
import { Toasts } from '../notifications/toasts';
import { AppError } from './app-error';

/**
 * Last line of defence for errors nothing else handled (uncaught exceptions, rejected promises
 * forwarded by provideBrowserGlobalErrorListeners). HTTP errors are already reported by the error
 * interceptor, so they are only logged here.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly toasts = inject(Toasts);

  handleError(error: unknown): void {
    console.error(error);
    if (error instanceof AppError || error instanceof HttpErrorResponse) return;
    this.toasts.error('Something unexpected happened. If it keeps happening, reload the page.');
  }
}
