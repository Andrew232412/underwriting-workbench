import { computed } from '@angular/core';
import { signalStoreFeature, withComputed, withState } from '@ngrx/signals';

export type RequestStatus = 'idle' | 'loading' | 'success' | 'error';

export interface RequestStatusState {
  readonly requestStatus: RequestStatus;
  readonly requestError: string | null;
}

/**
 * Reusable SignalStore feature: loading/error bookkeeping for a store's main request, so every
 * store exposes the same isLoading / isError / error signals to its templates.
 */
export function withRequestStatus() {
  return signalStoreFeature(
    withState<RequestStatusState>({ requestStatus: 'idle', requestError: null }),
    withComputed(({ requestStatus }) => ({
      isLoading: computed(() => requestStatus() === 'loading'),
      isError: computed(() => requestStatus() === 'error'),
      isLoaded: computed(() => requestStatus() === 'success'),
    })),
  );
}

export const setLoading = (): RequestStatusState => ({
  requestStatus: 'loading',
  requestError: null,
});
export const setLoaded = (): RequestStatusState => ({
  requestStatus: 'success',
  requestError: null,
});
export const setError = (message: string): RequestStatusState => ({
  requestStatus: 'error',
  requestError: message,
});
