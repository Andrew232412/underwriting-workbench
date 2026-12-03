import { computed, inject } from '@angular/core';
import { patchState, signalStore, type, withComputed, withMethods, withState } from '@ngrx/signals';
import { entityConfig, setAllEntities, updateEntity, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, mergeMap, pipe, switchMap, tap } from 'rxjs';
import { type Loadable, toLoadable } from '../../../core/api/loadable';
import { toAppError } from '../../../core/errors/app-error';
import { Toasts } from '../../../core/notifications/toasts';
import { AccountApi } from './account.api';
import type {
  Account,
  Message,
  MessageStatus,
  Policy,
  PolicyStatus,
  Recommendation,
  Winnability,
} from './models';
import { exposureDistribution, policyTotals } from './policy-math';

const policyConfig = entityConfig({ entity: type<Policy>(), collection: 'policy' });
const messageConfig = entityConfig({ entity: type<Message>(), collection: 'message' });
const recommendationConfig = entityConfig({
  entity: type<Recommendation>(),
  collection: 'recommendation',
});

type SectionStatus = Loadable<true>;

export interface PolicyFilter {
  readonly q: string;
  readonly status: PolicyStatus | null;
  readonly group: 'lineOfBusiness' | 'status' | null;
}

export interface MessageFilter {
  readonly q: string;
  readonly status: MessageStatus | null;
  readonly group: 'status' | 'from' | null;
}

interface AccountState {
  readonly account: Account | null;
  readonly policiesStatus: SectionStatus;
  readonly messagesStatus: SectionStatus;
  readonly recommendationsStatus: SectionStatus;
  readonly winnability: Loadable<Winnability>;
  readonly policyFilter: PolicyFilter;
  readonly messageFilter: MessageFilter;
}

const LOADING = { status: 'loading' } as const;

const initialState: AccountState = {
  account: null,
  policiesStatus: LOADING,
  messagesStatus: LOADING,
  recommendationsStatus: LOADING,
  winnability: LOADING,
  policyFilter: { q: '', status: null, group: null },
  messageFilter: { q: '', status: null, group: null },
};

export interface Group<T> {
  readonly key: string;
  readonly items: readonly T[];
}

export function groupBy<T>(items: readonly T[], key: ((item: T) => string) | null): Group<T>[] {
  if (!key) return [{ key: '', items }];
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    groups.set(k, [...(groups.get(k) ?? []), item]);
  }
  return [...groups.entries()].map(([k, list]) => ({ key: k, items: list }));
}

function matches(text: string, q: string): boolean {
  return text.toLowerCase().includes(q.trim().toLowerCase());
}

/**
 * Account page state, provided by the page. The resolved account comes in through `connect()`;
 * each section (policies, messages, recommendations, winnability) loads and fails on its own, and
 * switching to another account cancels the previous account's requests (switchMap per section).
 * Totals, exposure and the filtered/grouped lists are derived with computed().
 */
