import { Component, computed, input } from '@angular/core';
import { Icon } from '../../../shared/ui/icon/icon';
import type { Account, AccountStage } from '../data-access/models';

const STAGES: readonly { value: AccountStage; label: string }[] = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'review', label: 'Review' },
  { value: 'quote', label: 'Quote' },
  { value: 'bind', label: 'Bind' },
  { value: 'issue', label: 'Issue' },
  { value: 'renew', label: 'Renew' },
];

/** Account lifecycle stepper and the compliance checklist, side by side as in the mockup. */
@Component({
  selector: 'app-status-compliance',
  imports: [Icon],
  template: `
    <div class="row">
      <section class="block" aria-labelledby="status-title">
        <h2 id="status-title" class="section-title block__title">Account Status</h2>
        <div class="card block__card">
          <ol class="stepper" role="list">
            @for (stage of stages(); track stage.value) {
              <li
                class="step"
                [class.step--done]="stage.done"
                [attr.aria-current]="stage.current ? 'step' : null"
              >
                <app-icon
                  [name]="stage.done ? 'check-circle' : 'check-circle-dashed'"
                  [size]="36"
                />
                <span class="step__label">{{ stage.label }}</span>
                <span class="visually-hidden">{{ stage.done ? 'completed' : 'not started' }}</span>
              </li>
            }
          </ol>
        </div>
      </section>

      <section id="compliance" class="block block--compliance" aria-labelledby="compliance-title">
        <h2 id="compliance-title" class="section-title block__title">
          Compliance &amp; Documentation
        </h2>
        <div class="card block__card">
          <ul class="checks" role="list">
            @for (item of account().compliance; track item.id) {
              <li class="check" [class.check--done]="item.complete">
                <app-icon
                  [name]="item.complete ? 'check-circle' : 'check-circle-dashed'"
                  [size]="24"
                />
                {{ item.label }}
                <span class="visually-hidden">{{ item.complete ? 'complete' : 'pending' }}</span>
              </li>
            }
          </ul>
        </div>
      </section>
    </div>
  `,
  styles: `
    .row {
      display: grid;
      grid-template-columns: minmax(0, 1.42fr) minmax(0, 1fr);
      gap: var(--space-4);
    }

    .block__title {
      font-size: var(--text-3xl);
    }

    .block__card {
      display: flex;
      align-items: center;
      min-height: 10rem;
      border-radius: var(--radius-xl);
    }

    .stepper {
      display: flex;
      width: 100%;
      margin: 0;
    }

    .step {
      position: relative;
      display: grid;
      flex: 1;
      justify-items: center;
      gap: var(--space-2);
      color: var(--color-text-muted);

      app-icon {
        position: relative;
        z-index: 1;
        background: var(--color-surface);
      }

      // Dashed connector to the next step.
      &:not(:last-child)::after {
        content: '';
        position: absolute;
        inset-block-start: 1.125rem;
        inset-inline: calc(50% + 1.5rem) calc(-50% + 1.5rem);
        border-block-start: 1px dashed var(--color-text-muted);
      }
    }

    .step--done {
      color: var(--color-success);

      &:not(:last-child)::after {
        border-color: var(--color-success);
      }
    }

    .step__label {
      color: var(--color-text);
      font-size: var(--text-2xl);
    }

    .checks {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-8) var(--space-6);
      margin: 0;
    }

    .check {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--text-lg);

      app-icon {
        color: var(--color-text-muted);
      }
    }

    .check--done app-icon {
      color: var(--color-success);
    }

    @media (width < 80rem) {
      .row {
        grid-template-columns: minmax(0, 1fr);
      }

      .step__label {
        font-size: var(--text-md);
      }
    }
  `,
})
export class StatusCompliance {
  readonly account = input.required<Account>();

  protected readonly stages = computed(() => {
    const currentIndex = STAGES.findIndex((s) => s.value === this.account().stage);
    return STAGES.map((stage, i) => ({
      ...stage,
      done: i <= currentIndex,
      current: i === currentIndex,
    }));
  });
}
