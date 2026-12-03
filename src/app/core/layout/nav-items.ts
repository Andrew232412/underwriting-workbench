import type { IconName } from '../../shared/ui/icon/icon';

export interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: IconName;
}

/** Primary navigation, in mockup order. UI configuration, not data. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: 'home' },
  { label: 'Accounts', path: '/accounts', icon: 'database' },
  { label: 'Brokers', path: '/brokers', icon: 'users' },
  { label: 'Submissions', path: '/submissions', icon: 'file-import' },
  { label: 'Organizations', path: '/organizations', icon: 'building' },
  { label: 'Goals & Rules', path: '/goals', icon: 'target' },
  { label: 'Admin', path: '/admin', icon: 'key' },
];
