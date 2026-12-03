import type { IconName } from '../../../shared/ui/icon/icon';

export interface LineStyle {
  readonly icon: IconName;
  /** CSS custom property holding the line's accent colour (from the mockup). */
  readonly color: string;
}

const LINE_STYLES: Readonly<Record<string, LineStyle>> = {
  'Marine Cargo': { icon: 'ship', color: 'var(--color-primary)' },
  'General Liability': { icon: 'shield-check', color: 'var(--color-success)' },
  'Workers Comp': { icon: 'user-shield', color: 'var(--color-accent-purple)' },
  Property: { icon: 'office', color: 'var(--color-warning)' },
  Umbrella: { icon: 'umbrella', color: 'var(--color-danger-text)' },
};

const DEFAULT_STYLE: LineStyle = { icon: 'shield-check', color: 'var(--color-primary)' };

export function lineStyle(line: string): LineStyle {
  return LINE_STYLES[line] ?? DEFAULT_STYLE;
}
