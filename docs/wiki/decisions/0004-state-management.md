---
name: 'ADR 0004: NgRx SignalStore per page, with the URL as the source of truth for list state'
description: How UI and server state are managed
files:
  - src/app/features/dashboard/data-access/accounts-list.store.ts
  - src/app/shared/state/request-status.ts
updated: 2026-12-03
---

# ADR 0004: NgRx SignalStore per page, with the URL as the source of truth for list state

**Status:** accepted, 2026-12-03

## Context

The assignment asks for Signals or NgRx/ComponentStore for UI state (filters, tabs, sorting), derived state without manual recalculation, no implicit global state, query-param sync with restore on reload, and RxJS cancellation and caching. The target team runs a large NgRx codebase and is moving it to signals.

## Decision

- **NgRx SignalStore** (`@ngrx/signals`) for feature state. Stores are **provided by the page component** (`providers: [AccountsListStore, …]`), so state is scoped to the page and destroyed with it.
- **The URL is the source of truth** for list state (tab, search, filters, sort, group, page). The page parses query params into a query signal and connects it to the store; the store changes state only by navigating.
- **RxJS at the async boundary**: `rxMethod` pipelines with `switchMap` for reads, `mergeMap` for independent writes, and `exhaustMap` for submits (forms, later).
- **Derived state is `computed`** (`withComputed`): groups, counts, totals, percentages.
- A small shared store feature, `withRequestStatus()`, gives every store the same `isLoading` / `isError` / `requestError` signals.
- Truly app-wide state (session role, toasts) stays in plain signal services in `core/`.

## Alternatives considered

| Option                                          | Why not                                                                                                                                                                                                                          |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plain signal services + `toObservable`          | Viable and dependency-free. Every store would hand-roll the same loading/error and RxJS-bridge code; SignalStore gives one consistent shape and `rxMethod` handles subscription lifetimes.                                       |
| Classic NgRx Store + Effects                    | A lot of ceremony for two screens; one global store is the "implicit global state" the assignment asks to avoid.                                                                                                                 |
| ComponentStore                                  | Observable-first predecessor of SignalStore; the NgRx team now steers new code to SignalStore.                                                                                                                                   |
| `httpResource` / `rxResource` (stable in v22)   | Elegant for read-only data, but they hide the RxJS operators the assignment explicitly evaluates. Mixing two async models in a small app would also be inconsistent. A good fit for simple read-only widgets in production code. |
| Store as the source of truth, synced to the URL | Two sources of truth: sync loops, back/forward and reload need extra handling.                                                                                                                                                   |
| Route-level `providers` for stores              | Route environment injectors outlive the component (they stay while the route config is loaded), so state would survive navigating away. Component providers match the page lifecycle.                                            |

## Consequences

- Reload, deep links and back/forward work for every list without extra code.
- Store tests need only `provideRouter([])` and `HttpTestingController`; they call `connect()` with plain values.
- A component that needs a different query renders the store's values and emits an intent; it never mutates state directly.
