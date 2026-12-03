---
name: Gotchas
description: Non-obvious decisions and traps, recorded as Mistake / Fix / Why
files: []
updated: 2026-12-03
---

# Gotchas

Only real problems hit on this project. Each entry: **Mistake**, **Fix**, **Why**.

## Tooling

### TypeScript 7 is npm `latest`, Angular 22.3 needs 6.0

- **Mistake:** `npm i -D typescript@latest` installs 7.x and the build breaks.
- **Fix:** keep `typescript` pinned to 6.0.x.
- **Why:** `@angular/compiler-cli@22.3` declares `typescript >=6.0 <6.1`.

### npm 11 warns about install scripts on every install

- **Mistake:** approving every package listed by `npm install-scripts ls`.
- **Fix:** the packages that don't need their scripts are denied in `package.json#allowScripts`.
- **Why:** esbuild and friends ship prebuilt binaries; running fewer third-party scripts means less supply-chain risk.

### `eslint-plugin-boundaries` element patterns match folders

- **Mistake:** classifying root files with an element pattern like `src/app/*.ts`, or with `src/app`, which swallows every file below it (feature-to-feature imports then pass).
- **Fix:** classify only `core`, `shared` and `features/*`; leave the composition root unclassified.
- **Why:** element descriptors describe folders; a parent-folder element captures all nested files.

### json-server v1 cannot host this API

- **Mistake:** following the assignment's `npx json-server ./seed.json` with the current v1 beta.
- **Fix:** json-server 0.17.4 used programmatically (see [ADR 0002](decisions/0002-mock-api-and-hosting.md)).
- **Why:** v1 has no custom routes, middleware, delay or programmatic API, so `GET /policies/check-unique` is impossible.

### `jsonServer.defaults()` serves `public/`

- **Mistake:** using `jsonServer.defaults()` for the usual middleware bundle.
- **Fix:** register only `bodyParser`, our middleware and the router.
- **Why:** defaults always adds `express.static('./public')`, which is the Angular assets folder in this repo.

### `@axe-core/playwright` pulls a second `playwright-core`

- **Mistake:** installing it next to `@playwright/test` without a pin.
- **Fix:** `overrides.playwright-core` in `package.json` matches the `@playwright/test` version.
- **Why:** two copies make `new AxeBuilder({ page })` fail type-checking, and the newer copy was younger than 7 days.

## Design assets

### The account logo in the mockup is a watermarked stock image

- **Mistake:** extracting the embedded PNG from the SVG mockup and shipping it.
- **Fix:** accounts have `logoUrl: null` and the UI shows initials.
- **Why:** the image is a Shutterstock preview with the watermark hidden by the circular crop; it is not licensed for use.

## CSS and accessibility

### Visually hidden text made the dashboard 586 px too wide at 768 px

- **Mistake:** `.table-scroll { overflow-x: auto }` without a position. The accounts table has visually hidden cell text (`position: absolute`), and its containing block was outside the scroll container.
- **Fix:** `position: relative` on every scroll container, so it becomes the containing block and clips that text.
- **Why:** overflow clips only descendants whose containing block is the scroll container or inside it. The 1 px hidden spans sat at their static position at the far right of the table and stretched the document. The probe that only checked unclipped elements missed them; `scrollWidth` did not.

### axe "incomplete" results are not failures

- **Mistake:** reading "0 violations" as "nothing to fix". `aria-label` on a plain `<span>` with text, for example, is reported as _incomplete_ (needs review), not as a violation.
- **Fix:** read the incomplete list during audits; the `<span aria-label="not set">` became decorative text plus visually hidden text.
- **Why:** axe flags as incomplete what it cannot decide automatically. The rest of that list here is expected: glyph-only buttons (⋮, ×, →), nav pills scrolled out of view, `th-has-data-cells` on `rowgroup` headers, and `aria-hidden-focus` on the CDK focus-trap anchors.

### scrollIntoView() on a nav pill scrolled the whole page

- **Mistake:** `MainNav` revealed the active pill with `scrollIntoView({ block: 'nearest' })` after every navigation.
- **Fix:** scroll the pill list itself (`list.scrollLeft`), never the window.
- **Why:** `scrollIntoView` scrolls every scrollable ancestor, the window included. After a sort or a page change far down the dashboard, the window jumped up to the nav. The router's own scroll-to-top hid this until query-only navigations stopped scrolling.

### The CDK dialog makes window.scrollY read 0

- **Mistake:** asserting `window.scrollY` while the policy dialog is open.
- **Fix:** compare an element's `getBoundingClientRect().top` instead, and query it by id: the dialog hides the page from the accessibility tree, so role queries can't reach it.
- **Why:** the CDK's block scroll strategy fixes `<html>` at `top: -scrollY` while a dialog is open. The page stays visually in place and the position comes back on close.

## Angular

### The router's 'enabled' scroll restoration scrolls to the top on query-only changes

- **Mistake:** `withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })`. Every filter, sort, page or tab change and every routed dialog jumped to the top, even typing in the table search.
- **Fix:** `'disabled'` plus `providePageScrolling()` (`core/layout/page-scroll.ts`), which reads the router's `Scroll` events: restore on Back/Forward, top only for a different page (`isSamePage`), anchors left to the router.
- **Why:** the router can't tell a filter change from a new page; it scrolls on every forward navigation. Angular 22 also accepts `scroll: 'manual'` per navigation, but each call site would have to remember it.

