---
name: UI foundations
description: Design tokens, font, icons, buttons, menus and the accessibility rules every screen follows
files:
  - src/styles/
  - src/styles.scss
  - src/index.html
  - public/icons/sprite.svg
  - src/app/shared/ui/
updated: 2026-12-03
---

# UI foundations

## Overview

The look comes from the SVG mockups and lives in CSS custom properties (`src/styles/_tokens.scss`). Components never use raw colour values. Interactive patterns rely on Angular CDK (menus, overlays) and native elements; there is no component library theme.

## How it works

### Tokens

Colours, type scale, spacing (4 px grid), radii, motion and z-index are custom properties on `:root`. `prefers-reduced-motion` zeroes the duration tokens and disables animations globally, including the router's view-transition cross-fade (its `::view-transition-*` pseudo-elements are not matched by `*`).

### Contrast adjustments (WCAG AA)

The mockup palette was checked against WCAG AA (4.5:1 for normal text). These pairs failed and were moved to the nearest passing shade:

| Use                          | Mockup    | Ratio | Token                      | Value     | Ratio |
| ---------------------------- | --------- | ----- | -------------------------- | --------- | ----- |
| White text on filled button  | `#3B82F6` | 3.7   | `--color-primary-fill`     | `#2563EB` | 5.2   |
| Blue links on cards          | `#3B82F6` | 4.3   | `--color-primary-text`     | `#5B95F7` | 5.3   |
| Red text on cards            | `#B93B3B` | 2.8   | `--color-danger-text`      | `#F87171` | 5.7   |
| Muted text on raised cards   | `#8A8B98` | 4.2   | `--color-text-subtle`      | `#9A9CAA` | 5.2   |
| Input placeholder            | `#596275` | 2.3   | `--color-text-placeholder` | `#8792A6` | 4.5   |
| Text on green badges/buttons | white     | 2.5   | `--color-text-on-light`    | `#121622` | 7.2   |

`#3B82F6` stays for borders, outlines and chart fills, which need only 3:1.

### Font

Manrope, matched against the mockup by rendering candidates (Manrope, Inter, Plus Jakarta Sans) over the mockup text. It is self-hosted through `@fontsource-variable/manrope` (variable weights, unicode-range subsets, so browsers download only Latin), so there are no third-party font requests.

### Icons

The icons were cut out of the mockup SVG by bounding box and assembled into `public/icons/sprite.svg` with `currentColor`. The sprite symbols lost the root `fill="none"` of their source files, so `app-icon` sets `fill: none` on its `<svg>`; explicit fills in the icons still win. `<app-icon name="home" />` renders `<svg><use href="/icons/sprite.svg#home"></svg>`: no `innerHTML`, no sanitizer bypass, one cached file. Icons are decorative (`aria-hidden`) unless given a `label`.

UI glyphs the mockups don't contain (chevrons, close, row menu, check, plus, sort arrows) are sprite symbols too, drawn on a 24 px grid in the same 2 px stroke style. Text characters such as `‹ › × ⋮ ●` render with each font's own weight and baseline, so buttons built from them never line up. Typographic arrows inside link text ("Review details →") stay text, as in the mockup.

### Shared styles and components

- Global classes: `.card` / `.card__title`, `.badge--good|watch|poor|appetite|outline|info`, `.status-dot--success|warning|danger|info|muted`, `.data-table` (sticky header, row hover and focus highlight), `.cell-primary|secondary|link|number`, `.skeleton`.
- `StateMessage` (empty or error state with an optional action such as "Try again"), `Paginator` (page list with gaps, a polite live summary "11–20 of 40", `aria-current` on the page), `WinnabilityMeter` (filled dots encode the level), `Avatar`, `Icon`.
- Pipes: `compactCurrency` ($2.3M), `usd` ($1,150,000), `percent1` (48.2%).

### Charts

