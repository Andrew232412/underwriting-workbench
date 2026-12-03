import { inject } from '@angular/core';
import { type ResolveFn, RedirectCommand, Router } from '@angular/router';
import { EMPTY, catchError, map, of } from 'rxjs';
import { toAppError } from '../../../core/errors/app-error';
import type { NotFoundInfo } from '../../../core/pages/system-pages';
import { Toasts } from '../../../core/notifications/toasts';
import { AccountApi } from './account.api';
import type { Account } from './models';

function accountId(param: string | null): number | null {
  const id = Number(param);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Prefetches the account before the page renders, so the header never shows a blank state.
 * Only the account itself is resolved; policies, messages and analytics load on the page with
 * their own skeletons, which keeps navigation fast.
 *  - 404 or a malformed id → "Account not found" (URL kept, so the user sees what they typed)
 *  - any other error → a toast and the navigation is cancelled (the user stays where they were)
 */
export const accountResolver: ResolveFn<Account> = (route) => {
  const router = inject(Router);
  const toasts = inject(Toasts);
  const info: NotFoundInfo = { missing: 'account' };
  const notFound = new RedirectCommand(router.parseUrl('/not-found'), {
    skipLocationChange: true,
    info,
  });

  const id = accountId(route.paramMap.get('accountId'));
  if (id === null) return notFound;

  return inject(AccountApi)
    .account(id)
    .pipe(
      catchError((error: unknown) => {
        const appError = toAppError(error);
        if (appError.kind === 'not-found') return of(notFound);
        toasts.error(appError.userMessage);
        return EMPTY;
      }),
    );
};

/** Page title from the same cached request as the resolver (one HTTP call for both). */
export const accountTitleResolver: ResolveFn<string> = (route) => {
  const id = accountId(route.paramMap.get('accountId'));
  if (id === null) return 'Account';
  return inject(AccountApi)
    .account(id)
    .pipe(
      map((account) => account.name),
      catchError(() => of('Account')),
    );
};
