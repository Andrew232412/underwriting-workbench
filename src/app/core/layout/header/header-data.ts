import { HttpClient } from '@angular/common/http';
import { Service, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type Observable, catchError, map, of } from 'rxjs';
import { API_BASE_URL } from '../../api/api-base-url';
import { ApiCache } from '../../api/api-cache';
import { CACHE_KEYS } from '../../api/cache-keys';

interface ProfileDto {
  firstName: string;
  lastName: string;
  title: string;
}

interface WorkQueueCountsDto {
  assigned: number;
  pendingReview: number;
  referrals: number;
}

export interface CurrentUser {
  readonly firstName: string;
  readonly fullName: string;
  readonly title: string;
}

/** undefined while loading, null when the request failed (the error interceptor already toasted). */
type Loadable<T> = T | null | undefined;

/**
 * Data for the greeting in the header. Loaded once per session; the header degrades to a plain
 * "Welcome" if either request fails.
 */
@Service()
export class HeaderData {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly cache = inject(ApiCache);

  readonly user = toSignal<Loadable<CurrentUser>>(
    this.load(
      this.http.get<ProfileDto>(`${this.baseUrl}/profile`).pipe(
        map((p) => ({
          firstName: p.firstName,
          fullName: `${p.firstName} ${p.lastName}`,
          title: p.title,
        })),
      ),
    ),
  );

  /**
   * Open items in "Assigned to me", the same number as that tab's badge. Shared through ApiCache
   * with the badges (one request for both) and refreshed when a work item's status changes.
   */
  readonly openTasks = toSignal<Loadable<number>>(
    this.load(
      this.cache
        .watch(CACHE_KEYS.workQueueCounts, () =>
          this.http.get<WorkQueueCountsDto>(`${this.baseUrl}/work-queue/counts`),
        )
        .pipe(map((counts) => counts.assigned)),
    ),
  );

  readonly loading = computed(() => this.user() === undefined || this.openTasks() === undefined);

  private load<T>(source: Observable<T>): Observable<T | null> {
    return source.pipe(catchError(() => of(null)));
  }
}
