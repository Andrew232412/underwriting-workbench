import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

interface QuickAction {
  readonly label: string;
  readonly link: string;
  /** Write actions are hidden for read-only roles. */
  readonly write: boolean;
}

/** Shortcut configuration (UI, not data). Targets are sections outside this release. */
const QUICK_ACTIONS: readonly QuickAction[] = [
  { label: 'New Submission', link: '/submissions', write: true },
  { label: 'Quote Builder', link: '/submissions', write: true },
  // The mockup says "Risks Models"; corrected.
  { label: 'Risk Models', link: '/goals', write: false },
  { label: 'Documents Upload', link: '/submissions', write: true },
];

@Component({
  selector: 'app-quick-actions',
  imports: [RouterLink],
  template: `
    <section class="card" aria-labelledby="quick-actions-title">
      <h2 id="quick-actions-title" class="card__title">Quick actions</h2>
      <ul class="actions" role="list">
        @for (action of actions(); track action.label) {
          <li>
            <a class="btn btn--primary actions__button" [routerLink]="action.link">{{
              action.label
            }}</a>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .actions {
      display: grid;
      gap: var(--space-2);
      margin: 0;
    }

    .actions__button {
      width: 100%;
      min-height: 2.5rem;
    }
  `,
})
export class QuickActions {
  readonly canWrite = input(false);

  protected readonly actions = computed(() =>
    QUICK_ACTIONS.filter((action) => this.canWrite() || !action.write),
  );
}
