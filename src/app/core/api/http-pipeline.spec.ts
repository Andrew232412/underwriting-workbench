import { HttpClient, HttpContext } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Session } from '../auth/session';
import { DemoSettings } from '../demo/demo-settings';
import { AppError } from '../errors/app-error';
import { SKIP_ERROR_TOAST } from '../errors/error.interceptor';
import { Toasts } from '../notifications/toasts';
import { provideApi } from './provide-api';

describe('HTTP pipeline (auth → mock faults → errors → retry)', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let toasts: Toasts;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideApi(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    toasts = TestBed.inject(Toasts);
  });

  afterEach(() => {
    backend.verify();
    vi.useRealTimers();
  });

  it('sends the role token to the API but not to other hosts', () => {
    TestBed.inject(Session).setRole('viewer');

    http.get('/api/accounts').subscribe();
    http.get('https://example.com/feed').subscribe();

    expect(backend.expectOne('/api/accounts').request.headers.get('Authorization')).toBe(
      'Bearer mock-token.viewer',
    );
    expect(backend.expectOne('https://example.com/feed').request.headers.has('Authorization')).toBe(
      false,
    );
  });

  it('asks the mock API to fail writes when "Simulate API errors" is on', () => {
    TestBed.inject(DemoSettings).setSimulateApiErrors(true);

    http.post('/api/policies', {}).subscribe({ error: () => undefined });

    const req = backend.expectOne('/api/policies');
    expect(req.request.headers.get('X-Mock-Fail')).toBe('writes');
    req.flush(null);
  });

  it('retries a failing GET with backoff and shows no toast when it recovers', async () => {
    vi.useFakeTimers();
    const result = firstValueFrom(http.get<{ ok: boolean }>('/api/accounts'));

    backend.expectOne('/api/accounts').flush(null, { status: 503, statusText: 'Unavailable' });
    await vi.advanceTimersByTimeAsync(300);
    backend.expectOne('/api/accounts').flush(null, { status: 503, statusText: 'Unavailable' });
    await vi.advanceTimersByTimeAsync(900);
    backend.expectOne('/api/accounts').flush({ ok: true });

    await expect(result).resolves.toEqual({ ok: true });
    expect(toasts.toasts()).toEqual([]);
  });

  it('does not retry writes; maps the failure to an AppError and toasts once', async () => {
    const result = firstValueFrom(http.post('/api/policies', {}));

    backend.expectOne('/api/policies').flush(null, { status: 500, statusText: 'Server Error' });

    await expect(result).rejects.toBeInstanceOf(AppError);
    expect(toasts.toasts().map((t) => t.message)).toEqual([
      'Something went wrong on our side. Please try again.',
    ]);
  });

  it('lets a request opt out of the toast when it shows the error inline', async () => {
    const context = new HttpContext().set(SKIP_ERROR_TOAST, true);
    const result = firstValueFrom(http.post('/api/policies', {}, { context }));

    backend
      .expectOne('/api/policies')
      .flush(
        { message: 'A policy with this number already exists.' },
        { status: 409, statusText: 'Conflict' },
      );

    await expect(result).rejects.toMatchObject({
      kind: 'conflict',
      userMessage: 'A policy with this number already exists.',
    });
    expect(toasts.toasts()).toEqual([]);
  });
});
