/**
 * Deterministic wiki consistency check (no AI involved).
 *
 * Structural rules (always):
 *  - every topic page and ADR has frontmatter: name, description, files, updated (YYYY-MM-DD)
 *  - every entry in `files` exists (plain path, folder, or glob)
 *  - every page is linked from docs/wiki/index.md
 *  - every relative link in the wiki resolves
 *
 * Freshness rule (when a git base is available, e.g. in a PR):
 *  - if code listed in a page's `files` changed, the page or docs/wiki/log.md must change too
 */
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');
const WIKI_DIR = 'docs/wiki';
const INDEX = `${WIKI_DIR}/index.md`;
const LOG = `${WIKI_DIR}/log.md`;
const SPECIAL_PAGES = new Set([INDEX, LOG, `${WIKI_DIR}/CLAUDE.md`]);

export interface WikiPage {
  file: string;
  name: string;
  files: string[];
}

export interface DocsCheckOptions {
  /** Git ref to diff against. Defaults to the PR base in CI, otherwise origin/main. */
  base?: string;
  /** Also count staged-but-uncommitted changes (used by the pre-commit hook). */
  includeStaged?: boolean;
}

export interface DocsCheckResult {
  errors: string[];
  warnings: string[];
}

type Frontmatter = Record<string, string | string[]>;

export function parseFrontmatter(source: string): Frontmatter | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source);
  if (!match?.[1]) return null;

  const data: Frontmatter = {};
  let listKey: string | null = null;
  for (const line of match[1].split(/\r?\n/)) {
    const listItem = /^\s+-\s+(.+)$/.exec(line);
    if (listItem?.[1] && listKey) {
      (data[listKey] as string[]).push(unquote(listItem[1]));
      continue;
    }
    const pair = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!pair?.[1]) continue;
    const [, key, rawValue = ''] = pair;
    const value = rawValue.trim();
    if (value === '') {
      data[key] = [];
      listKey = key;
    } else if (value.startsWith('[') && value.endsWith(']')) {
      data[key] = value
        .slice(1, -1)
        .split(',')
        .map((item) => unquote(item.trim()))
        .filter(Boolean);
      listKey = null;
    } else {
      data[key] = unquote(value);
      listKey = null;
    }
  }
  return data;
}

function unquote(value: string): string {
  return value.replace(/^['"]|['"]$/g, '');
}

function read(file: string): string {
  return readFileSync(path.join(ROOT, file), 'utf8');
}

function wikiMarkdownFiles(): string[] {
  return globSync(`${WIKI_DIR}/**/*.md`, { cwd: ROOT }).map((f) => f.split(path.sep).join('/'));
}

function pathExists(entry: string): boolean {
  if (entry.includes('*')) return globSync(entry, { cwd: ROOT }).length > 0;
  return existsSync(path.join(ROOT, entry));
}

/** Does a changed repo file fall under a `files` entry (file, folder with trailing slash, or glob)? */
export function isCovered(changedFile: string, entry: string): boolean {
  if (entry.includes('*')) return path.matchesGlob(changedFile, entry);
  if (entry.endsWith('/')) return changedFile.startsWith(entry);
  return changedFile === entry;
}

function git(args: string[]): string {
  return execFileSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
}

function resolveBase(explicit?: string): string | null {
  const githubBase = process.env['GITHUB_BASE_REF'];
  const candidate = explicit ?? (githubBase ? `origin/${githubBase}` : 'origin/main');
  try {
    git(['rev-parse', '--verify', '--quiet', candidate]);
    return candidate;
  } catch {
    return null;
  }
}

function changedFiles(base: string, includeStaged: boolean): Set<string> {
  const lines = git(['diff', '--name-only', `${base}...HEAD`]).split('\n');
  if (includeStaged) lines.push(...git(['diff', '--name-only', '--cached']).split('\n'));
  return new Set(lines.map((l) => l.trim()).filter(Boolean));
}

export function checkDocs(options: DocsCheckOptions = {}): DocsCheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const markdownFiles = wikiMarkdownFiles();
  const pages: WikiPage[] = [];

  if (!existsSync(path.join(ROOT, INDEX))) errors.push(`${INDEX} is missing`);
  if (!existsSync(path.join(ROOT, LOG))) errors.push(`${LOG} is missing`);

  for (const file of markdownFiles.filter((f) => !SPECIAL_PAGES.has(f))) {
    const frontmatter = parseFrontmatter(read(file));
    if (!frontmatter) {
      errors.push(`${file}: missing frontmatter`);
      continue;
    }
    for (const key of ['name', 'description', 'updated']) {
      if (typeof frontmatter[key] !== 'string' || frontmatter[key] === '') {
        errors.push(`${file}: frontmatter "${key}" is required`);
      }
    }
    const updated = frontmatter['updated'];
    if (typeof updated === 'string' && !/^\d{4}-\d{2}-\d{2}$/.test(updated)) {
      errors.push(`${file}: "updated" must be YYYY-MM-DD`);
    }
    const files = frontmatter['files'];
    if (!Array.isArray(files)) {
      errors.push(
        `${file}: frontmatter "files" must be a list (use [] if the page documents no code)`,
      );
      continue;
    }
    for (const entry of files) {
      if (!pathExists(entry)) errors.push(`${file}: files entry "${entry}" does not exist`);
    }
    pages.push({ file, name: String(frontmatter['name']), files });
  }

  if (existsSync(path.join(ROOT, INDEX))) {
    const index = read(INDEX);
    for (const page of pages) {
      const relative = path.posix.relative(WIKI_DIR, page.file);
      if (!index.includes(`(${relative})`)) errors.push(`${page.file}: not linked from ${INDEX}`);
    }
  }

  for (const file of markdownFiles) {
    const content = read(file).replace(/```[\s\S]*?```/g, '');
    for (const [, target = ''] of content.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const targetPath = path.posix.normalize(
        path.posix.join(path.posix.dirname(file), target.split('#')[0] ?? ''),
      );
      if (!existsSync(path.join(ROOT, targetPath))) errors.push(`${file}: broken link "${target}"`);
    }
  }

  const base = resolveBase(options.base);
  if (!base) {
    warnings.push('freshness check skipped: no git base ref found (fetch origin/main)');
    return { errors, warnings };
  }
  const changed = changedFiles(base, options.includeStaged ?? false);
  for (const page of pages) {
    const touched = [...changed].filter(
      (f) => !f.startsWith(`${WIKI_DIR}/`) && page.files.some((entry) => isCovered(f, entry)),
    );
    if (touched.length > 0 && !changed.has(page.file) && !changed.has(LOG)) {
      errors.push(
        `${page.file} ("${page.name}") documents changed code (${touched.join(', ')}) ` +
          `but neither the page nor ${LOG} changed. Update the page, or add a log entry ` +
          `explaining why no page change is needed.`,
      );
    }
  }
  return { errors, warnings };
}
