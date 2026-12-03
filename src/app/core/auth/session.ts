import { Service, computed, inject, signal } from '@angular/core';
import { BROWSER_STORAGE } from '../browser/storage';
import { type Permission, ROLE_PERMISSIONS, type Role, isRole } from './permissions';

const STORAGE_KEY = 'uw.session.role';

/**
 * Mock session: the current role, switchable from the avatar menu and persisted across reloads.
 * A real app would derive the role from the identity provider's token; nothing else would change,
 * because the rest of the app only asks `can(permission)`.
 */
@Service()
export class Session {
  private readonly storage = inject(BROWSER_STORAGE);

  readonly role = signal<Role>(this.restoreRole());
  readonly permissions = computed(() => ROLE_PERMISSIONS[this.role()]);
  /** Bearer token understood by the mock API. */
  readonly token = computed(() => `mock-token.${this.role()}`);

  /** Reactive when read inside templates, computed() or effects. */
  can(permission: Permission): boolean {
    return this.permissions().has(permission);
  }

  setRole(role: Role): void {
    this.role.set(role);
    this.storage.setItem(STORAGE_KEY, role);
  }

  private restoreRole(): Role {
    const stored = this.storage.getItem(STORAGE_KEY);
    return isRole(stored) ? stored : 'underwriter';
  }
}
