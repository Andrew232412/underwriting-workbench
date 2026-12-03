import { initialsOf } from './initials';

describe('initialsOf', () => {
  it.each([
    ['Sam Masters', 'SM'],
    ['Maritime Logistics Corp', 'ML'],
    ['Arthur', 'AR'],
    ['Bernier - Pouros', 'BP'],
    ['  ', ''],
  ])('%s -> %s', (name, expected) => {
    expect(initialsOf(name)).toBe(expected);
  });
});
