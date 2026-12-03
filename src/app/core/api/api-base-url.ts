import { InjectionToken } from '@angular/core';

/**
 * Base path of the backend. Same-origin in every environment: the dev server proxies /api to the
 * mock API and Vercel rewrites /api to the serverless function.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '/api',
});

/** True for requests addressed to our API, so interceptors leave third-party calls alone. */
export function isApiRequest(url: string, baseUrl: string): boolean {
  return url === baseUrl || url.startsWith(`${baseUrl}/`);
}
