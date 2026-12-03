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
| E2E       | Playwright (Chromium, 1440×900), `@axe-core/playwright`                 | `npm run e2e`      |
| API       | `node:test` against `createMockApi()` on an ephemeral port              | `npm run test:api` |

- `src/test-setup.ts` registers the jest-dom matchers; `angular.json` points the test target's `setupFiles` at it.
- `playwright.config.ts` starts `npm start` as its web server, reuses a running one locally, retries once in CI and keeps traces and screenshots on failure.
- `mock-api/app.test.mjs` pins the API contract the app relies on: auth, pagination headers, counters, uniqueness, validation, roles and fault injection.
- `e2e/smoke.spec.ts` checks that the shell renders and that axe reports no serious or critical violations.

## Decisions and rationale

- **Vitest** is the Angular 22 default runner; Karma is deprecated for new projects.
- **The zoneless Testing Library entry** matches the zoneless app: it waits on Angular's own stability instead of patching zone.js.
- **Queries by role and label** test what users and assistive technology see, so the tests double as accessibility checks.
- **axe in e2e** catches contrast and ARIA problems on real rendered pages, which jsdom cannot.

## How to verify

1. `npm test`: all specs pass.
2. `npm run e2e`: the smoke test passes (run `npx playwright install chromium` once).

## See also

- [Tooling and delivery](tooling.md)
