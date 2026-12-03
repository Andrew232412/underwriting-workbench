import { isSamePage } from './shell';

describe('isSamePage (focus management after navigation)', () => {
  it.each([
    ['/dashboard', '/dashboard', true],
    ['/accounts/103', '/accounts/103/policies/new', true],
    ['/accounts/103/policies/5001/edit', '/accounts/103', true],
    ['/accounts/103', '/accounts/104', false],
    ['/accounts/10', '/accounts/103', false],
    ['/dashboard', '/accounts/103', false],
  ])('%s → %s keeps focus: %s', (previous, current, expected) => {
    expect(isSamePage(previous, current)).toBe(expected);
  });
});
