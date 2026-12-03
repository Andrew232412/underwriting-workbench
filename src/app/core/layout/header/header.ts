import {
  CdkMenu,
  CdkMenuGroup,
  CdkMenuItem,
  CdkMenuItemCheckbox,
  CdkMenuItemRadio,
  CdkMenuTrigger,
} from '@angular/cdk/menu';
import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { ROLES, ROLE_LABELS, type Role } from '../../auth/permissions';
import { Session } from '../../auth/session';
import { DemoSettings } from '../../demo/demo-settings';
import { Toasts } from '../../notifications/toasts';
import { HeaderData } from './header-data';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-header',
  imports: [
    Icon,
    Avatar,
    CdkMenu,
    CdkMenuGroup,
    CdkMenuItem,
    CdkMenuItemCheckbox,
    CdkMenuItemRadio,
    CdkMenuTrigger,
  ],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  protected readonly data = inject(HeaderData);
  protected readonly session = inject(Session);
  protected readonly demo = inject(DemoSettings);
  private readonly toasts = inject(Toasts);
  private readonly router = inject(Router);

  protected readonly roles = ROLES;
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly greeting = computed(() => {
    const user = this.data.user();
    const tasks = this.data.openTasks();
    const hello = user ? `Hi ${user.firstName}, welcome!` : 'Welcome!';
    if (typeof tasks !== 'number') return hello;
    return `${hello} You have ${tasks} open ${tasks === 1 ? 'task' : 'tasks'}.`;
  });

  protected readonly userName = computed(() => this.data.user()?.fullName ?? 'Current user');

  protected selectRole(role: Role): void {
    if (role === this.session.role()) return;
    this.session.setRole(role);
    this.toasts.info(`You are now working as ${ROLE_LABELS[role]}.`);
  }

  protected toggleApiErrors(): void {
    const enabled = !this.demo.simulateApiErrors();
    this.demo.setSimulateApiErrors(enabled);
    this.toasts.info(
      enabled ? 'API errors are simulated: saving will fail.' : 'API error simulation is off.',
    );
  }

  /** Results are in My accounts, below the fold on the dashboard: the fragment scrolls there. */
  protected search(term: string): void {
    const q = term.trim();
    void this.router.navigate(['/dashboard'], {
      queryParams: { q: q || null },
      fragment: 'my-accounts',
    });
  }
}
