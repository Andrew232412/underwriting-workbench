import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { Toasts } from '../notifications/toasts';
import type { Permission } from './permissions';
import { Session } from './session';

/**
 * Route guard factory: `canActivate: [requirePermission('policy:write')]`.
 * The UI also hides actions the role can't perform, and the API rejects them (403);
 * the guard covers deep links and typed URLs.
 */
export function requirePermission(permission: Permission): CanActivateFn {
  return () => {
    if (inject(Session).can(permission)) return true;
    inject(Toasts).info('Your role has read-only access to this page.');
    return inject(Router).createUrlTree(['/forbidden']);
  };
}
