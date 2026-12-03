---
description: Sync docs/wiki with the code changes on the current branch (propose, then apply after approval)
---

Bring `docs/wiki/` in line with what changed on this branch. Rules for pages: `docs/wiki/CLAUDE.md`.

## 1. Collect the diff

```bash
git fetch origin main --quiet
git diff --name-status origin/main...HEAD
git diff --name-status --cached
```

## 2. Sort every changed file into one bucket

Map files to pages through the `files:` frontmatter (`grep -rn "files:" -A8 docs/wiki`).

- **(a) Documented**: covered by a page's `files:` entry. Check it semantically (step 3).
- **(b) New and undocumented**: a new folder or public building block under `src/app/core`, `src/app/shared`, `src/app/features/*`, `mock-api/`, `e2e/` or tooling config that no page covers. Propose which page should own it, or a new page.
- **(c) Deleted or renamed**: remove or update the `files:` entries and any links that point to it.
- **(d) Irrelevant**: formatting, tests that don't change documented behaviour, lockfile. Skip.

## 3. Decide whether a documented page is stale

Stale signals:

- behaviour, a flow, a public API (inputs/outputs, service methods, routes, query params, endpoints) or an error path changed
- a decision changed (new library, new pattern, a rule in CLAUDE.md no longer holds)
- a file in the page's code map was added, moved or removed
- a "How to verify" step no longer matches what the UI does

Not stale:

- refactors with identical behaviour, renamed private members, styling tweaks, more tests for existing behaviour

## 4. Propose before writing

Show the proposal in this shape and wait for approval:

```
Page: docs/wiki/<page>.md
Why: <which change makes it stale>
Edits: <bullet list of concrete edits>
```

List bucket (b) and (c) items the same way. For new decisions that rejected real alternatives, propose an ADR in `docs/wiki/decisions/`.

## 5. Apply

- Edit the pages; copy snippets from the source, never invent them. Bump `updated:`.
- Keep `docs/wiki/index.md` complete (one line per page).
- Add one entry at the top of `docs/wiki/log.md`:
  `## [YYYY-MM-DD] <update|add|remove> | <branch> — <summary>` followed by `Updated pages:`.
- Run `npm run docs:check` and fix anything it reports.

## Guardrails

- Edit only files inside `docs/wiki/`. Do not commit.
- Code wins: if a page and the code disagree, fix the page.
- Do not invent file paths, APIs or behaviour you have not read in the source.
- Do not write prose for planned work; document what exists on this branch.
