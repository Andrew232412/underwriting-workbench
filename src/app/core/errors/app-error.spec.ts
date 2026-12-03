import { HttpErrorResponse } from '@angular/common/http';
import { AppError, toAppError } from './app-error';

const httpError = (status: number, error: unknown = null) =>
  new HttpErrorResponse({ status, error, url: '/api/policies' });

describe('toAppError', () => {
  it.each([
    [0, 'network'],
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'not-found'],
    [409, 'conflict'],
    [422, 'validation'],
    [503, 'server'],
    [418, 'unknown'],
  ] as const)('maps HTTP %i to "%s"', (status, kind) => {
    expect(toAppError(httpError(status)).kind).toBe(kind);
  });

  it('uses the API message and field errors for validation failures', () => {
    const error = toAppError(
      httpError(422, {
        message: 'Validation failed.',
        errors: { policyNumber: 'Must be 7 or 8 digits.' },
      }),
    );

    expect(error.userMessage).toBe('Validation failed.');
    expect(error.fieldErrors).toEqual({ policyNumber: 'Must be 7 or 8 digits.' });
  });

  it('keeps generic copy for server errors instead of leaking backend messages', () => {
    const error = toAppError(httpError(500, { message: 'TypeError at db.js:42' }));

    expect(error.userMessage).toBe('Something went wrong on our side. Please try again.');
    expect(error.status).toBe(500);
  });

  it('wraps non-HTTP errors and passes AppErrors through unchanged', () => {
    const existing = new AppError('conflict', 'Taken');

    expect(toAppError(existing)).toBe(existing);
    expect(toAppError(new Error('boom')).kind).toBe('unknown');
  });
});
