import { Component, computed, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

type PageItem = number | 'gap';

/** Compact page list: first, last, current ±1, with gaps. 1 … 4 5 6 … 12 */
export function pageItems(current: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages = new Set([1, totalPages, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items: PageItem[] = [];
  for (const page of sorted) {
    const previous = items.at(-1);
    if (typeof previous === 'number' && page - previous > 1) items.push('gap');
    items.push(page);
  }
  return items;
}

@Component({
  selector: 'app-paginator',
  imports: [Icon],
  template: `
    <nav class="paginator" [attr.aria-label]="label()">
      <p class="paginator__summary" aria-live="polite">
        @if (total() > 0) {
          {{ from() }}–{{ to() }} of {{ total() }}
        }
      </p>
      @if (totalPages() > 1) {
        <ul class="paginator__pages" role="list">
          <li>
            <button
              type="button"
              class="paginator__button"
              aria-label="Previous page"
              [disabled]="page() <= 1"
              (click)="pageChange.emit(page() - 1)"
            >
              <app-icon name="chevron-left" [size]="16" />
            </button>
          </li>
          @for (item of items(); track $index) {
            <li>
              @if (item === 'gap') {
                <span class="paginator__gap" aria-hidden="true">…</span>
              } @else {
                <button
                  type="button"
                  class="paginator__button"
                  [class.paginator__button--current]="item === page()"
                  [attr.aria-current]="item === page() ? 'page' : null"
                  [attr.aria-label]="'Page ' + item"
                  (click)="pageChange.emit(item)"
                >
                  {{ item }}
                </button>
              }
            </li>
          }
          <li>
            <button
              type="button"
              class="paginator__button"
              aria-label="Next page"
              [disabled]="page() >= totalPages()"
              (click)="pageChange.emit(page() + 1)"
            >
              <app-icon name="chevron-right" [size]="16" />
            </button>
          </li>
        </ul>
      }
    </nav>
  `,
  styles: `
    .paginator {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding-block-start: var(--space-4);
    }

    .paginator__summary {
      color: var(--color-text-muted);
      font-size: var(--text-sm);
    }

    .paginator__pages {
      display: flex;
      gap: var(--space-1);
      margin: 0;
    }

    .paginator__button {
      display: inline-grid;
      place-items: center;
      min-width: 2.25rem;
      height: 2.25rem;
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-sm);
      background: transparent;
      font-size: var(--text-sm);

      &:hover:not(:disabled) {
        border-color: var(--color-primary);
      }

      &:disabled {
        cursor: not-allowed;
        opacity: 0.4;
      }
    }

    .paginator__button--current {
      border-color: var(--color-primary-fill);
      background: var(--color-primary-fill);
      color: var(--color-text-on-accent);
    }

    .paginator__gap {
      display: inline-grid;
      place-items: center;
      min-width: 1.5rem;
      height: 2.25rem;
      color: var(--color-text-muted);
    }
  `,
})
export class Paginator {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly label = input('Pagination');
  readonly pageChange = output<number>();

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize())),
  );
  protected readonly items = computed(() => pageItems(this.page(), this.totalPages()));
  protected readonly from = computed(() => (this.page() - 1) * this.pageSize() + 1);
  protected readonly to = computed(() => Math.min(this.total(), this.page() * this.pageSize()));
}
