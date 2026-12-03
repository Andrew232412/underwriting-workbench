import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { StatusPage } from './status-page';

/**
 * Passed as the navigation's `info` by a redirect to /not-found, so the page can name what is
 * missing: `new RedirectCommand(url, { skipLocationChange: true, info: { missing: 'account' } })`.
 */
export interface NotFoundInfo {
  readonly missing: 'account';
}

@Component({
  selector: 'app-not-found-page',
  imports: [StatusPage],
  template: `<app-status-page code="404" [heading]="heading" [message]="message" />`,
})
export class NotFoundPage {
  private readonly info = inject(Router).currentNavigation()?.extras.info as
    NotFoundInfo | undefined;
  protected readonly heading =
    this.info?.missing === 'account' ? 'Account not found' : 'Page not found';
  protected readonly message =
    this.info?.missing === 'account'
      ? 'There is no account with this ID. Your accounts are listed on the dashboard.'
      : "The page you are looking for doesn't exist or has been moved.";
}

@Component({
  selector: 'app-forbidden-page',
  imports: [StatusPage],
  template: `
    <app-status-page
      code="403"
      heading="Access denied"
      message="Your current role can't open this page. Switch role from the account menu if you need write access."
    />
  `,
})
export class ForbiddenPage {}

/** Placeholder for sections outside the assignment scope (Brokers, Submissions, ...). */
@Component({
  selector: 'app-coming-soon-page',
  imports: [StatusPage],
  template: `
    <app-status-page
      [heading]="section() + ' is coming soon'"
      message="This section is outside the scope of the current release."
    />
  `,
})
export class ComingSoonPage {
  /** Bound from the route's data by withComponentInputBinding(). */
  readonly section = input('This section');
}
