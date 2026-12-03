import { TestBed } from '@angular/core/testing';
import { BROWSER_STORAGE } from '../browser/storage';
import { Session } from './session';

describe('Session', () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: BROWSER_STORAGE,
          useValue: {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => store.set(key, value),
          },
        },
      ],
    });
  });

  it('defaults to underwriter with write permissions', () => {
    const session = TestBed.inject(Session);

    expect(session.role()).toBe('underwriter');
    expect(session.can('policy:write')).toBe(true);
  });

  it('restores a persisted role and ignores garbage values', () => {
    store.set('uw.session.role', 'viewer');
    expect(TestBed.inject(Session).can('policy:write')).toBe(false);

    TestBed.resetTestingModule();
    store.set('uw.session.role', 'admin');
    TestBed.configureTestingModule({
      providers: [
        {
          provide: BROWSER_STORAGE,
          useValue: { getItem: () => 'admin', setItem: () => undefined },
        },
      ],
    });
    expect(TestBed.inject(Session).role()).toBe('underwriter');
  });

  it('persists role changes and updates the token', () => {
    const session = TestBed.inject(Session);

    session.setRole('viewer');

    expect(store.get('uw.session.role')).toBe('viewer');
    expect(session.token()).toBe('mock-token.viewer');
  });
});
