import { provideHttpClient, withInterceptors } from '@angular/common/http';
import type { EnvironmentProviders } from '@angular/core';
import { authInterceptor } from '../auth/auth.interceptor';
import { mockFaultInterceptor } from '../demo/mock-fault.interceptor';
import { errorInterceptor } from '../errors/error.interceptor';
import { retryInterceptor } from '../errors/retry.interceptor';

/**
 * HTTP pipeline, outermost first. The retry interceptor sits inside the error interceptor so a
 * toast appears only after the final attempt fails, not once per retry.
 * HttpClient uses the fetch backend by default since Angular 22.
 */
export const HTTP_INTERCEPTORS_IN_ORDER = [
  authInterceptor,
  mockFaultInterceptor,
  errorInterceptor,
  retryInterceptor,
];

export function provideApi(): EnvironmentProviders {
  return provideHttpClient(withInterceptors(HTTP_INTERCEPTORS_IN_ORDER));
}
