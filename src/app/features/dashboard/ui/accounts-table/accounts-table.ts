import {
  CdkMenu,
  CdkMenuGroup,
  CdkMenuItem,
  CdkMenuItemRadio,
  CdkMenuTrigger,
} from '@angular/cdk/menu';
import { DatePipe } from '@angular/common';
import { Component, type ElementRef, computed, input, output, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, map } from 'rxjs';
import { Paginator } from '../../../../shared/ui/paginator/paginator';
import { CompactCurrencyPipe } from '../../../../shared/ui/pipes';
import { StateMessage } from '../../../../shared/ui/state-message/state-message';
import { WinnabilityMeter } from '../../../../shared/ui/winnability-meter/winnability-meter';
import { lossRatioTone } from '../../../../shared/util/format';
import type { AccountGroup } from '../../data-access/accounts-list.store';
import {
  ACCOUNT_STATUSES,
  APPETITES,
  type AccountsQuery,
  type GroupField,
  type SortDirection,
  type SortField,
  nextSort,
} from '../../data-access/accounts-query';
import type { AccountRow, AccountStatus } from '../../data-access/models';
import { Icon } from '../../../../shared/ui/icon/icon';

export interface AccountsQueryChange {
  readonly patch: Partial<AccountsQuery>;
  readonly replaceUrl?: boolean;
}

interface Column {
  readonly label: string;
  readonly sortField?: SortField;
  readonly numeric?: boolean;
}

const COLUMNS: readonly Column[] = [
  { label: 'Account name / type', sortField: 'name' },
  { label: 'Line' },
  { label: 'Broker' },
  { label: 'Renewal date', sortField: 'renewalDate' },
  { label: 'Premium', sortField: 'premium', numeric: true },
  { label: 'Rated premium', sortField: 'ratedPremium', numeric: true },
  { label: 'Loss ratio', sortField: 'lossRatio' },
  { label: 'Appetite' },
  { label: 'Status' },
  { label: 'Triage', sortField: 'triageScore' },
  { label: 'Winnability' },
];

const SORT_OPTIONS: readonly { field: SortField; label: string }[] = [
  { field: 'name', label: 'Account name' },
  { field: 'renewalDate', label: 'Renewal date' },
  { field: 'premium', label: 'Premium' },
  { field: 'ratedPremium', label: 'Rated premium' },
  { field: 'lossRatio', label: 'Loss ratio' },
  { field: 'triageScore', label: 'Triage score' },
];

const GROUP_OPTIONS: readonly { field: GroupField | null; label: string }[] = [
  { field: null, label: 'No grouping' },
  { field: 'status', label: 'Status' },
  { field: 'appetite', label: 'Appetite' },
  { field: 'broker', label: 'Broker' },
  { field: 'primaryLine', label: 'Line' },
];

const STATUS_DOT: Readonly<Record<AccountStatus, string>> = {
  Active: 'status-dot--success',
  'Under review': 'status-dot--info',
  Pending: 'status-dot--warning',
  Lapsed: 'status-dot--muted',
};

const SEARCH_DEBOUNCE_MS = 300;

@Component({
  selector: 'app-accounts-table',
  imports: [
    Icon,
    CdkMenu,
    CdkMenuGroup,
    CdkMenuItem,
    CdkMenuItemRadio,
    CdkMenuTrigger,
    CompactCurrencyPipe,
    DatePipe,
    Paginator,
    RouterLink,
    StateMessage,
    WinnabilityMeter,
  ],
  templateUrl: './accounts-table.html',
  styleUrl: './accounts-table.scss',
})
export class AccountsTable {
  readonly query = input.required<AccountsQuery>();
  readonly groups = input.required<readonly AccountGroup[]>();
  readonly total = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly hasCriteria = input(false);
  readonly activeFilterCount = input(0);
  readonly canCreate = input(false);

  readonly queryChange = output<AccountsQueryChange>();
  readonly retry = output();
  readonly open = output<AccountRow>();

  protected readonly columns = COLUMNS;
  protected readonly statuses = ACCOUNT_STATUSES;
  protected readonly appetites = APPETITES;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly directions: readonly SortDirection[] = ['asc', 'desc'];
  protected readonly groupOptions = GROUP_OPTIONS;
  protected readonly statusDot = STATUS_DOT;
  protected readonly toneOf = lossRatioTone;
  protected readonly skeletonRows = [1, 2, 3, 4, 5];

  protected readonly rowCount = computed(() =>
    this.groups().reduce((count, group) => count + group.rows.length, 0),
  );
  protected readonly showSkeleton = computed(() => this.loading() && this.rowCount() === 0);
  protected readonly sortLabel = computed(() => {
    const sort = this.query().sort;
    const option = SORT_OPTIONS.find((o) => o.field === sort?.field);
    return option && sort
      ? `${option.label}, ${sort.direction === 'asc' ? 'ascending' : 'descending'}`
      : null;
  });
  protected readonly groupLabel = computed(
    () =>
      GROUP_OPTIONS.find((o) => o.field === this.query().group && o.field !== null)?.label ?? null,
  );

  private readonly searchTerms = new Subject<string>();
  private readonly section = viewChild.required<ElementRef<HTMLElement>>('section');

  constructor() {
    // Debounced so the URL (and the request) changes once the user pauses typing.
    this.searchTerms
      .pipe(
        map((term) => term.trim()),
        debounceTime(SEARCH_DEBOUNCE_MS),
        takeUntilDestroyed(),
      )
      .subscribe((q) => {
        // Compared with the URL state, not the previous term: Back or "Clear filters" can change q
        // without passing through here, and typing the same term again must still search.
        if (q !== this.query().q) this.queryChange.emit({ patch: { q }, replaceUrl: true });
      });
  }

  protected onSearchInput(event: Event): void {
    this.searchTerms.next((event.target as HTMLInputElement).value);
  }

  protected change(patch: Partial<AccountsQuery>): void {
    this.queryChange.emit({ patch });
  }

  /**
   * Paging keeps the scroll position, like every query change. The paginator sits under the
   * table, so if the table's top has scrolled out of view, bring it back: the new page is read
   * from its first row.
   */
  protected goToPage(page: number): void {
    const section = this.section().nativeElement;
    if (section.getBoundingClientRect().top < 0) {
      const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      section.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'instant' : 'smooth' });
    }
    this.change({ page });
  }

  protected sortBy(field: SortField): void {
    this.change({ sort: nextSort(this.query().sort, field) });
  }

  protected ariaSort(field: SortField | undefined): 'ascending' | 'descending' | 'none' | null {
    if (!field) return null;
    const sort = this.query().sort;
    if (sort?.field !== field) return 'none';
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  protected clearCriteria(): void {
    this.change({ q: '', status: null, appetite: null });
  }
}
