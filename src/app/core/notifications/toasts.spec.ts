import { TestBed } from '@angular/core/testing';
import { DEDUPE_WINDOW_MS, MAX_VISIBLE_TOASTS, Toasts } from './toasts';

describe('Toasts', () => {
  let toasts: Toasts;

  beforeEach(() => {
    vi.useFakeTimers();
    toasts = TestBed.inject(Toasts);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows identical messages once within the dedupe window', () => {
    toasts.error('Server unavailable');
    toasts.error('Server unavailable');
    expect(toasts.toasts()).toHaveLength(1);

    vi.advanceTimersByTime(DEDUPE_WINDOW_MS);
    toasts.error('Server unavailable');
    expect(toasts.toasts()).toHaveLength(2);
  });

  it('dismisses automatically, but not while paused', () => {
    const id = toasts.success('Saved');
    if (id === null) throw new Error('expected a toast');

    toasts.pause(id);
    vi.advanceTimersByTime(60_000);
    expect(toasts.toasts()).toHaveLength(1);

    toasts.resume(id);
    vi.advanceTimersByTime(4000);
    expect(toasts.toasts()).toHaveLength(0);
  });

  it(`keeps at most ${MAX_VISIBLE_TOASTS} toasts, dropping the oldest`, () => {
    for (let i = 1; i <= MAX_VISIBLE_TOASTS + 2; i++) toasts.info(`Message ${i}`);

    expect(toasts.toasts().map((t) => t.message)).toEqual([
      'Message 3',
      'Message 4',
      'Message 5',
      'Message 6',
    ]);
  });
});
