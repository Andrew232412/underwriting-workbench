import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DEFAULT_ACCOUNTS_QUERY } from './accounts-query';
import { AccountsListStore, groupRows } from './accounts-list.store';
import type { AccountRow } from './models';

const row = (id: number, status: AccountRow['status']) =>
  ({ id, name: `Account ${id}`, status }) as AccountRow;

describe('AccountsListStore', () => {
  let store: InstanceType<typeof AccountsListStore>;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AccountsListStore,
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    store = TestBed.inject(AccountsListStore);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
  });

  it('cancels the previous request when the query changes (last request wins)', () => {
    store.connect({ ...DEFAULT_ACCOUNTS_QUERY, q: 'mar' });
    store.connect({ ...DEFAULT_ACCOUNTS_QUERY, q: 'marine' });

    const [first, second] = backend.match((req) => req.url === '/api/accounts');
    expect(first?.cancelled).toBe(true);
    expect(second?.request.params.get('q')).toBe('marine');

    second?.flush([row(103, 'Active')], { headers: { 'X-Total-Count': '1' } });

    expect(store.rows().map((r) => r.id)).toEqual([103]);
    expect(store.total()).toBe(1);
    expect(store.isLoaded()).toBe(true);
  });

  it('exposes a user-facing error and recovers on retry', () => {
    store.connect(DEFAULT_ACCOUNTS_QUERY);
    backend
      .expectOne((req) => req.url === '/api/accounts')
      .flush(null, { status: 500, statusText: 'x' });
    // The retry interceptor isn't registered here, so the first failure surfaces directly.
    expect(store.isError()).toBe(true);
    expect(store.requestError()).toContain('Something went wrong');

    store.retry();
    backend
      .expectOne((req) => req.url === '/api/accounts')
      .flush([], { headers: { 'X-Total-Count': '0' } });

    expect(store.isEmpty()).toBe(true);
    expect(store.isError()).toBe(false);
  });
});

describe('groupRows', () => {
  it('groups consecutive rows by the chosen field', () => {
    const groups = groupRows([row(1, 'Active'), row(2, 'Active'), row(3, 'Pending')], 'status');

    expect(groups.map((g) => [g.key, g.rows.length])).toEqual([
      ['Active', 2],
      ['Pending', 1],
    ]);
  });
});
