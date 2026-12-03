import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL, isApiRequest } from '../api/api-base-url';
import { Session } from './session';

/** Attaches the mock bearer token to API requests only. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isApiRequest(req.url, inject(API_BASE_URL))) return next(req);
  const token = inject(Session).token();
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
