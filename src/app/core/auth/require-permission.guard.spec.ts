import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Toasts } from '../notifications/toasts';
import { requirePermission } from './require-permission.guard';
import { Session } from './session';

@Component({ template: 'policy editor' })
class PolicyEditor {}

@Component({ template: 'forbidden' })
class Forbidden {}

describe('requirePermission', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'policies/new',
            component: PolicyEditor,
            canActivate: [requirePermission('policy:write')],
          },
          { path: 'forbidden', component: Forbidden },
        ]),
      ],
    });
  });

  it('lets an underwriter through', async () => {
    const harness = await RouterTestingHarness.create('/policies/new');

    expect(harness.routeNativeElement?.textContent).toContain('policy editor');
  });

  it('redirects a viewer to /forbidden and explains why', async () => {
    TestBed.inject(Session).setRole('viewer');

    const harness = await RouterTestingHarness.create('/policies/new');

    expect(harness.routeNativeElement?.textContent).toContain('forbidden');
    expect(TestBed.inject(Toasts).toasts()[0]?.message).toContain('read-only');
  });
});
