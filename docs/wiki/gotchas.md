---
name: Gotchas
description: Non-obvious decisions and traps, recorded as Mistake / Fix / Why
files: []
updated: 2026-12-03
---

# Gotchas

Only real problems hit on this project. Each entry: **Mistake**, **Fix**, **Why**.

## Tooling

### TypeScript 7 is npm `latest`, Angular 22.3 needs 6.0

- **Mistake:** `npm i -D typescript@latest` installs 7.x and the build breaks.
- **Fix:** keep `typescript` pinned to 6.0.x.
- **Why:** `@angular/compiler-cli@22.3` declares `typescript >=6.0 <6.1`.

### npm 11 warns about install scripts on every install

- **Mistake:** approving every package listed by `npm install-scripts ls`.
- **Fix:** the packages that don't need their scripts are denied in `package.json#allowScripts`.
- **Why:** esbuild and friends ship prebuilt binaries; running fewer third-party scripts means less supply-chain risk.

### `eslint-plugin-boundaries` element patterns match folders

- **Mistake:** classifying root files with an element pattern like `src/app/*.ts`, or with `src/app`, which swallows every file below it (feature-to-feature imports then pass).
- **Fix:** classify only `core`, `shared` and `features/*`; leave the composition root unclassified.
- **Why:** element descriptors describe folders; a parent-folder element captures all nested files.

## Angular

### The generated agent guidance prefers Signal Forms

- **Mistake:** following the generic `ng new --ai-config` advice and building forms with Signal Forms.
- **Fix:** use typed Reactive Forms (`CLAUDE.md` overrides this).
- **Why:** the assignment explicitly requires Reactive Forms with sync and async validators.

### Testing Library has a separate zoneless entry

- **Mistake:** importing `render` from `@testing-library/angular` in a zoneless app.
- **Fix:** import from `@testing-library/angular/zoneless`.
- **Why:** the default entry is built around zone.js change detection.
