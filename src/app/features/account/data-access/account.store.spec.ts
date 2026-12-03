import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { Toasts } from '../../../core/notifications/toasts';
import { AccountStore, groupBy } from './account.store';
import type { Account, Policy, PolicyDraft, Recommendation } from './models';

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

describe('AccountStore.savePolicy', () => {
  let store: InstanceType<typeof AccountStore>;
  let backend: HttpTestingController;
  const existing: Policy = {
    id: 5001,
    accountId: 103,
    policyNumber: '17030212',
    lineOfBusiness: 'Marine Cargo',
    status: 'Active',
    effectiveDate: '2026-06-30',
    expirationDate: '2027-06-30',
    expiringTechnicalPremium: 587_500,
    expiringPremium: 605_000,
    renewalToTechnical: 610_000,
    renewalTechnicalPremium: 620_000,
    renewalPremium: 625_000,
    lossRatio: 22,
  };
  const draft: PolicyDraft = { ...existing, policyNumber: '31000001', lineOfBusiness: 'Property' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AccountStore, provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(AccountStore);
    backend = TestBed.inject(HttpTestingController);
    store.connect(account);
    backend.expectOne((req) => req.url === '/api/policies').flush([existing]);
    backend.match(() => true).forEach((req) => req.flush([]));
  });

  it('adds the row at once, then swaps in the saved policy', async () => {
    const saved = firstValueFrom(store.savePolicy(draft, null));

    expect(store.policyEntities()).toHaveLength(2);
    expect(store.savingPolicyIds()).toHaveLength(1);

    backend
      .expectOne({ method: 'POST', url: '/api/policies' })
      .flush({ ...draft, id: 5100, accountId: 103 });

    expect((await saved).id).toBe(5100);
    expect(store.policyEntities().map((p) => p.id)).toEqual([5001, 5100]);
    expect(store.savingPolicyIds()).toEqual([]);
  });

  it('removes the optimistic row and rethrows an AppError with field errors on failure', async () => {
    const saved = firstValueFrom(store.savePolicy(draft, null));
    backend.expectOne({ method: 'POST', url: '/api/policies' }).flush(
      {
        message: 'A policy with this number already exists.',
        errors: { policyNumber: 'Already in use.' },
      },
      { status: 409, statusText: 'Conflict' },
    );

    const error = await saved.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).fieldErrors).toEqual({ policyNumber: 'Already in use.' });
    expect(store.policyEntities().map((p) => p.id)).toEqual([5001]);
  });

  it('restores the previous values when an edit fails', async () => {
    const saved = firstValueFrom(store.savePolicy({ ...existing, renewalPremium: 1 }, existing));
    expect(store.policyEntityMap()[5001]?.renewalPremium).toBe(1);

    backend
      .expectOne({ method: 'PATCH', url: '/api/policies/5001' })
      .flush(null, { status: 500, statusText: 'x' });

    await saved.catch(() => undefined);
    expect(store.policyEntityMap()[5001]?.renewalPremium).toBe(625_000);
  });

  it('removes the optimistic row when the save is cancelled before it settles', () => {
    const subscription = store.savePolicy(draft, null).subscribe();
    const request = backend.expectOne({ method: 'POST', url: '/api/policies' });

    subscription.unsubscribe();

    expect(request.cancelled).toBe(true);
    expect(store.policyEntities().map((p) => p.id)).toEqual([5001]);
    expect(store.savingPolicyIds()).toEqual([]);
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
