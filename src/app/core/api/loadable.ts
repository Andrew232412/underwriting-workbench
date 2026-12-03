import { type Observable, catchError, map, of, startWith } from 'rxjs';
import { toAppError } from '../errors/app-error';

/** A value that is loading, loaded or failed, as one discriminated union for templates. */
export type Loadable<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly value: T }
  | { readonly status: 'error'; readonly message: string };

/** Wraps a request so it emits loading → success | error and never errors itself. */
export function toLoadable<T>(source: Observable<T>): Observable<Loadable<T>> {
  return source.pipe(
    map((value): Loadable<T> => ({ status: 'success', value })),
    startWith<Loadable<T>>({ status: 'loading' }),
    catchError((error: unknown) =>
      of<Loadable<T>>({ status: 'error', message: toAppError(error).userMessage }),
    ),
  );
}
