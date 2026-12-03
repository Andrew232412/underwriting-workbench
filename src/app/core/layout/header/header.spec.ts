import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular/zoneless';
import userEvent from '@testing-library/user-event';
import { Session } from '../../auth/session';
import { Header } from './header';

async function renderHeader() {
  const result = await render(Header, {
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const backend = TestBed.inject(HttpTestingController);
  return { ...result, backend };
}

describe('Header', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('greets the user with their open task count from the API', async () => {
    const { backend, fixture } = await renderHeader();

    backend.expectOne('/api/profile').flush({ firstName: 'Arthur', lastName: 'Reed', title: 'UW' });
    backend
      .expectOne('/api/work-queue/counts')
      .flush({ assigned: 12, pendingReview: 8, referrals: 3 });
    await fixture.whenStable();

    expect(screen.getByText('Hi Arthur, welcome! You have 12 open tasks.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Account menu for Arthur Reed' }),
    ).toBeInTheDocument();
  });

  it('falls back to a plain welcome when the profile request fails', async () => {
    const { backend, fixture } = await renderHeader();

    backend.expectOne('/api/profile').flush(null, { status: 500, statusText: 'Error' });
    backend.expectOne('/api/work-queue/counts').flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    expect(screen.getByText('Welcome!')).toBeInTheDocument();
  });

  it('switches the role from the account menu', async () => {
    const user = userEvent.setup();
    const { backend, fixture } = await renderHeader();
    backend.match(() => true).forEach((req) => req.flush(null, { status: 500, statusText: 'x' }));

    await user.click(screen.getByRole('button', { name: /account menu/i }));
    await user.click(await screen.findByRole('menuitemradio', { name: /viewer/i }));
    await fixture.whenStable();

    expect(TestBed.inject(Session).role()).toBe('viewer');
  });
});
