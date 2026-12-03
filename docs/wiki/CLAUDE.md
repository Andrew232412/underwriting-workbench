# Wiki rules

The wiki is written for two readers: people reviewing the project and AI agents working on it. It explains **how things work and why**. The code shows the what.

## Page types

- **Topic pages** (`docs/wiki/*.md`): one area each (architecture, tooling, testing, …).
- **Decisions** (`docs/wiki/decisions/NNNN-title.md`): ADRs with Context, Decision, Alternatives considered, Consequences. Never rewrite an accepted ADR; supersede it with a new one and link both ways.
- **`index.md`** (catalogue, one line per page) and **`log.md`** (newest-first changelog) have no frontmatter.

## Frontmatter (required on topic pages and ADRs)

```yaml
---
name: Data layer
description: One line, reused in index.md
files:
  - src/app/core/api/
  - src/app/features/dashboard/data-access/**/*.ts
updated: 2026-12-03
---
```

`files` lists the code the page documents: a file, a folder with a trailing `/`, or a glob. `/update-wiki` and `npm run docs:check` use it to map code to pages, so keep it accurate. Use `files: []` for pages that document no code.

## Topic page template

1. **Overview**: what this area is for, in 2–4 sentences.
2. **How it works**: the flow, with a mermaid diagram when it helps.
3. **Code map**: the key files and what each is responsible for.
4. **Decisions and rationale**: why it is built this way and what was rejected. Link ADRs.
5. **How to verify**: a short checklist a reviewer or an e2e test can follow.
6. **Gotchas**: non-obvious behaviour (link `gotchas.md` for cross-cutting ones).
7. **See also**: related pages.

## Writing rules

- Copy code snippets from the source; never invent them. Keep them short.
- Document what exists on the branch, not plans.
- Use relative markdown links. Related pages link to each other.
- When you change a page, bump `updated:` and add a `log.md` entry.

## Checklist before finishing

1. `npm run docs:check` passes.
2. Every page is listed in `index.md`.
3. Every `files:` entry exists.
4. `log.md` has an entry for this change, newest first.
5. Nothing on the page contradicts the code.
