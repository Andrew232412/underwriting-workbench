---
name: 'ADR 0003: Angular CDK and own styles instead of Angular Material'
description: Which UI primitives the app builds on
files:
  - src/styles/_menu.scss
  - src/app/core/layout/header/header.ts
updated: 2026-12-03
---

# ADR 0003: Angular CDK and own styles instead of Angular Material

**Status:** accepted, 2026-12-03

## Context

The mockups are a fully custom dark design (pill navigation, glowing cards, bespoke badges and charts). The assignment allows Angular Material/CDK "selectively (tables, dialogs, menus)" and rules out ready-made admin themes. The UI must pass WCAG AA and axe.

## Decision

- Use **Angular CDK** for behaviour that is hard to get right: menus (`@angular/cdk/menu`), overlays and dialogs, focus trapping and keyboard managers.
- Use **native elements** (`<table>`, `<button>`, `<a>`) with our own styles from design tokens for everything visual.
- Add **Angular Aria** (stable in v22) only where a WAI-ARIA widget pattern is needed and CDK has no equivalent, such as tabs.

## Alternatives considered

| Option                                  | Why not                                                                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Angular Material with a custom M3 theme | Every component would need token overrides to match the mockup, and the result tends to still look like Material. More work than styling headless primitives. |
| Angular Aria for everything             | Newer, fewer examples; CDK menus and dialogs already cover those patterns well.                                                                               |
| Hand-written menus and dialogs          | Keyboard handling, focus restoration and ARIA states are easy to get subtly wrong; CDK is maintained by the Angular team.                                     |

## Consequences

- Full control over the look; the bundle carries only the CDK parts in use.
- Overlay content (menus, dialogs) is styled globally, because it renders outside component views.
- On a product that already uses Material, the trade-off would flip: consistency with the existing design system would win.
