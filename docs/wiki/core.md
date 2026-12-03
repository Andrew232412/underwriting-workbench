---
name: Core layer
description: Session and permissions, the HTTP pipeline, errors and toasts, and the app shell
files:
  - src/app/core/
  - src/app/app.config.ts
updated: 2026-12-03
---

# Core layer

## Overview

`src/app/core` holds the app-wide singletons every feature relies on: who the user is and what they may do, how HTTP calls are authenticated and how their failures reach the user, and the frame around every page. Features use these through a few small APIs (`Session.can()`, `API_BASE_URL`, `SKIP_ERROR_TOAST`, `Toasts`) and never reimplement them.

## How it works

### Session and permissions (`core/auth`)

- `Session` keeps the mock role (`underwriter` or `viewer`) in a signal, persisted in localStorage. It exposes `can(permission)` and the bearer token for the mock API.
- `permissions.ts` maps roles to permissions (`account:read`, `policy:write`, `recommendation:apply`, `message:reply`). Code checks permissions, never roles.
- RBAC is enforced in three places: the UI hides actions (`@if (session.can('policy:write'))`), `requirePermission()` guards routes (viewers go to `/forbidden` with a toast), and the mock API answers 403.

### HTTP pipeline (`core/api/provide-api.ts`)

```mermaid
flowchart LR
  call["HttpClient call"] --> auth["authInterceptor<br/>Bearer token (API only)"]
  auth --> fault["mockFaultInterceptor<br/>X-Mock-Fail when demo flag on"]
  fault --> error["errorInterceptor<br/>AppError + toast"]
  error --> retry["retryInterceptor<br/>GET, 0/5xx, 300 → 900 ms"]
  retry --> backend["fetch backend"]
```

- Interceptors are listed outermost first. Retry sits inside the error handler, so the user sees one toast after the last attempt, not one per retry.
- `errorInterceptor` turns any failure into an `AppError` (`core/errors/app-error.ts`) and shows its `userMessage`. Requests that show errors inline set `SKIP_ERROR_TOAST` in their `HttpContext`. The `AppError` is rethrown so callers can roll back or show field errors (`fieldErrors` from 400/409/422 responses).
- API messages are shown only for 403, 409 and 422; 5xx always shows generic copy, so backend details never leak.
- `API_BASE_URL` is `/api`; `isApiRequest()` keeps the token and fault header off third-party calls.

### Caching and loadable values (`core/api`)

- `ApiCache.get(key, request, ttl)`: concurrent and repeated callers within the TTL share one request (`shareReplay({ bufferSize: 1, refCount: false })`). Failures are removed from the cache (only that entry, never a newer one for the same key), so the next call retries. `invalidate(prefix)` drops stale keys after mutations. Used for reference data: work-queue counts (shared by the header and the dashboard tabs), portfolio goals, news, and the account detail (both account resolvers).
- `ApiCache.watch(key, request, ttl)`: `get()` that emits again after every matching `invalidate()`. The header's open-task count and the dashboard tab badges watch `CACHE_KEYS.workQueueCounts` (`core/api/cache-keys.ts`), and a successful status change invalidates it, so both refresh without knowing about each other.
- `toLoadable(request$)` turns a request into `loading → success | error` values that never error, so read-only widgets render all three states from one signal.

### Notifications and unexpected errors (`core/notifications`, `core/errors`)

- `Toasts`: success 4 s, info 5 s, error 8 s; identical messages within 3 s are shown once; at most 4 on screen; hovering or focusing a toast pauses it.
- `ToastOutlet` renders errors into an assertive live region and the rest into a polite one. Both regions exist from app start, which screen readers need to announce changes.
- `GlobalErrorHandler` toasts uncaught errors and only logs HTTP ones (the interceptor already reported them).

### Demo switches (`core/demo`)

`DemoSettings.simulateApiErrors` (avatar menu → "Simulate API errors") makes `mockFaultInterceptor` send `X-Mock-Fail: writes`, so every save fails and optimistic updates roll back. Reads keep working.

Avatar menu → "Reset demo data" (`DemoSettings.resetData()`) calls `POST /api/__reset` and reloads the page, so every cached response and store starts from the seed. On the shared Vercel demo this undoes earlier visitors' edits (on the function instance that answers).

