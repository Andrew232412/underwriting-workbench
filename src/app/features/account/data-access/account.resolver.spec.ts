import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  RedirectCommand,
  type RouterStateSnapshot,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { type Observable, firstValueFrom, isObservable, toArray } from 'rxjs';
import { Toasts } from '../../../core/notifications/toasts';
import { accountResolver } from './account.resolver';
import type { Account } from './models';

type Resolved = Account | RedirectCommand;

function resolve(accountId: string): Resolved | Observable<Resolved> {
  const route = { paramMap: convertToParamMap({ accountId }) } as ActivatedRouteSnapshot;
  return TestBed.runInInjectionContext(
    () => accountResolver(route, {} as RouterStateSnapshot) as Resolved | Observable<Resolved>,
  );
}

describe('accountResolver', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  it('resolves the account', async () => {
    const result = resolve('103');
    if (!isObservable(result)) throw new Error('expected an observable');
    const value = firstValueFrom(result);

    backend.expectOne('/api/accounts/103').flush({ id: 103, name: 'Maritime Logistics Corp' });

    expect(await value).toMatchObject({ id: 103, name: 'Maritime Logistics Corp' });
  });

  it('sends unknown and malformed ids to the not-found page', async () => {
    expect(resolve('abc')).toBeInstanceOf(RedirectCommand);

    const result = resolve('999');
    if (!isObservable(result)) throw new Error('expected an observable');
    const value = firstValueFrom(result);
    backend.expectOne('/api/accounts/999').flush({}, { status: 404, statusText: 'Not Found' });

    expect(await value).toBeInstanceOf(RedirectCommand);
  });

  it('cancels the navigation and explains other failures', async () => {
    const result = resolve('103');
    if (!isObservable(result)) throw new Error('expected an observable');
    const emitted = firstValueFrom(result.pipe(toArray()));

    backend.expectOne('/api/accounts/103').flush(null, { status: 503, statusText: 'Unavailable' });

    expect(await emitted).toEqual([]);
    expect(TestBed.inject(Toasts).toasts()[0]?.message).toContain('Something went wrong');
  });
});
