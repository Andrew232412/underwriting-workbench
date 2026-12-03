import type { Routes } from '@angular/router';

const comingSoon = () => import('./core/pages/system-pages').then((m) => m.ComingSoonPage);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Dashboard',
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
  },
  // The account feature replaces this placeholder in its own PR.
  { path: 'accounts', title: 'Accounts', loadComponent: comingSoon, data: { section: 'Accounts' } },
  { path: 'brokers', title: 'Brokers', loadComponent: comingSoon, data: { section: 'Brokers' } },
  {
    path: 'submissions',
    title: 'Submissions',
    loadComponent: comingSoon,
    data: { section: 'Submissions' },
  },
  {
    path: 'organizations',
    title: 'Organizations',
    loadComponent: comingSoon,
    data: { section: 'Organizations' },
  },
  {
    path: 'goals',
    title: 'Goals & Rules',
    loadComponent: comingSoon,
    data: { section: 'Goals & Rules' },
  },
  { path: 'admin', title: 'Admin', loadComponent: comingSoon, data: { section: 'Admin' } },
  {
    path: 'forbidden',
    title: 'Access denied',
    loadComponent: () => import('./core/pages/system-pages').then((m) => m.ForbiddenPage),
  },
  {
    path: '**',
    title: 'Page not found',
    loadComponent: () => import('./core/pages/system-pages').then((m) => m.NotFoundPage),
  },
];
