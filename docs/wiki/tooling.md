---
name: Tooling and delivery
description: Dependency policy, npm scripts, CI pipeline, Vercel deployment and AI tooling
files:
  - package.json
  - .npmrc
  - .nvmrc
  - angular.json
  - tsconfig.json
  - .github/
  - vercel.json
  - .claude/
  - .mcp.json
  - scripts/
  - CLAUDE.md
updated: 2026-12-03
---

# Tooling and delivery

## Overview

Node 24, npm 11, Angular CLI 22.3 with the esbuild application builder. Every PR runs the same checks as `main`, and Vercel builds a preview deployment per PR.

## How it works

### npm scripts

| Script                    | Purpose                                                   |
| ------------------------- | --------------------------------------------------------- |
| `start`                   | `ng serve` on :4200                                       |
| `build`                   | production build to `dist/underwriting-workbench/browser` |
| `test` / `test:watch`     | Vitest through the Angular unit-test builder              |
| `e2e`                     | Playwright (starts the dev server itself)                 |
| `lint`                    | ESLint over `src/`, `e2e/`, `scripts/` and configs        |
| `format` / `format:check` | Prettier                                                  |
| `docs:check`              | wiki consistency (see below)                              |

### CI (`.github/workflows/ci.yml`)

Two parallel jobs on every pull request and on pushes to `main`:

1. **quality**: `npm ci` → `format:check` → `lint` → `test` → `build` → `docs:check`.
2. **e2e**: `npm ci` → Playwright Chromium (cached by Playwright version) → `npm run e2e`; the HTML report is uploaded when it fails.

Third-party actions are pinned to commit SHAs, with the release tag in a comment.

### Deployment

Vercel's Git integration builds every push: `main` goes to production, PRs get preview URLs. `vercel.json` sets the build output, a SPA fallback to `index.html` for client routes (paths under `/api/` are excluded) and basic security headers.

### AI tooling

- `CLAUDE.md` (and `AGENTS.md` for other agents) holds the project rules; the wiki holds the details.
- `.mcp.json` registers the Angular CLI MCP server from the project's own CLI (`ng mcp --read-only`), so agents get best practices and docs for the installed Angular version.
- `/update-wiki` (`.claude/commands/update-wiki.md`) maps the branch diff to wiki pages through their `files:` frontmatter, proposes edits and applies them after approval.
- `npm run docs:check` (`scripts/docs/check-docs.mts`) is the deterministic gate. It fails on missing frontmatter, dead `files:` entries, pages missing from the index, broken links, and documented code that changed on the branch while neither its page nor `log.md` did.
- `.claude/settings.json` registers a PreToolUse hook (`scripts/claude-pre-commit-hook.mts`) that runs the same check before an agent's `git commit` and blocks the commit if it fails.

## Decisions and rationale

- **Exact versions and a 7-day minimum release age** limit supply-chain risk and keep installs reproducible. This is why Angular is on 22.3.0 rather than the newest patch.
- **npm install scripts are denied** (`package.json#allowScripts`) for packages that work without them (esbuild ships prebuilt binaries).
- **Scripts are TypeScript (`.mts`) run directly by Node 24** (type stripping), so they are type-checked and linted like the app without a build step.
- **The freshness check is deterministic, not an LLM**: it runs in CI without secrets and gives the same answer every time. The LLM part (`/update-wiki`) only drafts edits.

## How to verify

1. `npm ci && npm run lint && npm test && npm run build && npm run docs:check`.
2. Open a PR: both CI jobs run and Vercel posts a preview URL.
3. Change `eslint.config.js` on a branch without touching the wiki: `npm run docs:check` fails and points at `architecture.md`.

## Gotchas

- The pre-commit hook sees only what is staged when the command starts, so `git add … && git commit` in one command is checked against the previous index. CI is the authoritative check.

## See also

- [Architecture](architecture.md)
- [Testing](testing.md)
- [Gotchas](gotchas.md)
