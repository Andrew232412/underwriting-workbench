import { TestBed } from '@angular/core/testing';
import { Subject, defer, firstValueFrom, of, throwError } from 'rxjs';
import { ApiCache, DEFAULT_TTL_MS } from './api-cache';

describe('ApiCache', () => {
  let cache: ApiCache;
  let calls: number;

  beforeEach(() => {
    vi.useFakeTimers();
    cache = TestBed.inject(ApiCache);
    calls = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const request = (value: string) => () =>
    defer(() => {
      calls++;
      return of(value);
    });

  it('shares one in-flight request between concurrent subscribers', async () => {
    const response = new Subject<string>();
    const source = () =>
      defer(() => {
        calls++;
        return response;
      });

    const first = firstValueFrom(cache.get('/counts', source));
    const second = firstValueFrom(cache.get('/counts', source));
    response.next('12');
    response.complete();

    expect(await Promise.all([first, second])).toEqual(['12', '12']);
    expect(calls).toBe(1);
  });

  it('serves from cache within the TTL and refetches after it', async () => {
    await firstValueFrom(cache.get('/news', request('a')));
    await firstValueFrom(cache.get('/news', request('a')));
    expect(calls).toBe(1);

    vi.advanceTimersByTime(DEFAULT_TTL_MS + 1);
    await firstValueFrom(cache.get('/news', request('b')));
    expect(calls).toBe(2);
  });

  it('does not cache failures', async () => {
    const failing = () =>
      defer(() => {
        calls++;
        return throwError(() => new Error('503'));
      });

    await expect(firstValueFrom(cache.get('/goals', failing))).rejects.toThrow('503');
    await expect(firstValueFrom(cache.get('/goals', request('ok')))).resolves.toBe('ok');
    expect(calls).toBe(2);
  });

  it('invalidates by key prefix', async () => {
    await firstValueFrom(cache.get('/accounts/103', request('x')));
    await firstValueFrom(cache.get('/accounts/104', request('y')));

    cache.invalidate('/accounts/103');
    await firstValueFrom(cache.get('/accounts/103', request('x2')));
    await firstValueFrom(cache.get('/accounts/104', request('y2')));

    expect(calls).toBe(3);
  });

  it('lets watchers refetch after an invalidation, and only for matching keys', () => {
    let counts = 12;
    const values: number[] = [];
    const goals: string[] = [];
    cache.watch('/work-queue/counts', () => of(counts)).subscribe((v) => values.push(v));
    cache.watch('/goals', request('goals')).subscribe((v) => goals.push(v));

    counts = 11;
    cache.invalidate('/work-queue/counts');

    expect(values).toEqual([12, 11]);
    expect(goals).toEqual(['goals']);
  });
});
