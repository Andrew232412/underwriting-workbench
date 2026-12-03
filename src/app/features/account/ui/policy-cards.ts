import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Icon } from '../../../shared/ui/icon/icon';
import { UsdPipe } from '../../../shared/ui/pipes';
import { StateMessage } from '../../../shared/ui/state-message/state-message';
import type { Policy } from '../data-access/models';
import { lineStyle } from './line-style';

@Component({
  selector: 'app-policy-cards',
  imports: [DatePipe, Icon, StateMessage, UsdPipe],
  template: `
    <div class="card strip" [attr.aria-busy]="status() === 'loading'">
      @switch (status()) {
        @case ('loading') {
          <ul class="strip__list" role="list" aria-hidden="true">
            @for (i of [1, 2, 3, 4]; track i) {
              <li class="policy policy--skeleton"><span class="skeleton"></span></li>
            }
          </ul>
        }
        @case ('error') {
          <app-state-message
            kind="error"
            title="Couldn't load policies"
            actionLabel="Try again"
            (action)="retry.emit()"
          />
        }
        @default {
          @if (policies().length === 0) {
            <app-state-message title="No policies yet" />
          } @else {
            <ul class="strip__list" role="list" tabindex="0" aria-label="Policies, scrollable">
              @for (policy of policies(); track policy.id) {
                <li class="policy">
                  <h3 class="policy__line">
                    <app-icon
                      [name]="style(policy.lineOfBusiness).icon"
                      [size]="28"
                      [style.color]="style(policy.lineOfBusiness).color"
                    />
                    {{ policy.lineOfBusiness }}
                  </h3>
                  <p>Premium: {{ policy.renewalPremium | usd }}</p>
                  <p>
                    Eff. date:
                    @if (policy.effectiveDate) {
                      {{ policy.effectiveDate | date }}
                    } @else {
                      <span aria-hidden="true">—</span><span class="visually-hidden">not set</span>
                    }
                  </p>
                </li>
              }
            </ul>
          }
        }
      }
    </div>
  `,
  styles: `
    .strip {
      padding: var(--space-5);
      border-radius: var(--radius-xl);
    }

    .strip__list {
      position: relative; // clip absolutely positioned content, see .table-scroll
      display: flex;
      gap: var(--space-4);
      margin: 0;
      overflow-x: auto;
      scroll-snap-type: x proximity;
    }

    .policy {
      flex: 0 0 auto;
      min-width: 19rem;
      padding: var(--space-4) var(--space-6);
      border-radius: var(--radius-lg);
      background: var(--color-surface-raised);
      color: var(--color-text-subtle);
      font-size: var(--text-lg);
      scroll-snap-align: start;
    }

    .policy--skeleton .skeleton {
      height: 6rem;
    }

    .policy__line {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-block-end: var(--space-1);
      color: var(--color-text);
      font-size: var(--text-2xl);
    }
  `,
})
export class PolicyCards {
  readonly policies = input.required<readonly Policy[]>();
  readonly status = input.required<'loading' | 'success' | 'error'>();
  readonly retry = output();

  protected readonly style = lineStyle;
}
