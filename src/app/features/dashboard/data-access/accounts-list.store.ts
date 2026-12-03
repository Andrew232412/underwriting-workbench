import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, pipe, switchMap, tap } from 'rxjs';
import { toAppError } from '../../../core/errors/app-error';
import {
  setError,
  setLoaded,
  setLoading,
  withRequestStatus,
} from '../../../shared/state/request-status';
import {
  type AccountsQuery,
  DEFAULT_ACCOUNTS_QUERY,
  type GroupField,
  PAGE_SIZE,
  toUrlParams,
} from './accounts-query';
import { DashboardApi } from './dashboard.api';
import type { AccountRow } from './models';

export interface AccountGroup {
  readonly key: string;
  readonly rows: readonly AccountRow[];
}

/** Groups consecutive rows by the group field (the API already sorted by it). */
export function groupRows(rows: readonly AccountRow[], field: GroupField | null): AccountGroup[] {
  if (!field) return [{ key: '', rows }];
  const groups: { key: string; rows: AccountRow[] }[] = [];
  for (const row of rows) {
    const key = String(row[field]);
    const last = groups.at(-1);
    if (last?.key === key) last.rows.push(row);
    else groups.push({ key, rows: [row] });
  }
  return groups;
}

interface AccountsListState {
  readonly query: AccountsQuery;
  readonly rows: readonly AccountRow[];
  readonly total: number;
}

/**
 * "My accounts" table. The URL is the source of truth: the page feeds the parsed query in through
 * `connect()`, user actions call `update()`, which navigates, and the new URL flows back in.
 * Loading uses switchMap, so a newer query cancels the request of an older one.
 * Provided by the dashboard page, so its state lives and dies with the page.
 */
export const AccountsListStore = signalStore(
  withState<AccountsListState>({ query: DEFAULT_ACCOUNTS_QUERY, rows: [], total: 0 }),
  withRequestStatus(),
  withComputed(({ rows, query, total }) => ({
    groups: computed(() => groupRows(rows(), query().group)),
    pageSize: computed(() => PAGE_SIZE),
    isEmpty: computed(() => total() === 0),
    activeFilterCount: computed(() => [query().status, query().appetite].filter(Boolean).length),
    hasCriteria: computed(
      () => query().q !== '' || query().status !== null || query().appetite !== null,
    ),
  })),
  withMethods((store, api = inject(DashboardApi), router = inject(Router)) => {
    const load = rxMethod<AccountsQuery>(
      pipe(
        tap((query) => {
          patchState(store, { query }, setLoading());
        }),
        switchMap((query) =>
          api.accounts(query).pipe(
            tap((page) => {
              patchState(store, { rows: page.items, total: page.total }, setLoaded());
            }),
            catchError((error: unknown) => {
              patchState(store, setError(toAppError(error).userMessage));
              return EMPTY;
            }),
          ),
        ),
      ),
    );

    return {
      /** Bind the store to a signal of the URL-derived query (rxMethod reruns on change). */
      connect: load,
      retry(): void {
        load(store.query());
      },
      /**
       * Change the table state through the URL. Any change other than paging returns to page 1.
       * Typing in search replaces the history entry instead of adding one per keystroke.
       */
      update(patch: Partial<AccountsQuery>, options: { replaceUrl?: boolean } = {}): void {
        const next = { ...store.query(), ...patch, page: patch.page ?? 1 };
        void router.navigate([], {
          queryParams: toUrlParams(next),
          queryParamsHandling: 'merge',
          replaceUrl: options.replaceUrl ?? false,
        });
      },
    };
  }),
);
