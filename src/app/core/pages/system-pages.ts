import { Component, input } from '@angular/core';
import { StatusPage } from './status-page';

@Component({
  selector: 'app-not-found-page',
  imports: [StatusPage],
  template: `
    <app-status-page
      code="404"
      heading="Page not found"
      message="The page you are looking for doesn't exist or has been moved."
    />
  `,
})
export class NotFoundPage {}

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
