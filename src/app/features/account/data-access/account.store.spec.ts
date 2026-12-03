import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Toasts } from '../../../core/notifications/toasts';
import { AccountStore, groupBy } from './account.store';
import type { Account, Recommendation } from './models';

const account = { id: 103, name: 'Maritime Logistics Corp' } as Account;
const other = { id: 104, name: 'GreenField Energy Ltd' } as Account;
const recommendation: Recommendation = {
  id: 1,
  title: 'Offer 5% premium discount',
  rationale: '…',
  status: 'open',
};

describe('AccountStore', () => {
  let store: InstanceType<typeof AccountStore>;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AccountStore, provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(AccountStore);
    backend = TestBed.inject(HttpTestingController);
  });

  function flushSections(id: number) {
    backend.expectOne(`/api/policies?accountId=${id}`).flush([]);
    backend.expectOne(`/api/messages?accountId=${id}&_sort=sentAt&_order=desc`).flush([]);
    backend.expectOne(`/api/recommendations?accountId=${id}`).flush([recommendation]);
    backend.expectOne(`/api/winnability?accountId=${id}`).flush([]);
  }

  it('cancels the previous account’s requests when the account changes', () => {
    store.connect(account);
    store.connect(other);

    const stale = backend.match((req) => req.params.get('accountId') === '103');
    expect(stale).toHaveLength(4);
    expect(stale.every((req) => req.cancelled)).toBe(true);
    flushSections(104);
    expect(store.account()?.id).toBe(104);
  });

  it('applies a recommendation optimistically and rolls back on failure', () => {
    store.connect(account);
    flushSections(103);

    store.applyRecommendation(recommendation);
    expect(store.recommendationEntities()[0]?.status).toBe('applied');

    backend.expectOne('/api/recommendations/1').flush(null, { status: 500, statusText: 'x' });

    expect(store.recommendationEntities()[0]?.status).toBe('open');
    expect(TestBed.inject(Toasts).toasts()[0]?.message).toContain('was not applied');
  });

  it('reports a section failure without affecting the others', () => {
    store.connect(account);
    backend.expectOne('/api/policies?accountId=103').flush(null, { status: 500, statusText: 'x' });
    backend.expectOne((req) => req.url === '/api/messages').flush([]);
    backend.expectOne((req) => req.url === '/api/recommendations').flush([]);
    backend.expectOne((req) => req.url === '/api/winnability').flush([]);

    expect(store.policiesStatus().status).toBe('error');
    expect(store.messagesStatus().status).toBe('success');
  });
});

describe('groupBy', () => {
  it('keeps first-seen order of groups', () => {
    const groups = groupBy(['b1', 'a1', 'b2'], (s) => s.charAt(0));
    expect(groups).toEqual([
      { key: 'b', items: ['b1', 'b2'] },
      { key: 'a', items: ['a1'] },
    ]);
  });
});
