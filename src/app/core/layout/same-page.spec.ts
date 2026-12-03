import { isSamePage, pathOf } from './same-page';

describe('isSamePage (focus and scroll after navigation)', () => {
  it.each([
    ['/dashboard', '/dashboard', true],
    ['/accounts/103', '/accounts/103/policies/new', true],
    ['/accounts/103/policies/5001/edit', '/accounts/103', true],
    ['/accounts/103', '/accounts/104', false],
    ['/accounts/10', '/accounts/103', false],
    ['/dashboard', '/accounts/103', false],
  ])('%s → %s is the same page: %s', (previous, current, expected) => {
    expect(isSamePage(previous, current)).toBe(expected);
  });

  it('compares paths without query params and fragments', () => {
    expect(pathOf('/dashboard?page=2&sort=name#my-accounts')).toBe('/dashboard');
  });
});
