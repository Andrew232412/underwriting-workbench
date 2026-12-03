import { Service } from '@angular/core';
import {
  type Observable,
  Subject,
  catchError,
  filter,
  shareReplay,
  startWith,
  switchMap,
  throwError,
} from 'rxjs';

interface Entry {
  readonly expiresAt: number;
  readonly value$: Observable<unknown>;
}

export const DEFAULT_TTL_MS = 60_000;

/**
 * Request cache and de-duplication for reference data (work-queue counts, goals, news, the account
 * that the title and data resolvers both load). Concurrent and repeated subscribers within the TTL
 * share one HTTP request through shareReplay. Failures are never cached, so the next call retries.
 * Mutations call `invalidate(prefix)` for the keys they make stale; readers that use `watch()`
 * then refetch on their own, without knowing who changed the data.
 */
@Service()
export class ApiCache {
  private readonly entries = new Map<string, Entry>();
  private readonly invalidated = new Subject<string>();

  get<T>(key: string, request: () => Observable<T>, ttlMs = DEFAULT_TTL_MS): Observable<T> {
    const now = Date.now();
    const hit = this.entries.get(key);
    if (hit && hit.expiresAt > now) return hit.value$ as Observable<T>;

    const value$: Observable<T> = request().pipe(
      catchError((error: unknown) => {
        // Only this entry: a newer one may have replaced it after the TTL ran out.
        if (this.entries.get(key)?.value$ === value$) this.entries.delete(key);
        return throwError(() => error);
      }),
      // refCount: false keeps the cached value after the HTTP request completes and its
      // subscribers leave; shareReplay resets on error, so a failed entry is never replayed.
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.entries.set(key, { expiresAt: now + ttlMs, value$ });
    return value$;
  }

  /**
   * `get()` that emits again after every `invalidate()` matching the key. For data that several
   * places show and a mutation changes: the open-task count in the header and the queue tabs.
   */
  watch<T>(key: string, request: () => Observable<T>, ttlMs = DEFAULT_TTL_MS): Observable<T> {
    return this.invalidated.pipe(
      filter((prefix) => key.startsWith(prefix)),
      startWith(null),
      switchMap(() => this.get(key, request, ttlMs)),
    );
  }

  /** Drops every entry whose key starts with `prefix`, e.g. `invalidate('/accounts/103')`. */
  invalidate(prefix: string): void {
    for (const key of this.entries.keys()) {
      if (key.startsWith(prefix)) this.entries.delete(key);
    }
    this.invalidated.next(prefix);
  }
}