`shared/charts`: `Sparkline` (pure geometry in `sparkline-geometry.ts`, SVG path with non-scaling stroke, one `role="img"` listing every value) and `MeterBar` (0–100 bar, hidden from assistive technology because the value is always printed beside it). Dashboard gauges live in the dashboard feature. No chart library: the charts in the mockups are simple, and own SVG keeps them themeable and accessible.

### Forms and dialogs

`src/styles/_forms.scss`: `.field`, `.field__label|control|hint|error|required`, `.form-banner` (focusable alert), `.spinner`, and the CDK dialog container and backdrop (dialogs render in the overlay, outside component views). Invalid controls are marked with `aria-invalid="true"`, which the styles key off.

### Buttons and menus

- `.btn` with `--primary`, `--outline`, `--success`, `--ghost`, `--icon` and `--lg` modifiers on native `<button>` or `<a>` (`src/styles/_buttons.scss`).
- CDK menus render in the overlay container outside component views, so `.menu*` styles are global (`src/styles/_menu.scss`), together with the CDK overlay structural styles.

### Accessibility rules applied everywhere

- Landmarks: `banner` (header), `navigation "Main"`, one `search` (the header), `main`; a skip link to `#main`. Sections are regions named by their heading, and two regions never share a name ("Policies summary" for the cards, "Policies" for the table).
- Headings never skip a level. Where a heading's level depends on context, the template picks it (message subjects are `h3`, or `h4` under a group title).
- Grouped tables put each group in its own `<tbody>` headed by `<th scope="rowgroup">`.
- `.visually-hidden` text is absolutely positioned, so every scroll container (`.table-scroll`, the queue, the nav strip, the policy cards, the dialog) is `position: relative`. Otherwise hidden text escapes the clip and widens the page; see [gotchas](gotchas.md).
- Focus: a visible `:focus-visible` ring; focus moves to `<main>` on page change; CDK restores focus after menus close.
- Names: icon-only buttons have an accessible name. When a button shows text (initials), its name comes from that content plus hidden text, not `aria-label`, so the visible label is part of the name (WCAG 2.5.3).
- Live regions for toasts exist from app start.
- `e2e/a11y.spec.ts` runs axe on every route at 1440 and 768 px and fails on any violation or horizontal overflow; `e2e/keyboard.spec.ts` covers the skip link, tabs, menus and the dialog focus trap. See [Testing](testing.md).

### Responsive layout

- Supported from 768 px up; below that is out of scope for this release. Layouts are CSS grid with `minmax(0, 1fr)` tracks, so content never forces a column wider than the screen.
- The header greeting takes its own row below 960 px (`header.scss`); the main navigation scrolls horizontally with arrow buttons; wide tables scroll inside their card. The work queue and the policies table fit their cards at 1440 px (wrapping names and header labels); the 12-column accounts table needs about 1600 px and scrolls below that.
- The large account metrics scale with their card (container query units, `clamp(2.25rem, 17.5cqi, var(--text-display))`): mockup size at 1920 px, one line each when four cards share a 1440 px row.
- Bar lists (exposure, position) use `subgrid`, so every bar has the same length whatever its label width.

## Code map

- `src/styles/_tokens.scss`, `_base.scss`, `_buttons.scss`, `_menu.scss`; entry `src/styles.scss`.
- `src/app/shared/ui/icon/icon.ts`, `src/app/shared/ui/avatar/avatar.ts`.

## Decisions and rationale

See [ADR 0003](decisions/0003-ui-primitives.md): CDK and native elements instead of Angular Material.

## How to verify

1. `npm run e2e`: the axe check passes.
2. Keyboard only: every control is reachable and visibly focused; the avatar menu opens with Enter and closes with Escape, returning focus to the trigger.
3. OS "reduce motion" on: no toast, progress or page-transition animations.
4. 768 px wide: no horizontal page scrollbar on any route; the greeting sits above the search.

## See also

- [Core layer](core.md)
- [Gotchas](gotchas.md)
