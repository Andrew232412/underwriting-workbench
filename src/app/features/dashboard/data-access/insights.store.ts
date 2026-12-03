import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';
import { type Loadable, toLoadable } from '../../../core/api/loadable';
import { formatPercent } from '../../../shared/util/format';
import { DashboardApi } from './dashboard.api';
import type { NewsItem, PortfolioGoals } from './models';

export interface ProgressView {
  readonly actual: number;
  readonly target: number;
  /** 0–100, capped for the bar width. */
  readonly percent: number;
}

interface InsightsState {
  readonly goals: Loadable<PortfolioGoals>;
  readonly news: Loadable<readonly NewsItem[]>;
}

/** Read-only dashboard widgets: portfolio goals and market intelligence. Each loads and fails on its own. */
export const InsightsStore = signalStore(
  withState<InsightsState>({ goals: { status: 'loading' }, news: { status: 'loading' } }),
  withComputed(({ goals }) => {
    const loaded = computed(() => {
      const state = goals();
      return state.status === 'success' ? state.value : null;
    });
    const progress = (pick: (g: PortfolioGoals) => { actual: number; target: number }) =>
      computed<ProgressView | null>(() => {
        const value = loaded();
        if (!value) return null;
        const { actual, target } = pick(value);
        return { actual, target, percent: Math.min(100, Math.round((actual / target) * 100)) };
      });

    return {
      newBusiness: progress((g) => g.newBusiness),
      annualGwp: progress((g) => g.annualGwp),
      /** Loss ratio vs target: negative is good. "-6.8% (GOOD)" in the mockup. */
      lossRatioDelta: computed(() => {
        const value = loaded();
        if (!value) return null;
        const delta = value.lossRatio.actual - value.lossRatio.target;
        return {
          label: `${delta > 0 ? '+' : ''}${formatPercent(Number(delta.toFixed(1)))}`,
          good: delta <= 0,
        };
      }),
      retentionOnTarget: computed(() => {
        const value = loaded()?.renewalRetention;
        return value ? value.actual >= value.targetMin && value.actual <= value.targetMax : null;
      }),
    };
  }),
  withMethods((store, api = inject(DashboardApi)) => ({
    loadGoals: rxMethod<void>(
      pipe(
        switchMap(() => toLoadable(api.portfolioGoals())),
        tap((goals) => {
          patchState(store, { goals });
        }),
      ),
    ),
    loadNews: rxMethod<void>(
      pipe(
        switchMap(() => toLoadable(api.news())),
        tap((news) => {
          patchState(store, { news });
        }),
      ),
    ),
  })),
  withHooks({
    onInit(store) {
      store.loadGoals();
      store.loadNews();
    },
  }),
);
