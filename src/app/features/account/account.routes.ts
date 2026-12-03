import type { Routes } from '@angular/router';
import { requirePermission } from '../../core/auth/require-permission.guard';
import { AccountPage } from './account.page';
import { accountResolver, accountTitleResolver } from './data-access/account.resolver';

export const ACCOUNT_ROUTES: Routes = [
  {
    // The accounts list is outside this release; the dashboard's "My accounts" table covers it.
    path: '',
    title: 'Accounts',
    loadComponent: () => import('../../core/pages/system-pages').then((m) => m.ComingSoonPage),
    data: { section: 'Accounts' },
  },
  {
    path: ':accountId',
    title: accountTitleResolver,
    canActivate: [requirePermission('account:read')],
    resolve: { account: accountResolver },
    component: AccountPage,
    children: [
      {
        path: 'policies/new',
        title: 'New policy',
        canActivate: [requirePermission('policy:write')],
        loadComponent: () => import('./forms/policy-editor.route').then((m) => m.PolicyEditorRoute),
      },
      {
        path: 'policies/:policyId/edit',
        title: 'Edit policy',
        canActivate: [requirePermission('policy:write')],
        loadComponent: () => import('./forms/policy-editor.route').then((m) => m.PolicyEditorRoute),
      },
    ],
  },
];
