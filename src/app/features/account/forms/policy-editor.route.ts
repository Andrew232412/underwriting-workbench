import { Dialog, type DialogRef } from '@angular/cdk/dialog';
import { Location } from '@angular/common';
import { Component, DestroyRef, Injector, effect, inject, input, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { pathOf } from '../../../core/layout/same-page';
import { Toasts } from '../../../core/notifications/toasts';
import { AccountStore } from '../data-access/account.store';
import type { Policy } from '../data-access/models';
import { PolicyFormDialog, type PolicyFormData } from './policy-form-dialog';

/**
 * Routed dialog: /accounts/:id/policies/new and /accounts/:id/policies/:policyId/edit.
 * A route (not just a button handler) gives the form a deep link, lets the route guard check
 * `policy:write`, and makes Back close the dialog. The component renders nothing itself; it opens
 * the CDK dialog with its own injector, so the form shares the account page's store.
 */
@Component({ selector: 'app-policy-editor-route', template: '' })
export class PolicyEditorRoute {
  /** Route param, bound by withComponentInputBinding(); undefined when creating. */
  readonly policyId = input<string>();

  private readonly dialog = inject(Dialog);
  private readonly store = inject(AccountStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly toasts = inject(Toasts);
  private readonly location = inject(Location);
  /**
   * Opened from its account page, so closing can go back in history and Back afterwards doesn't
   * reopen the dialog. A deep link has no such entry to go back to.
   */
  private readonly openedFromAccount = this.cameFromAccountPage();
  private dialogRef: DialogRef<Policy, PolicyFormDialog> | null = null;
  private leaving = false;

  constructor() {
    // Editing a deep-linked policy has to wait for the policies to load.
    effect(() => {
      if (this.dialogRef) return;
      const id = this.policyId();
      if (id === undefined) {
        untracked(() => this.open(null));
        return;
      }
      const status = this.store.policiesStatus().status;
      if (status === 'loading') return;
      if (status === 'error') {
        // The policies section already shows the failure with "Try again".
        untracked(() => this.backToAccount());
        return;
      }
      const policy = this.store.policyEntityMap()[Number(id)];
      untracked(() => {
        if (policy) {
          this.open(policy);
        } else {
          this.toasts.error("That policy doesn't exist on this account.");
          this.backToAccount();
        }
      });
    });

    inject(DestroyRef).onDestroy(() => {
      // Navigating away (Back, a link) closes the dialog without navigating a second time.
      this.leaving = true;
      this.dialogRef?.close();
    });
  }

  private open(policy: Policy | null): void {
    this.dialogRef = this.dialog.open<Policy, PolicyFormData, PolicyFormDialog>(PolicyFormDialog, {
      data: { policy },
      injector: this.injector,
      ariaLabelledBy: 'policy-form-title',
      // Start on the first field rather than the close button.
      autoFocus: '#policyNumber',
      restoreFocus: true,
    });
    this.dialogRef.closed.subscribe(() => {
      if (!this.leaving) this.backToAccount();
    });
  }

  /**
   * Back in history when the dialog was opened from the account page. Otherwise replace the
   * dialog's URL with the account page. Relative to the parent route: '..' from 'policies/new'
   * would only drop one URL segment and land on /accounts/:id/policies, which doesn't exist.
   */
  private backToAccount(): void {
    if (this.openedFromAccount) {
      this.location.back();
    } else {
      void this.router.navigate(['.'], { relativeTo: this.route.parent, replaceUrl: true });
    }
  }

  private cameFromAccountPage(): boolean {
    const previous = this.router.currentNavigation()?.previousNavigation?.finalUrl;
    if (!previous || !this.route.parent) return false;
    const account = this.router.createUrlTree(['.'], { relativeTo: this.route.parent });
    return pathOf(this.router.serializeUrl(previous)) === pathOf(this.router.serializeUrl(account));
  }
}
