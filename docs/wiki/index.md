# Wiki index

Start here. One line per page; open only what you need. Page rules: [CLAUDE.md](CLAUDE.md). Changelog: [log.md](log.md).

## Topics

- [Architecture](architecture.md): layers (core, shared, features), dependency rules and how ESLint enforces them.
- [Tooling and delivery](tooling.md): dependency policy, npm scripts, CI pipeline, Vercel, AI tooling.
- [Core layer](core.md): session and permissions, the HTTP pipeline, errors and toasts, the app shell.
- [UI foundations](ui-foundations.md): design tokens, contrast adjustments, font, icons, buttons, menus, accessibility rules.
- [Dashboard](dashboard.md): URL-driven state, page-scoped stores, widgets and their loading and error states.
- [Account page](account.md): resolver, per-section loading, policy aggregations, winnability charts, optimistic recommendations.
- [Forms](forms.md): policy editor (routed dialog, validation, optimistic save) and inline replies.
- [Mock API](mock-api.md): json-server app with roles, latency, fault injection, custom routes and a deterministic seed.
- [Testing](testing.md): unit, component and e2e test setup and what each layer covers.
- [Gotchas](gotchas.md): non-obvious decisions and traps, recorded as Mistake / Fix / Why.

## Decisions

- [0001 Angular 22.3, zoneless, client-side rendering](decisions/0001-angular-22-zoneless-csr.md): framework version and rendering model.
- [0002 json-server 0.17 as an Express app on Vercel](decisions/0002-mock-api-and-hosting.md): mock API technology and hosting.
- [0003 Angular CDK and own styles instead of Angular Material](decisions/0003-ui-primitives.md): UI primitives.
- [0004 NgRx SignalStore per page, URL as the source of truth](decisions/0004-state-management.md): state management.
- [0005 The policy editor is a dialog opened by a route](decisions/0005-routed-policy-dialog.md): forms and guards.