### Shell (`core/layout`, `core/pages`)

- `Shell`: skip link → navigation progress bar → header → main navigation → `<main id="main" tabindex="-1">` → toasts.
- After a page change, focus moves to `<main>`. Query-only navigations (filters, sorting, pagination) keep focus where it is, otherwise typing in a filter box would lose focus on every keystroke. So do moves between a page and its child routes (`isSamePage` in `same-page.ts`), so a routed dialog can return focus to the control that opened it. In-page links (`#policies-table`, the header search's `#my-accounts`) move focus to their target section, so Tab continues from there.
- Scrolling follows the same rule (`providePageScrolling()` in `page-scroll.ts`, with the router's own restoration set to `'disabled'` and anchor scrolling on): a new page starts at the top, Back and Forward restore the position, and query-only changes and routed dialogs leave the page where it is. The router's `'enabled'` mode can't tell a filter change from a new page and scrolled to the top on both.
- `Header`: greeting from `HeaderData` (`/api/profile` + `/api/work-queue/counts`; falls back to "Welcome!"), global search ("Search all accounts", the page's only `search` landmark) that routes to `/dashboard?q=…#my-accounts`, so the results are in view, and an avatar menu (CDK Menu) with the role radio group and the demo items.
- `MainNav`: pill links with `aria-current="page"`. When the pills overflow, the list scrolls and the arrow buttons from the mockup appear; the active pill is scrolled into view inside the list only (`scrollIntoView()` would also scroll the window to the nav on every navigation).
- `NavigationProgress`: a top bar for navigations slower than 150 ms (lazy chunks, resolvers).
- `PageTitleStrategy`: `<route title> · Underwriting Workbench`.
- `system-pages.ts`: 404, 403 and "coming soon" pages for sections outside the assignment. A redirect to `/not-found` can pass `info: { missing: 'account' }` (`NotFoundInfo`) to show "Account not found" instead of the generic copy.

## Code map

| Path                      | Responsibility                                                               |
| ------------------------- | ---------------------------------------------------------------------------- |
| `core/auth/`              | `Session`, permissions, `requirePermission`, auth interceptor                |
| `core/api/`               | `API_BASE_URL`, `provideApi()` (interceptor order), `ApiCache`, `toLoadable` |
| `core/errors/`            | `AppError`, error and retry interceptors, `GlobalErrorHandler`               |
| `core/notifications/`     | `Toasts`, `ToastOutlet`                                                      |
| `core/demo/`              | `DemoSettings`, mock fault interceptor                                       |
| `core/browser/storage.ts` | safe localStorage behind an injection token                                  |
| `core/layout/`            | `Shell`, `Header`, `MainNav`, progress bar, title strategy, scroll policy    |
| `core/pages/`             | status pages                                                                 |

## Decisions and rationale

- **Functional interceptors with an explicit order** in one place (`HTTP_INTERCEPTORS_IN_ORDER`) instead of class-based interceptors spread across providers.
- **Retry only idempotent GETs.** Retrying a POST can create duplicates.
- **`AppError` is the only error type the UI sees**, so components never parse status codes or response bodies.
- **Session is a plain signal service, not a store.** It holds one value; a store would add ceremony without benefit.
- **`@Service()`** (Angular 22) for root singletons; feature stores will be provided by their page components instead.

## How to verify

1. Avatar menu → "Viewer (read-only)": a polite toast confirms it; reload keeps the role.
2. Avatar menu → "Simulate API errors", then any save (later PRs): an error toast, and the change rolls back.
3. Open `/does-not-exist`: the 404 page, with the tab title "Page not found · Underwriting Workbench".
4. Tab once from the address bar: "Skip to main content" appears; Enter moves focus to the page.
5. Narrow the window to ~1000 px: navigation arrows appear and scroll the pills.
6. Scroll down to My accounts and change the sort or the page: the page stays where it is (paging brings the table top back into view if it had scrolled off). Back restores the previous position.
7. Avatar menu → "Reset demo data": the page reloads with the seed data.

## Gotchas

- The role is read when a guard runs. Switching to viewer while already on a write page doesn't eject the user; the API still rejects writes with 403.

## See also

- [UI foundations](ui-foundations.md)
- [Mock API](mock-api.md)
- [Architecture](architecture.md)