### DatePipe reads date-only strings as local dates

- **Mistake:** setting `DATE_PIPE_DEFAULT_OPTIONS.timezone` to `UTC` so "2025-04-28" wouldn't shift.
- **Fix:** no timezone override (`app.config.ts`).
- **Why:** unlike `new Date('2025-04-28')`, DatePipe parses a date-only ISO string as local midnight; formatting that in UTC moved every date one day back east of Greenwich (04/27). Caught by comparing the dashboard with the mockup.

### Aria tab panels are all "visible" in jsdom

- **Mistake:** `screen.getByRole('tabpanel')` in a component test; it finds every panel.
- **Fix:** query the panel by its name, which comes from its tab: `getByRole('tabpanel', { name: /assigned to me/i })`.
- **Why:** inactive panels are hidden in a real browser (the e2e finds one), but jsdom doesn't apply that, so all of them are in the accessibility tree.

### Templates can't use `as const`

- **Mistake:** `@for (d of ['asc', 'desc'] as const; …)` to get a literal type.
- **Fix:** a typed field on the component (`directions: readonly SortDirection[]`).
- **Why:** the template parser doesn't support TypeScript assertions.

### Stroke icons render black from the sprite

- **Mistake:** moving icons into `<symbol>`s without the `fill="none"` that sat on each source `<svg>` root.
- **Fix:** `app-icon` sets `fill: none` on its `<svg>`; inherited into the `<use>` tree, overridden by explicit fills.
- **Why:** SVG's initial fill is black, so every shape that only set a stroke was filled.

### E2E can't find content inside `@defer (on viewport)`

- **Mistake:** `getByRole('table').scrollIntoViewIfNeeded()` for a deferred table; the element doesn't exist yet, so the call waits until timeout.
- **Fix:** scroll the always-present section (`#policies-table`) into view, then assert on the content.
- **Why:** the deferred block renders only when its placeholder enters the viewport.

### E2E tests that change data flake on a reused server

- **Mistake:** a test that applies a recommendation passed once and failed on the next local run.
- **Fix:** call `POST /api/__reset` at the start of tests that change data.
- **Why:** locally Playwright reuses the running mock API, whose in-memory data keeps earlier changes; CI starts fresh, so it hid the problem.

### `'..'` from a multi-segment route path drops one URL segment

- **Mistake:** closing the editor with `router.navigate(['..'], { relativeTo: route })` from `policies/new`.
- **Fix:** `router.navigate(['.'], { relativeTo: route.parent })`.
- **Why:** relative navigation works on URL segments; the user landed on `/accounts/103/policies`, which doesn't exist. Found by the e2e test.

### Async validation doesn't re-render a zoneless template

- **Mistake:** reading `control.pending` / `control.errors` in the template and expecting "Checking…" to disappear.
- **Fix:** read `toSignal(form.statusChanges)` in the template (the form's `status` signal).
- **Why:** without zone.js only signals and DOM events schedule change detection; an HTTP-backed validator finishing is neither.

### Playwright `getByLabel(/^…/)` can miss labels

- **Mistake:** `getByLabel(/^Renewal premium/)` matched nothing.
- **Fix:** use a string (`getByLabel('Renewal premium')`), which matches normalised text.
- **Why:** the label's raw text starts with the template's line break, so an anchored regex fails.

### Moving focus on every NavigationEnd breaks filter inputs

- **Mistake:** focusing `<main>` on each `NavigationEnd` for screen-reader users.
- **Fix:** compare the path without query string and move focus only when it changes (`core/layout/shell.ts`).
- **Why:** filters, sorting and pagination are query-param navigations; focus would jump away while typing.

### CDK menus can't be styled from the component

- **Mistake:** styling `.menu` in `header.scss` (or through `::ng-deep`).
- **Fix:** global `src/styles/_menu.scss`, which also includes the CDK overlay structural styles.
- **Why:** menus render in the overlay container at the end of `<body>`, outside the component's view and emulated encapsulation.

### `angular.json` styles need a `.css` path for packages

- **Mistake:** adding `"@fontsource-variable/manrope"` to `styles`.
- **Fix:** `"@fontsource-variable/manrope/index.css"`.
- **Why:** the builder schema requires a stylesheet extension; package-relative paths are still resolved from `node_modules`.

### `aria-label` on a button that shows text fails axe

- **Mistake:** `aria-label="Account menu for Arthur Reed"` on the avatar button that shows "AR".
- **Fix:** decorative initials plus visually hidden text inside the button.
- **Why:** WCAG 2.5.3 (Label in Name): voice-control users say what they see.

### The generated agent guidance prefers Signal Forms

- **Mistake:** following the generic `ng new --ai-config` advice and building forms with Signal Forms.
- **Fix:** use typed Reactive Forms (`CLAUDE.md` overrides this).
- **Why:** the assignment explicitly requires Reactive Forms with sync and async validators.

### Testing Library has a separate zoneless entry

- **Mistake:** importing `render` from `@testing-library/angular` in a zoneless app.
- **Fix:** import from `@testing-library/angular/zoneless`.
- **Why:** the default entry is built around zone.js change detection.
