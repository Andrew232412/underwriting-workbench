import { Component, computed, input, output } from '@angular/core';
import type { Loadable } from '../../../core/api/loadable';
import { StateMessage } from '../../../shared/ui/state-message/state-message';
import type { NewsItem } from '../data-access/models';

const IMPACT_LABEL: Readonly<Record<NewsItem['impact'], string>> = {
  high: 'High impact',
  medium: 'Medium impact',
  low: 'Low impact',
};

@Component({
  selector: 'app-market-news',
  imports: [StateMessage],
  template: `
    <section
      class="card"
      aria-labelledby="news-title"
      [attr.aria-busy]="news().status === 'loading'"
    >
      <h2 id="news-title" class="card__title">Market intelligence</h2>
      @switch (news().status) {
        @case ('loading') {
          @for (row of [1, 2, 3]; track row) {
            <span class="skeleton news__skeleton" aria-hidden="true"></span>
          }
        }
        @case ('error') {
          <app-state-message
            kind="error"
            title="Couldn't load news"
            actionLabel="Try again"
            (action)="retry.emit()"
          />
        }
        @case ('success') {
          <ul class="news" role="list">
            @for (item of items(); track item.id) {
              <li class="news__item">
                <span
                  class="news__dot"
                  [class]="'news__dot--' + item.impact"
                  aria-hidden="true"
                ></span>
                <span>
                  <span class="visually-hidden">{{ impactLabel[item.impact] }}: </span>
                  {{ item.title }}
                </span>
              </li>
            }
          </ul>
        }
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .card {
      height: 100%;
    }

    .news {
      margin: 0;
    }

    .news__item {
      display: flex;
      gap: var(--space-3);
      padding-block: var(--space-2);
      border-block-end: 1px solid var(--color-border-strong);
      font-size: var(--text-md);
      line-height: 1.35;
    }

    .news__dot {
      flex-shrink: 0;
      width: 0.875rem;
      height: 0.875rem;
      margin-block-start: 0.2rem;
      border-radius: 50%;
    }

    .news__dot--high {
      background: var(--color-danger);
    }

    .news__dot--medium {
      background: var(--color-warning);
    }

    .news__dot--low {
      background: var(--color-primary-deep);
    }

    .news__skeleton {
      height: 2.5rem;
      margin-block-end: var(--space-3);
    }
  `,
})
export class MarketNews {
  readonly news = input.required<Loadable<readonly NewsItem[]>>();
  readonly retry = output();

  protected readonly impactLabel = IMPACT_LABEL;

  protected readonly items = computed(() => {
    const news = this.news();
    return news.status === 'success' ? news.value.slice(0, 3) : [];
  });
}
