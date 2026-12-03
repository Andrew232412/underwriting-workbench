---
name: Account page
description: Account screen: resolver, per-section loading, policy aggregations, winnability charts, optimistic recommendations
files:
  - src/app/features/account/
  - src/app/shared/charts/
  - src/app/shared/util/html-entities.ts
  - e2e/account.spec.ts
updated: 2026-12-03
---

# Account page

## Overview

`/accounts/:accountId` shows one account: header and "Needs Attention", performance metrics, policy cards, lifecycle status and compliance, decision support (winnability), communication and the policies table with totals. The header data is resolved before the page renders; every other section loads, fails and retries on its own.

## How it works

```mermaid
sequenceDiagram
  participant R as Router
  participant Res as accountResolver
  participant C as ApiCache
  participant P as AccountPage
  participant S as AccountStore
  R->>Res: /accounts/103
  Res->>C: account(103)
  Note over C: title resolver asks too, one request
  C-->>Res: Account
  Res-->>P: input account
  P->>S: connect(account signal)
  par each section with its own switchMap
    S->>S: policies, messages, recommendations, winnability
  end
```

- **Resolver** (`account.resolver.ts`): loads only the account (what the header needs) so navigation stays fast. A 404 or a malformed id renders "Account not found" (the not-found page with `info: { missing: 'account' }`) while keeping the URL; other errors show a toast and cancel the navigation. `accountTitleResolver` names the tab from the same cached request.
- **Store** (`account.store.ts`, provided by the page): `connect()` takes the resolved account as a signal. Switching to another account reuses the component, resets the state, and every section's `switchMap` cancels the old account's requests.
- Policies, messages and recommendations are **entity collections** (`withEntities`), winnability is a `Loadable`. Search, filter and grouping for policies and messages are local UI state in the store; they are not shareable, so they stay out of the URL.

### Client-side aggregations (`policy-math.ts`)

| Value                 | Formula                                                                   |
| --------------------- | ------------------------------------------------------------------------- |
| Rate change (policy)  | renewal premium / expiring premium − 1; N/A for new business              |
| Column totals         | sums of the visible rows                                                  |
| Total rate change     | Σ renewal / Σ expiring over **renewing** policies − 1                     |
| Total loss ratio      | loss ratios weighted by expiring premium                                  |
| Exposure distribution | share of renewal premium per line, **excluding excess layers** (Umbrella) |

With the Maritime data the sums and the exposure split match the mockup exactly (71.4 / 20 / 8.6). The mockup's total rate change (6.9 %) and loss ratio (58.3 %) don't follow from any of these columns, so the table shows 5.4 % and 41.1 % and states the formulas under it.

### Sections

- **Header**: breadcrumbs (`aria-current="page"`), initials avatar (the mockup logo is a watermarked stock image), facts in a `<dl>`, "Needs Attention" actions linking to the relevant section anchors.
- **Performance metrics**: winnability level, loss ratio vs target, premium growth vs target, exposure bars (`MeterBar`). Each card is a size container, so its large figures scale with the card width; exposure rows share columns through `subgrid`.
- **Policy cards**: one per policy, horizontally scrollable (the list is focusable so keyboard users can scroll it), line icon and colour from `ui/line-style.ts`. The section's accessible name is "Policies summary" (hidden suffix) so it differs from the table's "Policies".
- **Status and compliance**: a stepper with `aria-current="step"`, completed steps announced as text; checklist with complete/pending text.
- **Decision support**: vertical Angular Aria tabs. Winnability shows the score, an SVG `Sparkline` of the history, position bars, ranked factors scaled to the largest impact, and AI recommendations. "Apply" is optimistic (`mergeMap`) and rolls back with an explanatory toast; viewers don't see it. Other analyses show an "outside this release" state.
- **Communication** (`@defer (on viewport)`): search, status filter, grouping (subjects are `h3`, or `h4` under an `h3` group title); message bodies arrive with HTML entities from a legacy import and are decoded to plain text (`decodeHtmlEntities`, DOMParser, rendered as text).
- **Editing**: "+ New policy" and the row menu's "Edit policy" open the routed policy dialog; optimistic rows show "Saving…". Each message has a Reply button for underwriters. See [Forms](forms.md).
- **Policies table** (`@defer (on viewport)`): line with icon and number, dates, status, premiums, rate change (red above 5 %), loss-ratio badges, grouping (one `<tbody>` per group, `th scope="rowgroup"`), TOTAL row. Header labels may wrap, so the table fits its card from 1366 px; narrower, it scrolls inside the card.

## Code map

- `account.routes.ts`, `account.page.*`
- `data-access/`: `account.api.ts`, `account.resolver.ts`, `account.store.ts`, `policy-math.ts`, `models.ts`
- `ui/`: `account-header`, `performance-metrics`, `policy-cards`, `status-compliance`, `decision-support/`, `communication/`, `policies-table/`, `line-style.ts`
- `shared/charts/`: `sparkline` (+ `sparkline-geometry`), `meter-bar`

## Decisions and rationale

- **Resolve little, stream the rest**: resolving every section would block navigation on the slowest request.
- **One store per page with per-section status**: one failed section never blanks the page.
- **@defer for the two lowest sections**: their code and rendering wait until they scroll into view.
- **Excess layers left out of exposure**: an umbrella sits on top of the primary program; counting it would double-count exposure. It also reproduces the mockup.
- Mockup issues handled: the Property card has no table row and is treated as a leftover; "Prorerty" and "Review details link" typos; mixed date formats unified to MM/dd/yyyy.

## How to verify

1. Open Maritime Logistics Corp from the dashboard: the tab title is the account name; exposure reads 71.4 / 20 / 8.6.
2. Scroll down: Communication and the policies table load; TOTAL (4) shows $1,150,000 and 5.4 %.
3. Avatar menu → Simulate API errors, then Apply on a recommendation: it flips to "Applied", then back, with an alert.
4. Open `/accounts/999`: "Account not found", URL unchanged.
5. Switch to Viewer: no Apply buttons.

## Gotchas

- E2E locators for deferred content must scroll the section into view first; see [gotchas](gotchas.md).

## See also

- [Dashboard](dashboard.md)
- [Core layer](core.md)
- [Mock API](mock-api.md)
- [ADR 0004: state management](decisions/0004-state-management.md)
