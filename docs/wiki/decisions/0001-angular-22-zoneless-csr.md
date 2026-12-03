---
name: 'ADR 0001: Angular 22.3, zoneless, client-side rendering'
description: Framework version and rendering model
files:
  - package.json
  - src/app/app.config.ts
updated: 2026-12-03
---

# ADR 0001: Angular 22.3, zoneless, client-side rendering

**Status:** accepted, 2026-12-03

## Context

The assignment asks for Angular 17+ with standalone components and the new control flow. The target team maintains a large Angular codebase (v7–18) and is moving it to standalone components and signals, so the test should show the destination of that migration.

## Decision

- **Angular 22.3** (latest minor; patch pinned by the dependency policy).
- **Zoneless change detection** with **OnPush by default** (both Angular 22 defaults for new apps) and signals for reactive state.
- **Client-side rendering only**, no SSR or prerendering.

## Alternatives considered

| Option           | Why not                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| Angular 21 (LTS) | Angular Aria and Signal Forms were still in preview there; NgRx 22 requires Angular 22.                   |
| Angular 20       | End of security support on 2026-11-28.                                                                    |
| zone.js          | Extra runtime and implicit change detection; signals and OnPush make it unnecessary.                      |
| SSR / prerender  | An internal tool behind a role check, no SEO need. SSR would add hydration concerns and a server to host. |

## Consequences

- Async work must be expressed through signals (`computed`, `toSignal`, store methods); nothing re-renders "by accident".
- Tests use the zoneless Testing Library entry.
- Requires Node 24 and TypeScript 6.0.
