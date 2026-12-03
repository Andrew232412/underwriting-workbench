import { HttpParams } from '@angular/common/http';
import type { Params } from '@angular/router';
import type { AccountStatus, Appetite } from './models';

export const ACCOUNT_STATUSES: readonly AccountStatus[] = [
  'Active',
  'Under review',
  'Pending',
  'Lapsed',
];
export const APPETITES: readonly Appetite[] = ['High', 'Medium', 'Cautious'];
export const SORT_FIELDS = [
  'name',
  'renewalDate',
  'premium',
  'ratedPremium',
  'lossRatio',
  'triageScore',
] as const;
export const GROUP_FIELDS = ['status', 'appetite', 'broker', 'primaryLine'] as const;
export const PAGE_SIZE = 10;

export type SortField = (typeof SORT_FIELDS)[number];
export type GroupField = (typeof GROUP_FIELDS)[number];
export type SortDirection = 'asc' | 'desc';

export interface AccountsSort {
  readonly field: SortField;
  readonly direction: SortDirection;
}

/** Everything that defines the "My accounts" table. Lives in the URL, so it survives reloads. */
export interface AccountsQuery {
  readonly q: string;
  readonly status: AccountStatus | null;
  readonly appetite: Appetite | null;
  readonly sort: AccountsSort | null;
  readonly group: GroupField | null;
  readonly page: number;
}

export const DEFAULT_ACCOUNTS_QUERY: AccountsQuery = {
  q: '',
  status: null,
  appetite: null,
  sort: null,
  group: null,
  page: 1,
};

/** URL query param names. `sort` uses a leading "-" for descending: `?sort=-premium`. */
export interface AccountsUrlParams {
  q?: string | null;
  status?: string | null;
  appetite?: string | null;
  sort?: string | null;
  group?: string | null;
  page?: string | null;
}

function oneOf<T extends string>(
  allowed: readonly T[],
  value: string | null | undefined,
): T | null {
  return allowed.find((item) => item === value) ?? null;
}

/**
 * URL → query. Anything invalid (hand-edited or stale links) falls back to the default instead of
 * breaking the page.
 */
export function parseAccountsQuery(params: AccountsUrlParams): AccountsQuery {
  const rawSort = params.sort ?? '';
  const descending = rawSort.startsWith('-');
  const sortField = oneOf(SORT_FIELDS, descending ? rawSort.slice(1) : rawSort);
  const page = Number(params.page);
  return {
    q: (params.q ?? '').trim(),
    status: oneOf(ACCOUNT_STATUSES, params.status),
    appetite: oneOf(APPETITES, params.appetite),
    sort: sortField ? { field: sortField, direction: descending ? 'desc' : 'asc' } : null,
    group: oneOf(GROUP_FIELDS, params.group),
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

/**
 * Query → URL. Defaults become `null`, which removes the param when navigating with
 * queryParamsHandling 'merge', so shared links stay short.
 */
export function toUrlParams(query: AccountsQuery): Params {
  return {
    q: query.q || null,
    status: query.status,
    appetite: query.appetite,
    sort: query.sort ? `${query.sort.direction === 'desc' ? '-' : ''}${query.sort.field}` : null,
    group: query.group,
    page: query.page > 1 ? String(query.page) : null,
  };
}

/** Query → json-server parameters. Grouping sorts by the group field first so groups are contiguous. */
export function toHttpParams(query: AccountsQuery): HttpParams {
  let params = new HttpParams().set('_page', query.page).set('_limit', PAGE_SIZE);
  if (query.q) params = params.set('q', query.q);
  if (query.status) params = params.set('status', query.status);
  if (query.appetite) params = params.set('appetite', query.appetite);

  const sortFields: string[] = [];
  const orders: SortDirection[] = [];
  if (query.group) {
    sortFields.push(query.group);
    orders.push('asc');
  }
  if (query.sort) {
    sortFields.push(query.sort.field);
    orders.push(query.sort.direction);
  }
  if (sortFields.length > 0) {
    params = params.set('_sort', sortFields.join(',')).set('_order', orders.join(','));
  }
  return params;
}

export function sameAccountsQuery(a: AccountsQuery, b: AccountsQuery): boolean {
  return (
    a.q === b.q &&
    a.status === b.status &&
    a.appetite === b.appetite &&
    a.group === b.group &&
    a.page === b.page &&
    a.sort?.field === b.sort?.field &&
    a.sort?.direction === b.sort?.direction
  );
}

/** Next sort when a column header is clicked: asc → desc → none. */
export function nextSort(current: AccountsSort | null, field: SortField): AccountsSort | null {
  if (current?.field !== field) return { field, direction: 'asc' };
  return current.direction === 'asc' ? { field, direction: 'desc' } : null;
}
