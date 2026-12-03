# Underwriting Workbench: agent guide

Read this file first, then the wiki: **`docs/wiki/index.md`** (one line per page). Open only the pages for the area you are changing.

- **Code wins.** If the wiki contradicts the source, trust the code and fix the wiki in the same change.
- **Docs ship with code.** Update the affected wiki pages in the same PR and add an entry to `docs/wiki/log.md`. Run `/update-wiki` before opening a PR.
- `npm run docs:check` runs in CI and in a pre-commit hook for Claude Code (`.claude/settings.json`). It fails when a page points to a missing file, a page is not in the index, or documented code changed while neither its page nor `log.md` did.

## Project

Angular test assignment: an insurance underwriting workbench with two screens (Dashboard and Account) built from SVG mockups, running against a json-server mock API. The requirement-to-code map lives in `README.md`.

Stack: Angular 22.3 (standalone, zoneless, OnPush by default), NgRx SignalStore, RxJS 7, Angular CDK + Angular Aria, SCSS, Vitest + Angular Testing Library, Playwright + axe. Node 24, TypeScript 6.0.

| Command                           | What it does                          |
| --------------------------------- | ------------------------------------- |
| `npm run start:all`               | mock API (:3001) + dev server (:4200) |
| `npm start` / `npm run start:api` | dev server only / mock API only       |
| `npm test` / `npm run test:watch` | unit tests (Vitest)                   |
| `npm run test:api`                | mock API contract tests               |
| `npm run e2e`                     | Playwright tests (starts the app)     |
| `npm run lint` / `npm run format` | ESLint / Prettier                     |
| `npm run typecheck`               | tsc for scripts, mock API, e2e        |
| `npm run seed`                    | regenerate the mock data              |
| `npm run docs:check`              | wiki consistency check                |

## Workflow

1. **Plan before code** for anything larger than a one-file change. Name the alternatives you rejected and why; that reasoning goes into the PR description or an ADR in `docs/wiki/decisions/`.
2. **Small steps.** One logical change per commit, Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `ci:`, `build:`).
3. **Verify before calling it done:** `npm run lint && npm test && npm run build`. For UI, open the screen in a real browser at 1440 px and 1024 px and walk it with the keyboard only. Ask yourself: would a staff engineer approve this?
4. Never commit, push or open PRs unless asked. Never bypass hooks (`--no-verify`).

## Architecture

Enforced by ESLint (`boundaries/dependencies` in `eslint.config.js`). Details: `docs/wiki/architecture.md`.

```
src/app/
  core/               app-wide singletons: http, auth/session, errors, notifications, layout shell
  shared/             presentational components, charts, pipes, pure utils (no app state)
  features/<name>/
    data-access/      API services + store
    ui/               presentational components (inputs/outputs only)
    <name>.page.ts    container that wires the store to the ui
    <name>.routes.ts  lazy routes, guards, resolvers
  app.ts, app.config.ts, app.routes.ts   composition root
```

- A feature never imports another feature. `shared` never imports `core` or `features`.
- Feature stores are provided in the page component's `providers`, never in root.

## Angular rules

Based on the `ng new --ai-config` guidance, adjusted for this project.

- Standalone only. Do not set `standalone: true` or `changeDetection` (OnPush is the default in v22).
- `input()` / `output()` / `model()`; `computed()` for derived state; `linkedSignal()` only when derived state must also be writable.
- `inject()` instead of constructor injection. Root singletons use `@Service()`.
- `host: {}` instead of `@HostBinding` / `@HostListener`. `[class.x]` / `[style.x]` instead of `ngClass` / `ngStyle`. Never import `CommonModule`.
- Native control flow. Every `@for` tracks a stable id (`track item.id`), never `$index` for entity lists.
- **Forms: typed Reactive Forms (`NonNullableFormBuilder`).** The assignment requires them, so do not use Signal Forms here even though the generic Angular guidance prefers them.
- No experimental or developer-preview APIs (lint enforces this).

```ts
// ✅ Derived state is computed
readonly total = computed(() => this.policies().reduce((sum, p) => sum + p.premium, 0));

// ❌ Derived state copied by hand
effect(() => this.total.set(this.policies().reduce((sum, p) => sum + p.premium, 0)));
```

```ts
// ✅ Async work lives in the store (rxMethod + switchMap); components read signals
readonly accounts = this.store.accounts;

// ❌ Subscribing in a component and copying into a field
this.api.list().subscribe((rows) => (this.rows = rows));
```

## Data and state

- The **URL is the source of truth** for list query state (filters, sort, page, active tab). Change it by navigating; the store derives the query from the query params.
- API services map DTOs to domain models. Components never see DTOs.
- Operators by intent: `switchMap` for reads ("last request wins"), `mergeMap` for independent writes, `exhaustMap` for submit buttons. Reference data goes through `ApiCache` (`shareReplay` + TTL) and is invalidated after mutations.
- Pages are containers: they provide the stores, connect URL-derived signals (`store.connect(computed(...))`) and pass values to presentational `ui/` components. Example: `docs/wiki/dashboard.md`.
- Errors: an interceptor maps `HttpErrorResponse` to an `AppError` and shows a toast. Requests that show their error inline (form submit, async validators) set the `SKIP_ERROR_TOAST` HttpContext token. Permissions: `inject(Session).can('policy:write')`, never role checks. Details: `docs/wiki/core.md`.
- No hardcoded data arrays in components. All data comes from the mock API (`docs/wiki/mock-api.md`).
- The mock API is part of the contract: if the app needs a new field or endpoint, change `mock-api/` (and `npm run seed`), its contract tests and the wiki page in the same PR.

## UI, styling, accessibility

- Components use design tokens (CSS custom properties in `src/styles/_tokens.scss`), never raw hex values. Buttons use the global `.btn` classes; icons use `<app-icon name="…">` (sprite in `public/icons/`). Details: `docs/wiki/ui-foundations.md`.
- Everything must pass axe and WCAG AA: contrast, visible `:focus-visible`, an `aria-label` on every icon-only button, native `<button>` / `<a>` for interactive elements, focus returned after dialogs close.
- Charts are SVG components in `shared/charts` with `role="img"` and a text `aria-label`.

## Testing

- Unit: Vitest + `@testing-library/angular/zoneless` (the app is zoneless). Query by role or label, not CSS selectors. `HttpTestingController` for HTTP; `vi.useFakeTimers()` for debounce.
- Test what can break: pure logic, stores, interceptors, guards, validators, key interactions. No snapshot tests.
- E2E: Playwright happy paths with an axe check, in `e2e/`. Tests that change data start with `POST /api/__reset`.

## Dependencies

- Exact versions only (`.npmrc` has `save-exact=true`). Do not add a release younger than 7 days.
- Ask before adding any new dependency.
- TypeScript stays on 6.0.x: npm `latest` is 7.x, which Angular 22.3 does not support.
- npm install scripts are denied in `package.json#allowScripts`; approve one only if a package fails without it.

## Don'ts

- Don't use `any`; use `unknown` and narrow.
- Don't disable a lint rule inline without a comment explaining why.
- Don't "fix" deliberate decisions recorded in `docs/wiki/gotchas.md` or `docs/wiki/decisions/`.
- Don't write anything but English in code, comments, commits and docs (assignment rule).
