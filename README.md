# Underwriting Workbench

An Angular implementation of the Dashboard and Account screens of an insurance underwriting workbench, built for a frontend test assignment. The app runs against a json-server mock API with roles, latency and on-demand failures.

- **Live demo:** https://underwriting-workbench-roan.vercel.app
- **Repository:** https://github.com/Andrew232412/underwriting-workbench

![Dashboard at 1440 px](docs/screenshots/dashboard-1440.webp)

<details>
<summary>Account page, policy dialog and tablet screenshots</summary>

![Account page at 1440 px](docs/screenshots/account-1440.webp)

![Policy dialog with inline and async validation errors](docs/screenshots/policy-dialog-1440.webp)

| Dashboard at 768 px                                       | Account at 768 px                                     |
| --------------------------------------------------------- | ----------------------------------------------------- |
| ![Dashboard, tablet](docs/screenshots/dashboard-768.webp) | ![Account, tablet](docs/screenshots/account-768.webp) |

</details>

## Quick start

Requires Node 24 (`.nvmrc`) and npm 11.

```bash
npm ci
npm run start:all
```

`start:all` runs the mock API on port 3001 and the dev server on http://localhost:4200. The dev server proxies `/api` to the mock API, so the app always calls same-origin `/api`, locally and on Vercel. To run them separately, use `npm run start:api` and `npm start`.

Things to try:

- **Roles:** open the avatar menu (top right) and switch between _Underwriter_ and _Viewer (read-only)_. Viewers lose every write action, and `/accounts/103/policies/new` sends them to the 403 page.
- **Failures:** avatar menu → _Simulate API errors_. Every save then fails with a 500, so you can watch the optimistic updates roll back (Apply a recommendation, add a policy, reply to a message, mark a work item as completed).
- **URL state:** filter, sort, group or page the _My accounts_ table, then reload or use Back.
- **Reset data:** avatar menu → _Reset demo data_ (or `curl -X POST localhost:3001/api/__reset`). On Vercel the data lives in the serverless function's memory, so edits also disappear when the instance is recycled.

| Script                                  | What it does                                            |
| --------------------------------------- | ------------------------------------------------------- |
| `npm start` / `npm run start:api`       | dev server / mock API                                   |
| `npm run start:all`                     | both                                                    |
| `npm run build`                         | production build                                        |
| `npm run lint` / `npm run format:check` | ESLint / Prettier                                       |
| `npm run typecheck`                     | `tsc` for the scripts, the mock API and e2e             |
| `npm test`                              | unit and component tests (Vitest)                       |
| `npm run test:api`                      | mock API contract tests (`node:test`)                   |
| `npm run e2e`                           | Playwright, starts both servers if they are not running |
| `npm run seed`                          | regenerate `mock-api/data/seed.json` (deterministic)    |
| `npm run docs:check`                    | checks that the wiki matches the code                   |

## Tech stack

| Area          | Choice                                                                                                                        |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Framework     | **Angular 22.3**: standalone components, zoneless, OnPush by default, new control flow                                        |
| State         | **NgRx SignalStore 22.0** (`@ngrx/signals`), Angular signals, RxJS 7.8                                                        |
| UI primitives | **Angular CDK 22.3** (Menu, Dialog, Overlay) and **Angular Aria 22.3** (tabs); own SCSS with design tokens, no Material theme |
| Language      | TypeScript 6.0 (`strict`, strict templates)                                                                                   |
| Mock API      | json-server 0.17.4 as an Express app, also deployed as a Vercel function                                                      |
| Tests         | Vitest 5.1 + Angular Testing Library (zoneless entry), Playwright 1.65 + axe-core                                             |
| Tooling       | ESLint 10 (angular-eslint, typescript-eslint type-checked, `eslint-plugin-boundaries`), Prettier                              |
| CI / hosting  | GitHub Actions; Vercel (production from `main`, a preview for each pull request)                                              |

Why Angular 22 when the brief asks for 17+: see [ADR 0001](docs/wiki/decisions/0001-angular-22-zoneless-csr.md). In short, the team's codebase (Angular 7–18) is moving to standalone components and signals, and the current release shows where that migration leads.

## Requirements → implementation

### Screens

