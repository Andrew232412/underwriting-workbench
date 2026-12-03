import { Component, input, output } from '@angular/core';

/**
 * Inline empty or error state for a widget. An error offers Retry so one failed widget doesn't
 * force a page reload while the rest of the page keeps working.
 */
@Component({
  selector: 'app-state-message',
  template: `
    <div
      class="state"
      [class.state--error]="kind() === 'error'"
      [attr.role]="kind() === 'error' ? 'alert' : null"
    >
      <p class="state__title">{{ title() }}</p>
      @if (message()) {
        <p class="state__message">{{ message() }}</p>
      }
      @if (actionLabel()) {
        <button type="button" class="btn btn--outline" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
    </div>
  `,
  styles: `
    .state {
      display: grid;
      justify-items: center;
      gap: var(--space-2);
      padding: var(--space-8) var(--space-4);
      text-align: center;
    }

    .state__title {
      font-weight: var(--weight-medium);
    }

    .state__message {
      max-width: 32rem;
      color: var(--color-text-muted);
      font-size: var(--text-sm);
    }

    .state--error .state__title {
      color: var(--color-danger-text);
    }

    .btn {
      margin-block-start: var(--space-2);
    }
  `,
})
export class StateMessage {
  readonly kind = input<'empty' | 'error'>('empty');
  readonly title = input.required<string>();
  readonly message = input<string | null>(null);
  readonly actionLabel = input<string | null>(null);
  readonly action = output();
}
