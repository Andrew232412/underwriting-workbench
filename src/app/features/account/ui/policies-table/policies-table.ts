import {
  CdkMenu,
  CdkMenuGroup,
  CdkMenuItem,
  CdkMenuItemRadio,
  CdkMenuTrigger,
} from '@angular/cdk/menu';
import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../../shared/ui/icon/icon';
import { Percent1Pipe, UsdPipe } from '../../../../shared/ui/pipes';
import { StateMessage } from '../../../../shared/ui/state-message/state-message';
import { lossRatioTone } from '../../../../shared/util/format';
import type { Group, PolicyFilter } from '../../data-access/account.store';
import type { Policy, PolicyStatus } from '../../data-access/models';
import { type PolicyTotals, rateChange } from '../../data-access/policy-math';
import { lineStyle } from '../line-style';

/** Rate changes above this are highlighted (the mockup marks 6.1% and 10% red, 3.3% plain). */
export const RATE_CHANGE_ALERT = 5;

const STATUS_OPTIONS: readonly { value: PolicyStatus | null; label: string }[] = [
  { value: null, label: 'All statuses' },
  { value: 'Active', label: 'Active' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Expired', label: 'Expired' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const GROUP_OPTIONS: readonly { value: PolicyFilter['group']; label: string }[] = [
  { value: null, label: 'No grouping' },
  { value: 'lineOfBusiness', label: 'Line of business' },
  { value: 'status', label: 'Status' },
];

const STATUS_DOT: Readonly<Record<PolicyStatus, string>> = {
  Active: 'status-dot--success',
  Pending: 'status-dot--warning',
  Expired: 'status-dot--muted',
  Cancelled: 'status-dot--danger',
};

@Component({
  selector: 'app-policies-table',
  imports: [
    CdkMenu,
    CdkMenuGroup,
    CdkMenuItem,
    CdkMenuItemRadio,
    CdkMenuTrigger,
    DatePipe,
    Icon,
    Percent1Pipe,
    RouterLink,
    StateMessage,
    UsdPipe,
  ],
  templateUrl: './policies-table.html',
  styleUrl: './policies-table.scss',
})
export class PoliciesTable {
  readonly groups = input.required<readonly Group<Policy>[]>();
  readonly totals = input.required<PolicyTotals>();
  readonly filter = input.required<PolicyFilter>();
  readonly status = input.required<'loading' | 'success' | 'error'>();
  /** Rows with a save in flight (optimistic). */
  readonly savingIds = input<readonly number[]>([]);
  readonly canEdit = input(false);

  readonly filterChange = output<Partial<PolicyFilter>>();
  readonly retry = output();

  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly groupOptions = GROUP_OPTIONS;
  protected readonly statusDot = STATUS_DOT;
  protected readonly style = lineStyle;
  protected readonly rateChange = rateChange;
  protected readonly toneOf = lossRatioTone;
  protected readonly rateAlert = RATE_CHANGE_ALERT;

  protected onSearch(event: Event): void {
    this.filterChange.emit({ q: (event.target as HTMLInputElement).value });
  }
}
