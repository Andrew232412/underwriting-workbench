/**
 * Claude Code PreToolUse hook (registered in .claude/settings.json).
 * Before the agent runs `git commit`, verify the wiki is in sync with the code on this branch.
 * Exit code 2 blocks the tool call and shows stderr to the agent.
 */
import { checkDocs } from './docs/check-docs.mts';

interface HookInput {
  tool_name?: string;
  tool_input?: { command?: unknown };
}

const chunks: Buffer[] = [];
for await (const chunk of process.stdin) chunks.push(chunk as Buffer);

let input: HookInput = {};
try {
  input = JSON.parse(Buffer.concat(chunks).toString('utf8')) as HookInput;
} catch {
  process.exit(0);
}

const command = typeof input.tool_input?.command === 'string' ? input.tool_input.command : '';
if (!/\bgit\b[^|;&]*\bcommit\b/.test(command)) process.exit(0);

const { errors } = checkDocs({ includeStaged: true });
if (errors.length > 0) {
  process.stderr.write(
    [
      'Commit blocked: the wiki is out of sync with the code on this branch.',
      ...errors.map((e) => `- ${e}`),
      'Run /update-wiki (or fix the pages listed above), stage the wiki changes, then commit again.',
    ].join('\n') + '\n',
  );
  process.exit(2);
}
process.exit(0);
