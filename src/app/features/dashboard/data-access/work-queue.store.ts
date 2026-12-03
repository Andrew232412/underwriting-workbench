import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, mergeMap, pipe, switchMap, tap } from 'rxjs';
import { toAppError } from '../../../core/errors/app-error';
import { Toasts } from '../../../core/notifications/toasts';
import {
  setError,
  setLoaded,
  setLoading,
  withRequestStatus,
} from '../../../shared/state/request-status';
import { DashboardApi } from './dashboard.api';
import type { WorkItem, WorkItemStatus, WorkQueueCounts, WorkQueueName } from './models';

export const WORK_QUEUES: readonly { value: WorkQueueName; label: string }[] = [
  { value: 'assigned', label: 'Assigned to me' },
  { value: 'pending-review', label: 'Pending Review' },
  { value: 'referrals', label: 'Referrals' },
];

function replaceStatus(
  items: readonly WorkItem[],
  id: number,
  status: WorkItemStatus,
): readonly WorkItem[] {
  return items.map((item) => (item.id === id ? { ...item, status } : item));
}

export function parseQueue(value: string | null | undefined): WorkQueueName {
  return WORK_QUEUES.find((q) => q.value === value)?.value ?? 'assigned';
}

interface WorkQueueState {
  readonly queue: WorkQueueName;
  readonly items: readonly WorkItem[];
  readonly counts: WorkQueueCounts | null;
}

/**
 * Work queue widget: the active tab comes from the URL (`?queue=`), items load per tab with
 * switchMap, and "Mark as completed" updates optimistically with rollback on failure.
 */
export const WorkQueueStore = signalStore(
  withState<WorkQueueState>({ queue: 'assigned', items: [], counts: null }),
  withRequestStatus(),
  withComputed(({ items }) => ({
    isEmpty: computed(() => items().length === 0),
  })),
  withMethods(
    (store, api = inject(DashboardApi), router = inject(Router), toasts = inject(Toasts)) => {
      const load = rxMethod<WorkQueueName>(
        pipe(
          tap((queue) => {
            patchState(store, { queue }, setLoading());
          }),
          switchMap((queue) =>
            api.workQueue(queue).pipe(
              tap((items) => {
                patchState(store, { items }, setLoaded());
              }),
              catchError((error: unknown) => {
                patchState(store, setError(toAppError(error).userMessage));
                return EMPTY;
              }),
            ),
          ),
        ),
      );

      const loadCounts = rxMethod<void>(
        pipe(
          switchMap(() =>
            api.workQueueCounts().pipe(
              tap((counts) => {
                patchState(store, { counts });
              }),
              catchError(() => EMPTY),
            ),
          ),
        ),
      );

      // mergeMap: updates to different rows are independent and must not cancel each other.
      const updateStatus = rxMethod<{ item: WorkItem; status: WorkItemStatus }>(
        pipe(
          tap(({ item, status }) => {
            patchState(store, { items: replaceStatus(store.items(), item.id, status) });
          }),
          mergeMap(({ item, status }) =>
            api.updateWorkItemStatus(item.id, status).pipe(
              tap(() => toasts.success(`"${item.clientName}" marked as ${status.toLowerCase()}.`)),
              catchError((error: unknown) => {
                patchState(store, { items: replaceStatus(store.items(), item.id, item.status) });
                toasts.error(`${toAppError(error).userMessage} The change was reverted.`);
                return EMPTY;
              }),
            ),
          ),
        ),
      );

      return {
        connect: load,
        loadCounts,
        retry(): void {
          load(store.queue());
        },
        select(queue: WorkQueueName): void {
          void router.navigate([], {
            queryParams: { queue: queue === 'assigned' ? null : queue },
            queryParamsHandling: 'merge',
          });
        },
        /** Optimistic: the row changes at once and is restored if the API rejects it. */
        setStatus(item: WorkItem, status: WorkItemStatus): void {
          updateStatus({ item, status });
        },
      };
    },
  ),
  withHooks({
    onInit(store) {
      store.loadCounts();
    },
  }),
);
