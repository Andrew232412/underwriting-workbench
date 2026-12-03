import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '../../core/auth/session';
import { HeaderData } from '../../core/layout/header/header-data';
import { AccountsListStore } from './data-access/accounts-list.store';
import { parseAccountsQuery, sameAccountsQuery } from './data-access/accounts-query';
import { InsightsStore } from './data-access/insights.store';
import type { AccountRow, WorkItem } from './data-access/models';
import { WorkQueueStore, parseQueue } from './data-access/work-queue.store';
import { AccountsTable } from './ui/accounts-table/accounts-table';
import { MarketNews } from './ui/market-news';
import { PortfolioGoalsCard } from './ui/portfolio-goals/portfolio-goals';
import { QuickActions } from './ui/quick-actions';
import { WorkQueue } from './ui/work-queue/work-queue';

/**
 * Container for the dashboard. Query params arrive as inputs (router input binding), are parsed
 * once here and connected to the stores; UI components only receive values and emit intents.
 */
@Component({
  selector: 'app-dashboard-page',
  imports: [AccountsTable, MarketNews, PortfolioGoalsCard, QuickActions, WorkQueue],
  providers: [AccountsListStore, WorkQueueStore, InsightsStore],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage {
  // Query params, bound by withComponentInputBinding().
  readonly queue = input<string>();
  readonly q = input<string>();
  readonly status = input<string>();
  readonly appetite = input<string>();
  readonly sort = input<string>();
  readonly group = input<string>();
  readonly page = input<string>();

  protected readonly workQueue = inject(WorkQueueStore);
  protected readonly accounts = inject(AccountsListStore);
  protected readonly insights = inject(InsightsStore);
  protected readonly session = inject(Session);
  private readonly headerData = inject(HeaderData);
  private readonly router = inject(Router);

  protected readonly currentUser = computed(() => this.headerData.user()?.fullName ?? null);

  constructor() {
    this.workQueue.connect(computed(() => parseQueue(this.queue())));
    this.accounts.connect(
      computed(
        () =>
          parseAccountsQuery({
            q: this.q(),
            status: this.status(),
            appetite: this.appetite(),
            sort: this.sort(),
            group: this.group(),
            page: this.page(),
          }),
        // Re-render-only changes (e.g. the queue tab) must not refetch the accounts table.
        { equal: sameAccountsQuery },
      ),
    );
  }

  protected openAccount(account: Pick<AccountRow, 'id'>): void {
    void this.router.navigate(['/accounts', account.id]);
  }

  protected completeTask(item: WorkItem): void {
    this.workQueue.setStatus(item, 'Completed');
  }
}
