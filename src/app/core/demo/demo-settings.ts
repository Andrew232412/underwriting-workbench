import { Service, inject, signal } from '@angular/core';
import { BROWSER_STORAGE } from '../browser/storage';

const STORAGE_KEY = 'uw.demo.simulateApiErrors';

/**
 * Demo-only switches, exposed in the avatar menu so reviewers can exercise error paths
 * (toasts, optimistic-update rollback) against the mock API.
 */
@Service()
export class DemoSettings {
  private readonly storage = inject(BROWSER_STORAGE);

  readonly simulateApiErrors = signal(this.storage.getItem(STORAGE_KEY) === 'true');

  setSimulateApiErrors(enabled: boolean): void {
    this.simulateApiErrors.set(enabled);
    this.storage.setItem(STORAGE_KEY, String(enabled));
  }
}
