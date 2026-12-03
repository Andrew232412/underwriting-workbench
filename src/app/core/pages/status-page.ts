import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Shared layout for "not found", "forbidden" and "coming soon" pages. */
@Component({
  selector: 'app-status-page',
  imports: [RouterLink],
  template: `
    <section class="status" aria-labelledby="status-title">
      @if (code()) {
        <p class="status__code" aria-hidden="true">{{ code() }}</p>
      }
      <h1 id="status-title" class="status__title">{{ heading() }}</h1>
      <p class="status__text">{{ message() }}</p>
      <a class="btn btn--primary btn--lg" routerLink="/dashboard">Back to dashboard</a>
    </section>
  `,
  styles: `
    .status {
      display: grid;
      justify-items: center;
      gap: var(--space-4);
      max-width: 36rem;
      margin: var(--space-12) auto;
      padding: var(--space-10) var(--space-8);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-xl);
      background: var(--color-surface);
      text-align: center;
    }

    .status__code {
      color: var(--color-primary-text);
      font-size: var(--text-display);
      font-weight: var(--weight-light);
      line-height: 1;
    }

    .status__title {
      font-size: var(--text-2xl);
    }

    .status__text {
      color: var(--color-text-muted);
    }
  `,
})
export class StatusPage {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly code = input<string | null>(null);
}
