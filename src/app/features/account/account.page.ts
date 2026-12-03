import { Component, inject, input } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Session } from '../../core/auth/session';
import { AccountStore } from './data-access/account.store';
import type { Account } from './data-access/models';
import { AccountHeader } from './ui/account-header';
import { Communication } from './ui/communication/communication';
import { DecisionSupport } from './ui/decision-support/decision-support';
import { PerformanceMetrics } from './ui/performance-metrics';
import { PolicyCards } from './ui/policy-cards';
import { PoliciesTable } from './ui/policies-table/policies-table';
import { StatusCompliance } from './ui/status-compliance';

/**
 * Container for the account screen. The account arrives resolved (router input binding); the
 * store loads the rest per section. Sections below the fold are deferred until they scroll into
 * view, so their code isn't part of the first render.
 */
@Component({
  selector: 'app-account-page',
  imports: [
    AccountHeader,
    Communication,
    DecisionSupport,
    PerformanceMetrics,
    PoliciesTable,
    PolicyCards,
    RouterOutlet,
    StatusCompliance,
  ],
  providers: [AccountStore],
  templateUrl: './account.page.html',
  styleUrl: './account.page.scss',
})
export class AccountPage {
  /** From the route resolver. */
  readonly account = input.required<Account>();

  protected readonly store = inject(AccountStore);
  protected readonly session = inject(Session);

  constructor() {
    // rxMethod tracks the signal: navigating to another account reuses this component and
    // reconnects the store, cancelling the previous account's requests.
    this.store.connect(this.account);
  }
}
