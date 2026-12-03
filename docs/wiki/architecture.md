---
name: Architecture
description: Layers (core, shared, features), dependency rules and how ESLint enforces them
files:
  - eslint.config.js
  - src/app/app.ts
  - src/app/app.config.ts
  - src/app/app.routes.ts
updated: 2026-12-03
---

# Architecture

## Overview

The app is split into three layers plus a composition root. The rules are checked by ESLint on every PR, so they hold without relying on review discipline alone.

## How it works

```mermaid
flowchart LR
  root["composition root<br/>app.ts · app.config.ts · app.routes.ts"]
  feature["features/&lt;name&gt;"]
  core["core"]
  shared["shared"]
  root --> feature & core & shared
  feature --> core & shared
  core --> shared
```

| Layer            | Path                       | Holds                                                                     | May import                |
| ---------------- | -------------------------- | ------------------------------------------------------------------------- | ------------------------- |
| core             | `src/app/core/`            | app-wide singletons: HTTP setup, session and roles, errors, toasts, shell | core, shared              |
| shared           | `src/app/shared/`          | presentational components, charts, pipes, pure utilities (no app state)   | shared                    |
| feature          | `src/app/features/<name>/` | one business area: routes, page container, `data-access/`, `ui/`          | core, shared, own feature |
| composition root | `src/app/*.ts`             | bootstrap config and top-level routes                                     | anything                  |

Inside a feature:

- `data-access/`: API services (DTO → domain mapping) and the feature store.
- `ui/`: presentational components that only take inputs and emit outputs.
- `<name>.page.ts`: the container that provides the store and connects it to the `ui` components.
- `<name>.routes.ts`: lazy routes with their guards and resolvers.

## Code map

- `eslint.config.js`: the `layerBoundaries` block classifies folders as `core`, `shared` or `feature` (capturing the feature name) and allows only the imports in the table above.
- `src/app/app.config.ts`: composition root providers: router (input binding, scroll restoration, view transitions, preloading), title strategy, `provideApi()` (HTTP pipeline), DatePipe defaults (MM/dd/yyyy) and the global error handler.
- `src/app/app.routes.ts`: top-level lazy routes with page titles; sections outside the assignment use the coming-soon page.
- `src/app/app.ts`: renders `<app-shell>`; everything else lives in [core](core.md).

## Decisions and rationale

- **Cross-feature imports are forbidden.** If two features need the same thing, it moves to `shared` (no state) or `core` (app-wide state). This keeps features independently removable and lazy-loadable.
- **`shared` cannot depend on `core`**, so shared components stay pure and are trivially testable.
- **The composition root is left unclassified** on purpose: it is the one place that wires every layer together.
- Enforcement uses `eslint-plugin-boundaries` instead of `no-restricted-imports`: relative paths between sibling features (`../../account/...`) don't contain the word `features`, so a path-pattern rule can't catch them.

## How to verify

1. Add `import { x } from '../other-feature/...'` inside a feature and run `npm run lint`: it fails with a `boundaries/dependencies` error.
2. Import something from `core` inside `shared`: same error.

## Gotchas

- Element patterns in `eslint-plugin-boundaries` match folders, not files; see [gotchas](gotchas.md).

## See also

- [Tooling and delivery](tooling.md)
- [ADR 0001: Angular 22.3, zoneless, CSR](decisions/0001-angular-22-zoneless-csr.md)
