import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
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

  readonly simulateApiErrors = signal(this.storage.getItem(STORAGE_KEY) === 'true');

  setSimulateApiErrors(enabled: boolean): void {
    this.simulateApiErrors.set(enabled);
    this.storage.setItem(STORAGE_KEY, String(enabled));
  }

  /** Restores the mock API's seed data (the edits of earlier visitors on the shared demo). */
  resetData(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/__reset`, null);
  }
}
