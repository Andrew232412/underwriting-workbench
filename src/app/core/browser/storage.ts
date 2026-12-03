import { InjectionToken } from '@angular/core';

/**
 * localStorage behind a token so services stay testable and survive environments where storage
 * is unavailable (private mode, sandboxed iframes): reads fall back to defaults, writes are no-ops.
 */
export const BROWSER_STORAGE = new InjectionToken<Pick<Storage, 'getItem' | 'setItem'>>(
  'BROWSER_STORAGE',
  { providedIn: 'root', factory: () => safeStorage() },
);

function safeStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  try {
    const probe = '__storage_probe__';
    localStorage.setItem(probe, probe);
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return { getItem: () => null, setItem: () => undefined };
  }
}
