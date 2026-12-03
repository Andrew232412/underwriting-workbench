export type Role = 'underwriter' | 'viewer';

/** The UI and guards check permissions, never roles, so adding a role touches only this map. */
export type Permission =
  'account:read' | 'task:update' | 'policy:write' | 'recommendation:apply' | 'message:reply';

export const ROLES: readonly Role[] = ['underwriter', 'viewer'];

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  underwriter: 'Underwriter',
  viewer: 'Viewer (read-only)',
};

export const ROLE_PERMISSIONS: Readonly<Record<Role, ReadonlySet<Permission>>> = {
  underwriter: new Set<Permission>([
    'account:read',
    'task:update',
    'policy:write',
    'recommendation:apply',
    'message:reply',
  ]),
  viewer: new Set<Permission>(['account:read']),
};

export function isRole(value: unknown): value is Role {
  return value === 'underwriter' || value === 'viewer';
}
