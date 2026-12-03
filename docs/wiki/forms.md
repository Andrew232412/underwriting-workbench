---
name: Forms
description: Policy editor (routed dialog, typed reactive form, sync/cross-field/async validation, optimistic save) and inline replies
files:
  - src/app/features/account/forms/
  - src/styles/_forms.scss
  - e2e/forms.spec.ts
updated: 2026-12-03
---

# Forms

## Overview

Two forms, both typed Reactive Forms (the assignment requires them; Signal Forms are noted as a next step in the README):

- **Policy editor**: add or edit a policy from the account page's policies table, in a dialog opened by a route.
- **Reply**: an inline reply under a message in the Communication section.

Both save optimistically and keep the user's input when the save fails.

## How it works

### Policy editor

```mermaid
sequenceDiagram
  participant U as User
  participant R as PolicyEditorRoute
  participant F as PolicyFormDialog
  participant S as AccountStore
  participant A as API
  U->>R: /accounts/103/policies/new (guard: policy:write)
  R->>F: Dialog.open(…, injector)
  U->>F: type number
  F->>A: check-unique (after 400 ms pause)
  U->>F: submit (exhaustMap)
  F->>S: savePolicy(draft)
  S-->>S: add row now (temporary id, "Saving…")
  S->>A: POST /policies
  alt success
    S-->>S: swap in saved row
    F-->>R: close → back to /accounts/103
  else failure
    S-->>S: remove row
    F-->>U: alert + field errors, input kept
  end
```

- **Route**: `policies/new` and `policies/:policyId/edit` are children of `/accounts/:accountId`, guarded by `requirePermission('policy:write')`. `PolicyEditorRoute` renders nothing; it opens the CDK dialog with its own injector, so the form uses the page's `AccountStore`. A deep-linked edit waits until the policies have loaded; an unknown id toasts and returns. Closing (Cancel, ×, Escape, success) goes **back in history** when the dialog was opened from its account page, so Back afterwards doesn't reopen it; a deep-linked dialog has no such entry and replaces its URL with the parent route's. Navigating away (Back) closes the dialog without navigating again. The page behind keeps its scroll position while the dialog is open and after it closes (see [core](core.md)).
- **Validation**:

| Rule                                                     | Where                                            | Message                                          |
| -------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------ |
| policy number required, 7–8 digits                       | `Validators.required`, `pattern`                 | "This field is required." / "Use 7 or 8 digits…" |
| policy number unique                                     | `uniquePolicyNumberValidator` (async)            | "This policy number is already in use."          |
| line of business required                                | `Validators.required`                            |                                                  |
| premiums ≥ 0, renewal premium > 0                        | `Validators.min`                                 | "Enter a positive amount."                       |
| loss ratio 0–200                                         | `min` / `max`                                    |                                                  |
| active policy needs both dates                           | `policyDatesValidator` (group)                   | "An active policy needs both dates."             |
| expiration after effective                               | `policyDatesValidator` (group)                   | "Expiration must be after the effective date."   |
| duplicate number on the server (409), field errors (422) | `AppError.fieldErrors` → `setErrors({ server })` | the API's message                                |

- **Async check**: `timer(400)` then `switchMap` to `GET /policies/check-unique`. Angular unsubscribes the previous async validation on every keystroke, so the timer is the debounce. The edited policy's own number is skipped without a request; `excludeId` covers the rest. If the check can't reach the server the field stays valid (the server's 409 still protects against duplicates). "Checking availability…" shows while it runs, and submit waits.
- **Error display**: after blur or a submit attempt, except "already in use", which appears as soon as the check answers. Inputs get `aria-invalid` and `aria-describedby` (hint + error). An invalid submit focuses the first invalid field after render.
- **Submit**: `exhaustMap`, so clicks during a save are ignored; the button shows "Saving…". While a save is in flight, Cancel and × are disabled and Escape is ignored (`dialogRef.disableClose`). If the save is cancelled anyway (Back destroys the form), `savePolicy` restores the row, so no unconfirmed row is left. On failure an alert ("… Your changes were not saved.") is shown and focused, and field errors land on their fields.
- **Focus**: the dialog opens on the policy number field and returns focus to the control that opened it (the shell keeps focus for parent/child route changes).
- **Layout**: fields in a grid row keep their own height (`.field { align-content: start }`), so a hint under one control doesn't stretch its neighbour. Selects hide the native arrow and draw the sprite chevron with the same inner padding as text (`.field__select`).

### Reply

`ReplyForm` (one open at a time, opened by the message's Reply button): required text up to 2000 characters with a live count; `exhaustMap` send; the message shows "Responded" at once and reverts if sending fails, with the text kept and an error shown. It posts `/replies` and then patches the message status.

## Code map

- `forms/policy-editor.route.ts`: route → dialog, deep links, closing.
- `forms/policy-form-dialog.*`: the form.
- `forms/policy-validators.ts`: date rules and the async uniqueness validator.
- `forms/reply-form.ts`: inline reply.
- `data-access/account.store.ts`: `savePolicy()`, `reply()`.
- `src/styles/_forms.scss`: fields, banner, spinner, dialog container.

## Decisions and rationale

- [ADR 0005](decisions/0005-routed-policy-dialog.md): why the editor is a routed dialog.
- **Store methods return cold Observables** for saves: the form needs the outcome (close, or show errors), and `exhaustMap` in the form decides when to subscribe.
- **Zoneless needs signals for async validation**: finishing an async validator isn't a DOM event, so the template reads `toSignal(form.statusChanges)`.
- **Submit isn't disabled for invalid forms**, only while saving or checking: an enabled button lets the user discover what's missing, and focus jumps to it.

## How to verify

1. As underwriter: Policies table → "+ New policy". Type 17030212: "already in use". Type 31000123, choose a line, set dates and premiums, Add policy: the dialog closes, a toast confirms, the row and TOTAL (5) appear.
2. Avatar menu → Simulate API errors, then save again: the row appears and disappears, the dialog stays open with an alert and your input.
3. Row ⋮ → Edit policy: fields are prefilled; Escape closes and focus returns to the ⋮ button.
4. As viewer, open `/accounts/103/policies/new`: the 403 page.
5. Reply to "New Quote Request": the badge turns "Responded" and a toast confirms.

## Gotchas

See [gotchas](gotchas.md): relative navigation from multi-segment routes, async validation in zoneless, label text in e2e selectors.

## See also

- [Account page](account.md)
- [Core layer](core.md)
- [Testing](testing.md)