export const AccountStore = signalStore(
  withState(initialState),
  withEntities(policyConfig),
  withEntities(messageConfig),
  withEntities(recommendationConfig),
  withComputed(({ policyEntities, messageEntities, policyFilter, messageFilter }) => {
    const visiblePolicies = computed(() => {
      const { q, status } = policyFilter();
      return policyEntities().filter(
        (p) =>
          (!status || p.status === status) &&
          (!q || matches(`${p.lineOfBusiness} ${p.policyNumber}`, q)),
      );
    });
    const visibleMessages = computed(() => {
      const { q, status } = messageFilter();
      return messageEntities().filter(
        (m) =>
          (!status || m.status === status) &&
          (!q || matches(`${m.subject} ${m.from} ${m.body}`, q)),
      );
    });
    return {
      totals: computed(() => policyTotals(policyEntities())),
      visibleTotals: computed(() => policyTotals(visiblePolicies())),
      exposure: computed(() => exposureDistribution(policyEntities())),
      visiblePolicies,
      policyGroups: computed(() => {
        const group = policyFilter().group;
        return groupBy(visiblePolicies(), group ? (p) => p[group] : null);
      }),
      messageGroups: computed(() => {
        const group = messageFilter().group;
        return groupBy(visibleMessages(), group ? (m) => m[group] : null);
      }),
      visibleMessageCount: computed(() => visibleMessages().length),
    };
  }),
  withMethods((store, api = inject(AccountApi), toasts = inject(Toasts)) => {
    const loadPolicies = rxMethod<number>(
      pipe(
        switchMap((id) => toLoadable(api.policies(id))),
        tap((result) => {
          patchState(store, { policiesStatus: sectionStatus(result) });
          if (result.status === 'success') {
            patchState(store, setAllEntities(result.value, policyConfig));
          }
        }),
      ),
    );
    const loadMessages = rxMethod<number>(
      pipe(
        switchMap((id) => toLoadable(api.messages(id))),
        tap((result) => {
          patchState(store, { messagesStatus: sectionStatus(result) });
          if (result.status === 'success') {
            patchState(store, setAllEntities(result.value, messageConfig));
          }
        }),
      ),
    );
    const loadRecommendations = rxMethod<number>(
      pipe(
        switchMap((id) => toLoadable(api.recommendations(id))),
        tap((result) => {
          patchState(store, { recommendationsStatus: sectionStatus(result) });
          if (result.status === 'success') {
            patchState(store, setAllEntities(result.value, recommendationConfig));
          }
        }),
      ),
    );
    const loadWinnability = rxMethod<number>(
      pipe(
        switchMap((id) => toLoadable(api.winnability(id))),
        tap((winnability) => {
          patchState(store, { winnability });
        }),
      ),
    );

    // mergeMap: applying two recommendations are independent writes.
    const applyRecommendation = rxMethod<Recommendation>(
      pipe(
        tap((rec) => {
          patchState(
            store,
            updateEntity({ id: rec.id, changes: { status: 'applied' } }, recommendationConfig),
          );
        }),
        mergeMap((rec) =>
          api.updateRecommendation(rec.id, 'applied').pipe(
            tap(() => toasts.success('Recommendation applied.')),
            catchError((error: unknown) => {
              patchState(
                store,
                updateEntity({ id: rec.id, changes: { status: rec.status } }, recommendationConfig),
              );
              toasts.error(`${toAppError(error).userMessage} The recommendation was not applied.`);
              return EMPTY;
            }),
          ),
        ),
      ),
    );

    const reload = (load: (id: number) => void) => () => {
      const id = store.account()?.id;
      if (id !== undefined) load(id);
    };

    return {
      /** Called with the resolved account; resets the page state and loads every section. */
      connect: rxMethod<Account>(
        tap((account) => {
          patchState(
            store,
            { ...initialState, account },
            setAllEntities([] as Policy[], policyConfig),
            setAllEntities([] as Message[], messageConfig),
            setAllEntities([] as Recommendation[], recommendationConfig),
          );
          loadPolicies(account.id);
          loadMessages(account.id);
          loadRecommendations(account.id);
          loadWinnability(account.id);
        }),
      ),
      reloadPolicies: reload(loadPolicies),
      reloadMessages: reload(loadMessages),
      reloadRecommendations: reload(loadRecommendations),
      reloadWinnability: reload(loadWinnability),
      applyRecommendation: (rec: Recommendation) => {
        applyRecommendation(rec);
      },
      setPolicyFilter(patch: Partial<PolicyFilter>): void {
        patchState(store, { policyFilter: { ...store.policyFilter(), ...patch } });
      },
      setMessageFilter(patch: Partial<MessageFilter>): void {
        patchState(store, { messageFilter: { ...store.messageFilter(), ...patch } });
      },
    };
  }),
);

function sectionStatus(result: Loadable<unknown>): SectionStatus {
  return result.status === 'success' ? { status: 'success', value: true } : result;
}
