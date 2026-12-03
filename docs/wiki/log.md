# Wiki log

Newest first. Format: `## [YYYY-MM-DD] <add|update|remove> | <branch> — <summary>`, then the pages touched.

## [2026-12-03] update | fix/ux-review — scroll and focus after navigation, routed dialog history, icons, final review fixes

Updated pages: core (scroll policy, anchor focus, header search, nav pill scrolling, reset item, Account not found), dashboard (header search target, paging scroll), forms (dialog close goes back, field layout, select chevron), account (Account not found), ui-foundations (UI glyph icons), testing (navigation spec, same-page spec, duplicate axe checks removed), gotchas (router scroll restoration, scrollIntoView, CDK block scroll), plus fixes from a code review: forms (no closing mid-save, cancelled save rolls back), core (cache eviction, reset in DemoSettings, `ApiCache.watch` and real invalidation), dashboard and mock-api (open-task counts)

## [2026-12-03] update | docs/readme — README, screenshots, work queue and policies table fit at 1440 px

Updated pages: dashboard (queue layout below 1400 px, verify steps), account (policies table headers), ui-foundations (table widths), testing (communication spec row, missed in the previous entry)

## [2026-12-03] update | feat/a11y-responsive — strict axe sweep at 1440 and 768 px, keyboard e2e, overflow and semantics fixes

Updated pages: testing (a11y and keyboard specs, tablet project), ui-foundations (accessibility rules, new Responsive layout section), gotchas (new CSS and accessibility section), account, dashboard, core

## [2026-12-03] add | feat/forms — policy editor, replies, focus rule for child routes

Updated pages: index, forms (new), decisions/0005-routed-policy-dialog (new), account, core, testing (one e2e worker), tooling, ui-foundations, gotchas

## [2026-12-03] add | feat/account — account page, charts, mock API reset

Updated pages: index, account (new), mock-api, testing, ui-foundations, tooling, gotchas. Architecture page unchanged: app.routes.ts only swapped the accounts placeholder for the feature's lazy routes.

## [2026-12-03] add | feat/dashboard — dashboard feature, request cache, shared UI primitives

Updated pages: index, dashboard (new), decisions/0004-state-management (new), core, ui-foundations, testing, gotchas, architecture

## [2026-12-03] add | feat/core-shell — core layer, UI foundations, app shell

Updated pages: index, core (new), ui-foundations (new), decisions/0003-ui-primitives (new), architecture, testing, gotchas. Tooling page unchanged: the new runtime dependencies (@angular/cdk, @fontsource-variable/manrope) are documented in ui-foundations and ADR 0003.

## [2026-12-03] add | feat/mock-api — mock API, seed generator, Vercel function

Updated pages: index, mock-api (new), decisions/0002-mock-api-and-hosting (new), tooling, testing, gotchas

## [2026-12-03] add | chore/project-setup — initial wiki

Updated pages: index, architecture, tooling, testing, gotchas, decisions/0001-angular-22-zoneless-csr