| Requirement                                                  | Where                                                                                         |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Navigation bar, active tab, overflow arrows                  | `core/layout/main-nav/`                                                                       |
| Work Queue: tabs + table                                     | `features/dashboard/ui/work-queue/` (Angular Aria tabs, tab in the URL)                       |
| Portfolio Goals with progress indicators                     | `features/dashboard/ui/portfolio-goals/` (SVG bullet gauges, progress bars)                   |
| Quick Actions, Market Intelligence                           | `features/dashboard/ui/quick-actions.ts`, `market-news.ts`                                    |
| My Accounts: filters, sort, group, triage, statuses, colours | `features/dashboard/ui/accounts-table/`                                                       |
| Account header with general info                             | `features/account/ui/account-header.ts`                                                       |
| Performance Metrics, Policies, Status & Compliance           | `features/account/ui/performance-metrics.ts`, `policy-cards.ts`, `status-compliance.ts`       |
| Winnability: charts + recommendations                        | `features/account/ui/decision-support/` (sparkline, position bars, factors, optimistic Apply) |
| Communication: messages, attachments, replies                | `features/account/ui/communication/`, `features/account/forms/reply-form.ts`                  |
| Policies table with totals                                   | `features/account/ui/policies-table/`, totals from `data-access/policy-math.ts`               |

Paths are relative to `src/app/`.

### Required features

