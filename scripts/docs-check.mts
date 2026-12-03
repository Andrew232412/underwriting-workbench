/**
 * CLI: npm run docs:check [-- --base <ref>] [-- --staged]
 * Exits with 1 when the wiki is inconsistent with the code. See scripts/docs/check-docs.mts.
 */
import { parseArgs } from 'node:util';
import { checkDocs } from './docs/check-docs.mts';

const { values } = parseArgs({
  options: {
    base: { type: 'string' },
    staged: { type: 'boolean', default: false },
  },
});

const { errors, warnings } = checkDocs({ base: values.base, includeStaged: values.staged });

for (const warning of warnings) console.warn(`warn  ${warning}`);
for (const error of errors) console.error(`error ${error}`);

if (errors.length > 0) {
  console.error(`\ndocs:check failed with ${errors.length} error(s). See docs/wiki/CLAUDE.md.`);
  process.exit(1);
}
console.warn('docs:check passed');
