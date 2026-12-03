---
name: Testing
description: Unit, component and e2e test setup and what each layer covers
files:
  - src/test-setup.ts
  - src/**/*.spec.ts
  - playwright.config.ts
  - e2e/
  - mock-api/app.test.mjs
updated: 2026-12-03
---

# Testing

## Overview

Three layers. Logic and services get unit tests, interactive components get Testing Library tests, and the main user journeys get Playwright tests with an accessibility scan.

## How it works

| Layer     | Tooling                                                                 | Runs with          |
| --------- | ----------------------------------------------------------------------- | ------------------ |
| Unit      | Vitest through `@angular/build:unit-test`, jsdom                        | `npm test`         |
| Component | Angular Testing Library (`@testing-library/angular/zoneless`), jest-dom | `npm test`         |
| E2E       | Playwright (Chromium 1440×900; axe sweep also at 768×1024), axe-core    | `npm run e2e`      |
| API       | `node:test` against `createMockApi()` on an ephemeral port              | `npm run test:api` |

- `src/test-setup.ts` registers the jest-dom matchers; `angular.json` points the test target's `setupFiles` at it.
- `playwright.config.ts` starts `npm start` as its web server, reuses a running one locally, retries once in CI and keeps traces and screenshots on failure.
- `mock-api/app.test.mjs` pins the API contract the app relies on: auth, pagination headers, counters, uniqueness, validation, roles and fault injection.
- `playwright.config.ts` starts two web servers: the mock API (port 3001, 0–50 ms latency) and the dev server.
- `e2e/forms.spec.ts`: add a policy end to end (taken number flagged, row and TOTAL (5) appear, axe on the dialog), failed save keeps the dialog and input, viewer blocked from the editor URL, reply marks the message responded.
- `e2e/account.spec.ts`: navigation from the dashboard, computed totals, optimistic Apply with rollback under simulated errors, viewer role, "Account not found" for unknown accounts.
- **E2E data**: tests that change data call `POST /api/__reset` first, so reruns against a reused local server behave the same as CI's fresh server. The suite runs on one worker so a reset can never land in the middle of another test.
- `e2e/dashboard.spec.ts`: filter, sort and reload restore state from the URL; debounced search; queue tabs; completing a task lowers the open-task count in the header and on the tab; viewer role hides write actions.
- `e2e/navigation.spec.ts`: sorting keeps the scroll position and paging brings the table top back; the policy dialog leaves the page in place and Back after closing doesn't reopen it; the header search lands on My accounts with focus; in-page links move focus to their section.
- `e2e/a11y.spec.ts` sweeps every route (dashboard, grouped dashboard, account, both policy dialogs, placeholders, 403, 404, unknown account). It scrolls so deferred sections render, then fails on **any** axe violation (WCAG 2.2 A/AA and best-practice rules, moderate impact included) and on horizontal page overflow. The `tablet` project (768×1024) runs only this spec; `desktop` runs everything.
- `e2e/keyboard.spec.ts` uses key presses only: the skip link focuses `<main>` and the next Tab lands on the queue tabs; arrow keys select a tab and update the URL; Escape closes a CDK menu and returns focus to its trigger; the policy dialog takes focus on its first field, keeps it inside through 20 Tabs and gives it back to "+ New policy" on Escape.
- `e2e/smoke.spec.ts` covers the shell: greeting loaded from the API, `aria-current` on the active section, role switching that survives a reload, and the 404 page and its title.

### What the unit tests cover so far

| Spec                                                                            | Behaviour                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/api/http-pipeline.spec.ts`                                                | token only for API calls, demo fault header, GET retry with backoff, no retry for writes, one toast, `SKIP_ERROR_TOAST`                                                                                                                              |
| `core/errors/app-error.spec.ts`                                                 | status → error kind, which messages reach the user                                                                                                                                                                                                   |
| `core/notifications/toasts.spec.ts`                                             | dedupe window, pause/resume, max visible                                                                                                                                                                                                             |
| `core/auth/*.spec.ts`                                                           | role persistence, guard redirect for viewers                                                                                                                                                                                                         |
| `core/layout/**/*.spec.ts`, `app.spec.ts`                                       | greeting and fallback, role menu, nav `aria-current`, landmarks and skip link                                                                                                                                                                        |
| `shared/util/*.spec.ts`                                                         | initials; compact currency, percents and loss-ratio bands                                                                                                                                                                                            |
| `shared/ui/paginator/paginator.spec.ts`                                         | page list with gaps, range summary, `aria-current`, page change                                                                                                                                                                                      |
| `core/api/api-cache.spec.ts`                                                    | in-flight sharing, TTL, failures not cached, invalidation, watchers refetch after invalidation                                                                                                                                                       |
| `features/dashboard/data-access/*.spec.ts`                                      | URL ↔ query parsing and fallbacks, json-server params, sort cycling, request cancellation (last request wins), error and retry, grouping                                                                                                             |
| `features/dashboard/ui/work-queue/work-queue.spec.ts`                           | Aria tabs with counts, keyboard navigation, "Me" rows                                                                                                                                                                                                |
| `features/account/data-access/*.spec.ts`                                        | policy math (totals, rate change, weighted loss ratio, exposure split), resolver outcomes (account, 404, other errors), cancellation on account switch, optimistic Apply rollback, per-section failure, save rollback on failure and on cancellation |
| `features/account/forms/*.spec.ts`                                              | date rules; async uniqueness (debounce with fake timers, cancellation, `excludeId`, unchanged number, unreachable check); form: errors and focus on submit, taken number, server errors keep input, `exhaustMap` ignores repeated submits            |
| `features/account/ui/communication/communication.spec.ts`                       | heading levels with and without grouping                                                                                                                                                                                                             |
| `core/layout/same-page.spec.ts`                                                 | which navigations count as the same page (focus and scroll stay)                                                                                                                                                                                     |
| `shared/charts/sparkline-geometry.spec.ts`, `shared/util/html-entities.spec.ts` | chart coordinates and paths; entity decoding returns text only                                                                                                                                                                                       |

## Decisions and rationale

- **Vitest** is the Angular 22 default runner; Karma is deprecated for new projects.
- **The zoneless Testing Library entry** matches the zoneless app: it waits on Angular's own stability instead of patching zone.js.
- **Angular bindings in component tests**: the zoneless Testing Library entry takes `bindings: [inputBinding(…), outputBinding(…)]` instead of `inputs` / `on`.
- **Queries by role and label** test what users and assistive technology see, so the tests double as accessibility checks.
- **axe in e2e** catches contrast and ARIA problems on real rendered pages, which jsdom cannot. The forms spec checks the filled dialog and fails on serious or critical issues; the route sweep is strict, so a moderate issue such as a duplicate landmark or a skipped heading level also fails the build.
- **Overflow is asserted, not eyeballed**: the 768 px sweep would have caught the hidden-text overflow described in [gotchas](gotchas.md) (verified by reverting the fix).

## How to verify

1. `npm test`: all specs pass.
2. `npm run e2e`: both projects pass (run `npx playwright install chromium` once).

## See also

- [Tooling and delivery](tooling.md)