| #   | Requirement                                                                  | Implementation                                                                                                                                                                                                             |
| --- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A   | Angular 17+, standalone, `@if` / `@for` / `@switch`                          | Angular 22.3; no NgModules; native control flow only (lint enforced)                                                                                                                                                       |
| A   | Strict TS + ESLint; `core/`, `shared/`, `features/`                          | `tsconfig.json` strict; layer rules enforced by `boundaries/dependencies` in `eslint.config.js`                                                                                                                            |
| A   | Lazy feature routes                                                          | `app.routes.ts` → `dashboard.routes.ts`, `account.routes.ts` (`loadChildren`)                                                                                                                                              |
| A   | Query params for filters / sort / pagination, restored on reload             | `features/dashboard/data-access/accounts-query.ts`; params `queue`, `q`, `status`, `appetite`, `sort`, `group`, `page` ([details](docs/wiki/dashboard.md))                                                                 |
| A   | Route resolver for account detail                                            | `features/account/data-access/account.resolver.ts`; unknown ids render the 404 page and keep the URL (`RedirectCommand`)                                                                                                   |
| A   | CanActivate guard for a mock role                                            | `core/auth/require-permission.guard.ts`, used with `account:read` and `policy:write`                                                                                                                                       |
| B   | Mock API, no hardcoded arrays in components                                  | `mock-api/` (json-server app, seed generator); every widget loads from `/api` ([endpoints](docs/wiki/mock-api.md))                                                                                                         |
| B   | Interceptor: Authorization header + error toasts                             | `core/auth/auth.interceptor.ts`, `core/errors/error.interceptor.ts`                                                                                                                                                        |
| B   | `switchMap` "last request wins", `shareReplay` caching                       | store `rxMethod`s in `*/data-access/*.store.ts`; `core/api/api-cache.ts`                                                                                                                                                   |
| B   | Error, loading, empty states                                                 | skeletons, `shared/ui/state-message/`, toasts in `core/notifications/`; each section fails on its own                                                                                                                      |
| B   | `takeUntilDestroyed()` for component subscriptions                           | components that subscribe to long-lived streams use it (the dialog's `closed` stream completes by itself); stores use `rxMethod`, which unsubscribes when the store is destroyed                                           |
| C   | Signals or NgRx, explained                                                   | [State management](#state-management) and [ADR 0004](docs/wiki/decisions/0004-state-management.md)                                                                                                                         |
| C   | Derived state without manual recalculation                                   | `withComputed` in the stores: counts, groups, totals, exposure shares                                                                                                                                                      |
| C   | No implicit global state                                                     | stores are provided by the page component and destroyed with it                                                                                                                                                            |
| D   | Reactive Forms for an editable block                                         | add / edit policy: `features/account/forms/policy-form-dialog.ts` (typed `NonNullableFormBuilder`); replies: `reply-form.ts`                                                                                               |
| D   | Sync validators + async uniqueness check with debounce                       | `forms/policy-validators.ts`; `GET /api/policies/check-unique?policyNumber=&excludeId=`                                                                                                                                    |
| D   | Inline errors, disabled states, submit loading, optimistic update + rollback | see [Forms](#forms)                                                                                                                                                                                                        |
| E   | Responsive desktop / tablet                                                  | from 768 px up, checked in e2e at 1440 and 768 ([details](docs/wiki/ui-foundations.md#responsive-layout))                                                                                                                  |
| E   | Keyboard navigation, aria labels                                             | see [Accessibility](#accessibility-and-responsive-layout)                                                                                                                                                                  |
| E   | CDK used selectively, no admin theme                                         | CDK Menu, Dialog, Overlay; Angular Aria tabs ([ADR 0003](docs/wiki/decisions/0003-ui-primitives.md))                                                                                                                       |
| E   | Tables: trackBy, sticky headers, active rows, focus management               | `@for … track id`; sticky `th` where a table scrolls vertically (work queue); hover and `:focus-within` row highlight; `aria-sort`; focus moves to `<main>` on page change and back to the trigger after menus and dialogs |
| F   | Simple SVG charts from API data, client-side aggregation                     | `shared/charts/` (sparkline, meter bar), bullet gauges; totals, rate change, weighted loss ratio and exposure split computed in `policy-math.ts`                                                                           |
| G   | 6–10 unit tests, 1 e2e happy path                                            | 108 unit and component tests, 9 API contract tests, 31 e2e tests ([Testing](#testing))                                                                                                                                     |
| H   | Scripts `start`, `start:api`, `build`, `lint`, `test`, `e2e`                 | all in `package.json`, plus the ones in the table above                                                                                                                                                                    |
| H   | CI runs lint, test, build on PR                                              | `.github/workflows/ci.yml` ([CI and delivery](#ci-and-delivery))                                                                                                                                                           |

One deliberate deviation: the async validator endpoint takes `policyNumber` instead of the brief's `policyNo`, to match the domain model used everywhere else.

## Architecture

```
src/app/
  core/               app-wide singletons: HTTP pipeline, session and permissions, errors, toasts, layout shell
  shared/             presentational components, charts, pipes, pure utils (no app state)
  features/<name>/
    data-access/      API service (DTO → model), SignalStore, resolver
    ui/               presentational components: inputs and outputs only
    forms/            reactive forms (account)
    <name>.page.ts    container: provides the stores, connects URL-derived signals, passes data down
    <name>.routes.ts  lazy routes, guards, resolvers
```

A feature never imports another feature, `shared` never imports `core` or `features`, and `ui/` components never inject stores. ESLint (`eslint-plugin-boundaries`) fails the build when one of these rules is broken. More: [architecture](docs/wiki/architecture.md).

```mermaid
flowchart LR
  url["URL query params"] --> page["Page input signals<br/>(router input binding)"]
  page --> query["computed(parseQuery)"]
  query --> store["SignalStore<br/>rxMethod + switchMap"]
  store --> api["Feature API service<br/>DTO → model"]
  api --> http["HttpClient + interceptors"]
  store --> ui["ui/ components (inputs)"]
  ui -- "output: filter / sort / page" --> nav["router.navigate<br/>(queryParamsHandling: merge)"]
  nav --> url
```

## State management

**Choice: NgRx SignalStore per page, with the URL as the source of truth for list state.** Details and rejected options: [ADR 0004](docs/wiki/decisions/0004-state-management.md).

- **Signals for reading, RxJS for async.** Components read signals. Stores use `rxMethod` pipelines with the operator that matches the intent: `switchMap` for reads, `mergeMap` for independent writes (each optimistic row saves on its own), `exhaustMap` for submit buttons.
- **The URL owns tabs, search, filters, sort, grouping and page.** The page turns query params into a query signal and connects it to the store. UI events navigate instead of setting state, so reload, Back and shared links restore the exact view, and there is only one source of truth to keep in sync.
- **Scoped, not global.** Stores are provided by the page component and destroyed with it, so nothing leaks between visits. Truly app-wide state (session role, toasts, demo switches) lives in small signal services in `core/`.
- **Derived state is `computed`:** counts, groups, totals and exposure shares are never stored or recalculated by hand.

Why not the alternatives: classic NgRx Store + Effects is a lot of ceremony for two screens, and a single global store is the "implicit global state" the brief asks to avoid. ComponentStore is the observable-first predecessor of SignalStore. Plain signal services would work, but every store would repeat the same loading, error and RxJS bridge code. `httpResource` is a good fit for read-only widgets in production code, but it hides the RxJS operators this assignment asks to see.

## Data fetching, caching and errors

```mermaid
flowchart LR
  call["HttpClient call"] --> auth["authInterceptor<br/>Bearer token, /api only"]
  auth --> fault["mockFaultInterceptor<br/>demo: X-Mock-Fail"]
  fault --> error["errorInterceptor<br/>AppError + toast"]
  error --> retry["retryInterceptor<br/>GET, network/5xx, 300 → 900 ms"]
  retry --> backend["fetch backend"]
```

- **Cancellation:** list reads use `switchMap`, so a new filter cancels the request in flight and a slow old response can never overwrite a newer one. Switching accounts cancels the previous account's section requests.
- **Caching and deduping:** `ApiCache` (`core/api/api-cache.ts`) shares one in-flight request between callers and keeps the result for a TTL using `shareReplay({ bufferSize: 1, refCount: false })`. Failed requests are not cached. It backs reference data: work-queue counts (one request for the header and the tabs), portfolio goals and news, plus the account detail, which the title and data resolvers both need and which makes returning to an account instant. Lists are not cached: they depend on filters, change after writes and are cheap, so they are always fetched fresh, and `switchMap` drops stale responses.
- **Invalidation:** a mutation invalidates the keys it makes stale, and readers that use `ApiCache.watch()` refetch on their own. Marking a task completed invalidates the work-queue counts, so the header's open-task count and the tab badge both update without knowing about each other. Shared keys live in `core/api/cache-keys.ts`.
- **Errors:** the error interceptor maps every failure to an `AppError` with a kind (`network`, `unauthorized`, `forbidden`, `not-found`, `conflict`, `validation`, `server`, `unknown`) and a user-facing message, then shows one toast. 5xx responses never leak server text. Retries happen inside the error handler, so the user sees one toast after the last attempt. Requests that show their errors inline (form submits, the uniqueness check) opt out with the `SKIP_ERROR_TOAST` context token. The error is rethrown, so stores can roll back and forms can show field errors.
- **Loading, empty and error states per section:** each widget and account section loads independently. If one request fails, only that section shows an error with _Try again_, and the rest of the page keeps working. Reloads keep the current rows visible but dimmed (`aria-busy`) instead of flashing skeletons.
- **No leaks:** stores subscribe through `rxMethod` (cleaned up with the store); components that subscribe to long-lived streams use `takeUntilDestroyed()`; template data comes from signals, not manual subscriptions.

## Forms

The policy editor is a **dialog opened by a route** (`/accounts/:id/policies/new` and `/policies/:policyId/edit`), so it can be deep-linked, guarded with `policy:write` and closed with Back. Rationale: [ADR 0005](docs/wiki/decisions/0005-routed-policy-dialog.md); details: [forms](docs/wiki/forms.md).

- **Typed Reactive Forms** (`NonNullableFormBuilder`). Sync rules: required fields, 7–8 digit policy number, non-negative premiums, loss ratio 0–200, and a group validator for the policy period (an active policy needs both dates; expiration after effective).
- **Async uniqueness check:** `timer(400)` + `switchMap` to `/policies/check-unique`. Angular cancels the previous check on each keystroke, so the timer acts as the debounce. The policy's own number is skipped. If the check can't reach the server, the field stays valid and the server's 409 still guards against duplicates.
- **Error UX:** errors appear after blur or a submit attempt, with `aria-invalid` and `aria-describedby`. An invalid submit focuses the first invalid field. The submit button shows _Saving…_ and ignores repeated clicks (`exhaustMap`).
- **Optimistic update and rollback:** the new or edited row appears in the table at once, marked _Saving…_. If the save fails, the row is removed or restored, the dialog stays open with the user's input, an alert explains what happened, and server field errors (409/422) land on their fields.
- **Reproduce the rollback:** avatar menu → _Simulate API errors_, then add a policy or apply a recommendation.

The brief requires Reactive Forms, so Signal Forms (the newer API) are not used here.

## Roles and permissions

Two mock roles, `underwriter` and `viewer`, map to permissions (`account:read`, `task:update`, `policy:write`, `recommendation:apply`, `message:reply`) in `core/auth/permissions.ts`. Code checks permissions, never roles. They are enforced in three places:

1. **UI:** `session.can('policy:write')` hides write actions for viewers.
2. **Routes:** `requirePermission()` (CanActivate) sends viewers from the policy editor to a 403 page with a toast.
3. **API:** the mock API reads the role from the bearer token and answers 403 to a viewer's writes, so the UI is not the only line of defence.

## Accessibility and responsive layout

- Landmarks, a skip link, one `h1` per page, and no skipped heading levels. Each section is a region named by its heading.
- Every interactive element is a native `<button>` or `<a>` with an accessible name, and every focused element shows a visible focus ring. Tabs use arrow keys, Home and End (Angular Aria). Menus and the dialog trap and return focus (CDK). After a page change, focus moves to `<main>`.
- Charts are SVG with `role="img"` and a sentence as their label. Colour is never the only signal: loss-ratio badges show the number, and winnability dots come with text.
- Six mockup colours failed WCAG AA contrast and were moved to the nearest passing shade ([table](docs/wiki/ui-foundations.md#contrast-adjustments-wcag-aa)).
- `prefers-reduced-motion` disables transitions, animations and the page cross-fade.
- **Responsive from 768 px up:**
  - Below 1400 px the work queue takes the full width.
  - Below 960 px the header greeting takes its own row.
  - Wide tables scroll inside their cards. The account metrics scale with their card (container query units).
- **How it was checked:**
  - `e2e/a11y.spec.ts` runs axe on every route at 1440 and 768 px and fails on any violation (WCAG 2.2 A/AA plus best-practice rules, moderate issues included) and on horizontal page overflow.
  - `e2e/keyboard.spec.ts` drives the skip link, tabs, menus and the dialog with the keyboard only.
  - I also did manual walks at 1920, 1440, 1024 and 768 px.

## Testing

| Layer | Count               | What it covers                                                                                                                                                                                                                                            |
| ----- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit  | 108 tests, 24 files | HTTP pipeline (token, retry, one toast), `AppError` mapping, toasts, cache, guard, URL ↔ query parsing, request cancellation, store rollbacks, resolver outcomes, policy math, validators (fake timers for the debounce), form behaviour, tabs, paginator |
| API   | 9                   | the mock API contract the app relies on: auth, roles, pagination headers, uniqueness, validation, fault injection                                                                                                                                         |
| E2E   | 31 (+9 at 768 px)   | happy paths on both screens, URL state across reload, optimistic rollback under simulated errors, viewer restrictions, add-policy flow, scroll and focus after navigation, axe sweep, keyboard-only paths                                                 |

Component tests use Angular Testing Library's zoneless entry and query by role and label, so they also exercise accessible names. There are no snapshot tests. Tests that change data reset the mock API first, and Playwright runs on one worker so a reset can't land in the middle of another test. More: [testing](docs/wiki/testing.md).

## CI and delivery

- **GitHub Actions** (`.github/workflows/ci.yml`) on every pull request and push to `main`. One job runs format check, lint, typecheck, unit tests, API tests, build and the docs check. A second job runs Playwright and uploads the report. Actions are pinned by commit SHA.
- **Vercel** builds a preview for each pull request and deploys `main` to production. The mock API ships as a serverless function (`api/index.mjs`) behind the same `/api` path ([ADR 0002](docs/wiki/decisions/0002-mock-api-and-hosting.md)).
- **Dependencies:** exact versions only, no release younger than 7 days, npm install scripts denied by default (`allowScripts`). TypeScript stays on 6.0 because npm's `latest` (7.x) is not supported by Angular 22.3.
- **History:** one pull request per stage (setup, mock API, core shell, dashboard, account, forms, accessibility, README), each with a few Conventional Commits.

## Deviations from the mockups

Where the mockups contradict themselves or the data, the app follows the data and states the rule. Each deviation and why:

1. **Typos** ("Prorerty", "Meduim", "DESICION SUPPORT", "Risks Models") are corrected.
2. **Message text** with a double-escaped entity (`client&#39;s`) is decoded when the DTO is mapped and rendered as plain text, never through `innerHTML`.
3. **Dates** use one format, `MM/dd/yyyy`. The mockups mix `04/16/2025`, `13/03/2026` and `6/30/2026`.
4. **Winnability dots** encode the level (4/3/2/1) and come with text. In the mockups all four are filled for every level.
5. **Policies table totals** are computed from the rows, with the formulas under the table: rate change compares renewal and expiring premium of renewing policies, and loss ratio is weighted by expiring premium. The mockup's 6.9 % and 58.3 % don't follow from its rows.
6. **Policy cards, table and exposure** come from the same API data. The mockup has a Property card without a table row. Umbrella is left out of the exposure split as an excess layer, which reproduces the mockup's 71.4 / 20 / 8.6 (rule in `policy-math.ts`).
7. **Premium Growth** shows $875K vs a $1.3M target, in scale with the account. The mockup says $123M vs $150M for an account of about $1M.
8. **"Me" rows** show the current user's initials. The mockup shows "MK" for Arthur Reed.
9. **The account logo** is an initials avatar. The mockup's image is a watermarked stock preview.
10. **Navigation** shows named sections instead of five identical "Admin" items. The overflow arrows appear only when the pills don't fit.
11. **Loss-ratio colours** switch at 35 % and 65 % (green, amber, red), in one tested function. The mockups use the colours without stating thresholds.
12. **Contrast:** six colour pairs that fail WCAG AA, for example white on `#3B82F6` buttons (3.7:1), use the nearest passing shade ([table](docs/wiki/ui-foundations.md#contrast-adjustments-wcag-aa)).
13. **Open tasks:** "You have 12 open tasks" and the _Assigned to me (12)_ badge count open items and drop to 11 when a task is marked completed. The list still shows completed items, as in the mockup, where a completed row sits under the same "12".

## AI tools and where they were used

I used **Claude Code** (Anthropic's coding agent) as an implementation partner and kept the engineering decisions, the review and the quality bar on my side. Setting up guardrails for the agent was part of the work, because they are what keep AI-written code consistent and reviewable.

**My part:**

- **Scope and plan:** eight stages, one pull request each, with the trade-offs agreed before any code was written.
- **Architecture:** `core/shared/features` boundaries enforced by ESLint; page-scoped SignalStores with the URL as the source of truth; the interceptor chain and `ApiCache`; the routed policy dialog; checks by permission instead of role. Each decision and its rejected alternatives is an ADR in `docs/wiki/decisions/`.
- **UX and accessibility calls:** per-section loading and error states, optimistic updates with rollback, focus management, the contrast fixes and the deviations from the mockups above.
- **Review and QA:** I checked every stage in its Vercel preview before merging it and sent back what I found, for example the scroll position on filter changes and the alignment of form fields.

**The agent's part:** writing components, stores, the mock API and tests to that plan; extracting the design tokens and icons from the SVG mockups; running screenshot comparisons with the mockups, axe audits and keyboard-only walks; drafting the docs.

**Guardrails:**

- `CLAUDE.md` and `AGENTS.md` hold the project rules; `docs/wiki/` explains how each area works and why.
- `npm run docs:check` runs in CI and in a commit hook, so documented code can't change without its wiki page.
- Strict TypeScript, ESLint boundaries, unit, API and e2e tests and axe checks run in CI on every pull request.
- The Angular CLI MCP server gives the agent the docs for the installed Angular version.

Details: [tooling](docs/wiki/tooling.md#ai-tooling). No design-to-code generators (Figma-to-code, Locofy, Anima) were used; the layout was built from the SVG source.

## Done, not done, next steps

**Done:**

- Everything in _What needs to be implemented_ and Required features A–H.
- Routed policy dialog, grouping in both tables, per-section error handling, and RBAC enforced on the API too.
- Strict accessibility checks, the AI-ready docs layer, and the deviations from the mockups above, each with its reason.

**Not done (out of scope for this release):**

- The other Decision-support analyses, Risk Assessment and Documents & Compliance tabs. They show an "outside this release" state.
- The accounts list page and the remaining nav sections. These are "coming soon" pages; _My accounts_ on the dashboard covers the list.
- The compliance "See history →" link from the mockup.
- A layout below 768 px. The mockups have no mobile design.
- Real authentication: the role is a mock token stored in `localStorage`.
- i18n and SSR. The app is behind a login, so SSR would not pay off.

**Next steps if this became production code:**

- Real auth (OIDC) with permissions from the token. The UI already checks permissions, not roles, so the UI code would not change.
- `httpResource` for simple read-only widgets.
- Signal Forms once the team is ready to move off Reactive Forms.
- Keep the row-actions column of the 12-column accounts table visible while scrolling (a sticky column) on screens narrower than about 1700 px.
- Virtual scrolling if the lists grow past a few hundred rows.
- A visual regression suite built from the screenshot scripts.

## Time spent

About 9 hours on 3 December 2026, from reading the brief to this README, within the suggested 8–12 hour timebox. That includes about an hour of planning and a review of each stage in its preview deployment. The AI workflow above is what made this scope fit into the timebox. The git history shows the order of the work, one pull request per stage.

## Project docs

- [`docs/wiki/index.md`](docs/wiki/index.md): one page per area (architecture, core, dashboard, account, forms, mock API, UI foundations, testing, tooling, gotchas) and five ADRs.
- [`CLAUDE.md`](CLAUDE.md): rules for anyone, human or agent, changing the code.
