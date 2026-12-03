import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { API_BASE_URL } from '../api/api-base-url';
import { BROWSER_STORAGE } from '../browser/storage';

const STORAGE_KEY = 'uw.demo.simulateApiErrors';

/**
 * Demo-only switches, exposed in the avatar menu so reviewers can exercise error paths
 * (toasts, optimistic-update rollback) against the mock API.
 */
@Service()
export class DemoSettings {
  private readonly storage = inject(BROWSER_STORAGE);
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly document = inject(DOCUMENT);

  readonly simulateApiErrors = signal(this.storage.getItem(STORAGE_KEY) === 'true');

  setSimulateApiErrors(enabled: boolean): void {
    this.simulateApiErrors.set(enabled);
    this.storage.setItem(STORAGE_KEY, String(enabled));
  }

  /**
   * Restores the mock API's seed data (the edits of earlier visitors on the shared demo), then
   * reloads the page, which drops every cached response and store. Failures are toasted by the
   * error interceptor.
   */
  resetData(): void {
    this.http.post<void>(`${this.baseUrl}/__reset`, null).subscribe(() => {
      this.document.location.reload();
    });
  }
}
