---
name: Dashboard
description: Dashboard feature: URL-driven state, page-scoped SignalStores, widgets and their loading/error behaviour
files:
  - src/app/features/dashboard/
  - e2e/dashboard.spec.ts
updated: 2026-12-03
---

# Dashboard

## Overview

The main screen: Work Queue, Portfolio goals, Quick actions, Market intelligence and the "My accounts" table. All table and tab state lives in the URL, so reloads, deep links and back/forward work without extra code. Each widget loads and fails on its own.

## How it works

```mermaid
flowchart LR
  url["URL query params<br/>?queue= &q= &status= &sort= &page="] -- "router input binding" --> page["DashboardPage inputs"]
  page -- "computed(parse…, equal)" --> query["query signal"]
  query -- "connect()" --> rx["rxMethod: switchMap → API"]
  rx --> state["store state<br/>rows, total, status"]
  state --> ui["ui components"]
  ui -- "intent: queryChange / queueChange" --> update["store.update() / select()"]
  update -- "router.navigate (merge)" --> url
```

- `DashboardPage` receives every query param as an `input()` (`withComponentInputBinding`). It builds the accounts query with `computed(…, { equal: sameAccountsQuery })`, so a change to an unrelated param (the queue tab) doesn't refetch the table.
- Stores never read the router. They get the query through `connect(signal)` (an `rxMethod`, which reruns when the signal changes) and change it only by navigating (`update()`, `select()`).
- `switchMap` cancels the previous request when the query changes ("last request wins"); the e2e and the store spec check it.
- Search is debounced (300 ms) in the table component and written with `replaceUrl`, so typing doesn't flood the history. Discrete changes (filter, sort, page) push history entries. Any change except paging resets to page 1.

### URL parameters

| Param      | Values                                                                                                  | Default      |
| ---------- | ------------------------------------------------------------------------------------------------------- | ------------ |
| `queue`    | `assigned`, `pending-review`, `referrals`                                                               | `assigned`   |
| `q`        | free text (json-server full-text search)                                                                | empty        |
| `status`   | `Active`, `Under review`, `Pending`, `Lapsed`                                                           | any          |
| `appetite` | `High`, `Medium`, `Cautious`                                                                            | any          |
| `sort`     | `name`, `renewalDate`, `premium`, `ratedPremium`, `lossRatio`, `triageScore`; `-` prefix for descending | server order |
| `group`    | `status`, `appetite`, `broker`, `primaryLine`                                                           | none         |
| `page`     | 1-based integer                                                                                         | 1            |

Defaults are left out of the URL; invalid values (hand-edited links) fall back to defaults (`parseAccountsQuery`).

### Stores (provided by the page, destroyed with it)

| Store               | State                                 | Notes                                                                                                                                                                                                                                                    |
| ------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AccountsListStore` | query, rows, total + request status   | `groups`, `activeFilterCount`, `hasCriteria` are computed; grouping sorts by the group field on the server first, then groups consecutive rows                                                                                                           |
| `WorkQueueStore`    | queue, items, counts + request status | counts are open items per queue, watched through `ApiCache` together with the header greeting; "Mark as completed" is optimistic with `mergeMap`, rolls back on failure, and on success invalidates the counts so the badge and the greeting drop by one |
| `InsightsStore`     | goals and news as `Loadable` values   | progress percentages and the loss-ratio delta are computed                                                                                                                                                                                               |

### Widgets

- **Work Queue**: Angular Aria tabs (arrow keys move and select). The table scrolls inside the card with a sticky header. Rows of the current user show "Me". Originator names may wrap and cells are tighter below 1536 px, so the table fits its card without horizontal scrolling from 1400 px; below 1400 px the queue takes the full width (`dashboard.page.scss`).
- **Portfolio goals**: bullet gauges (zones, a target marker on top, a pointer at the actual value) and progress bars. Each is one `role="img"` with a full sentence as its label.
- **Quick actions**: write actions are hidden for viewers. Targets are sections outside this release.
- **Market intelligence**: the impact dot is backed by hidden text ("High impact: …").
- **My accounts**: Filter, Sort and Group are CDK menus with radio items; sortable headers cycle asc → desc → none and expose `aria-sort`. While reloading, the current rows stay visible but dimmed (`aria-busy`); the first load shows skeleton rows. Groups are separate `<tbody>` elements headed by `th scope="rowgroup"`. The table search is a plain labelled field, not a `search` landmark: the header search is the page's only one; it lands on `#my-accounts` with the results in view and focus on the section. Sorting, filtering and paging keep the scroll position; paging scrolls the card back into view when its top has scrolled off, since the paginator sits under the table.

## Code map

- `dashboard.page.ts|html|scss`: container, grid layout.
- `data-access/accounts-query.ts`: URL ↔ query ↔ json-server params.
- `data-access/dashboard.api.ts`: HTTP and DTO mapping.
- `data-access/*.store.ts`: the three stores.
- `ui/`: `work-queue/`, `portfolio-goals/` (with `bullet-gauge`), `quick-actions.ts`, `market-news.ts`, `accounts-table/`.

## Decisions and rationale

- State management: [ADR 0004](decisions/0004-state-management.md).
- **Gauge zones** are derived from the target (loss ratio: green below target, amber up to 10 points over, red beyond; retention: green inside the target band). The mockup draws zones without stating rules.
- **Loss-ratio badge colours**: < 35 % green, 35–65 % amber, ≥ 65 % red, the simplest rule consistent with every value in the mockup.
- **Winnability dots** encode the level (4/3/2/1); the mockup fills all four for every level.
- **"Risks Models"** in the mockup is shown as "Risk Models".
- The work queue keeps the API's order, as in the mockup; it has no sort controls.

## How to verify

1. Filter by "Under review", sort Premium twice, reload: the filter count and `aria-sort="descending"` are restored.
2. Type in the table search: the URL updates after a pause; Back doesn't step through every keystroke.
3. Avatar menu → Simulate API errors, then a work item's ⋮ → Mark as completed: the status flips, then reverts with an error toast.
4. Switch to Viewer: write quick actions, "+ New" and "Mark as completed" disappear.
5. As underwriter, mark an open task completed: "You have 12 open tasks" and _Assigned to me (12)_ both become 11. Avatar menu → Reset demo data restores 12.
6. 1440 px wide: queue, goals and quick actions share the first row as in the mockup, and every queue column, row menu included, is visible.
7. 1366 or 1024 px wide: the queue spans the width, the three small widgets share the next rows, the accounts table scrolls horizontally.
8. 768 px wide: no horizontal page scrollbar; the queue and accounts tables scroll inside their cards.

## Gotchas

- DatePipe reads date-only strings as local dates; see [gotchas](gotchas.md).

## See also

- [Core layer](core.md) (ApiCache, Loadable, interceptors)
- [UI foundations](ui-foundations.md)
- [Mock API](mock-api.md)
