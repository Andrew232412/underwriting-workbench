import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL, isApiRequest } from '../api/api-base-url';
import { DemoSettings } from './demo-settings';

/**
 * When "Simulate API errors" is on, asks the mock API to fail every write
 * (`X-Mock-Fail: writes`, see docs/wiki/mock-api.md). Reads keep working.
 */
export const mockFaultInterceptor: HttpInterceptorFn = (req, next) => {
  if (!inject(DemoSettings).simulateApiErrors() || !isApiRequest(req.url, inject(API_BASE_URL))) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { 'X-Mock-Fail': 'writes' } }));
};
