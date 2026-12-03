---
name: 'ADR 0002: json-server 0.17 as an Express app, deployed as a Vercel function'
description: Mock API technology and how the hosted demo gets a backend
files:
  - mock-api/app.mjs
  - api/index.mjs
  - vercel.json
updated: 2026-12-03
---

# ADR 0002: json-server 0.17 as an Express app, deployed as a Vercel function

**Status:** accepted, 2026-12-03

## Context

The assignment asks for a mock API (json-server suggested) with filter, sort and pagination endpoints and a `GET /policies/check-unique` endpoint for an async validator. The app must also be hosted publicly, and a reviewer opening the link must get working data immediately.

## Decision

- Use **json-server 0.17.4 programmatically** (`jsonServer.create()` + `router(data)`), adding custom routes and middleware for auth roles, latency and fault injection.
- Export the app from `mock-api/app.mjs` and run the **same app** locally (`npm run start:api`) and as a **Vercel function** (`api/index.mjs`) behind a `/api/*` rewrite, on the same domain as the SPA.

## Alternatives considered

| Option                            | Why not                                                                                                                          |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| json-server v1 (1.0.0-beta) CLI   | Still beta. No custom routes, middleware, delay or programmatic API, so `check-unique`, roles and failures are impossible.       |
| Hand-written Express/Hono server  | Re-implements json-server's filtering, sorting and pagination for no gain.                                                       |
| NestJS mock                       | Much heavier than a mock needs.                                                                                                  |
| MSW in the browser                | MSW advises against shipping it to production, and the assignment expects a separate `start:api` process.                        |
| json-server on Render (free tier) | Free services sleep after 15 minutes idle and take about a minute to wake. A reviewer would see a minute of skeletons or errors. |

## Consequences

- One API implementation for development, CI, e2e and the hosted demo.
- Same-origin `/api` everywhere: no CORS, and the Angular code uses relative URLs.
- Data is in memory per function instance; writes reset when Vercel recycles it. Acceptable for a demo and documented in the README.
- json-server 0.17 is no longer developed. It is isolated behind `createMockApi()`, so replacing it would not touch the Angular app.
