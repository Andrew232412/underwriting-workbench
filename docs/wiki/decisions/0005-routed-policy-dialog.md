---
name: 'ADR 0005: The policy editor is a dialog opened by a route'
description: Where the add/edit policy form lives and how it is reached
files:
  - src/app/features/account/forms/policy-editor.route.ts
  - src/app/features/account/account.routes.ts
updated: 2026-12-03
---

# ADR 0005: The policy editor is a dialog opened by a route

**Status:** accepted, 2026-12-03

## Context

The assignment asks for a reactive form to add or edit a policy on the account page, and for a CanActivate guard based on a mock role. Viewers must not be able to edit, including through typed or shared URLs.

## Decision

`/accounts/:accountId/policies/new` and `/accounts/:accountId/policies/:policyId/edit` are child routes guarded by `requirePermission('policy:write')`. Their component opens a CDK dialog with the form and navigates back to the account when it closes.

## Alternatives considered

| Option                                 | Why not                                                                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Dialog opened by a button handler only | No deep link, Back doesn't close it, and the guard has nothing to protect: the permission check lives in a click handler. |
| Inline editing in the table row        | Eleven fields don't fit in a row; validation messages and focus handling get cramped; hard on tablet widths.              |
| Separate full page                     | Loses the account context (totals updating behind the dialog are part of the optimistic-update story).                    |
| Side panel (drawer) route              | Equivalent to the dialog; the dialog matches the mockup's visual language better and CDK gives focus trapping for free.   |

## Consequences

- Shareable links to the editor; Back and Escape behave as expected.
- The guard covers the editor; the UI hides the triggers and the API rejects writes (403), so the rule holds in three places.
- Opening and closing change the URL, so the shell's focus rule treats parent/child route changes as the same page; otherwise focus would jump to `<main>` instead of returning to the trigger.
- Closing must navigate relative to the parent route: `'..'` from a two-segment path only drops one segment.
