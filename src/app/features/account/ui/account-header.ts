import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';
import type { Account } from '../data-access/models';

/** Where each "Needs attention" action leads on this page. */
const ATTENTION_TARGET: Readonly<Record<string, string>> = {
  'View claims': 'policies-table',
  'View report': 'compliance',
  'View history': 'policies-table',
};

@Component({
  selector: 'app-account-header',
  imports: [Avatar, Icon, RouterLink],
  template: `
    @let a = account();
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <ol role="list">
        <li><a routerLink="/dashboard">Dashboard</a></li>
        <li><a routerLink="/accounts">Accounts</a></li>
        <li>
          <a [routerLink]="[]" aria-current="page">{{ a.name }}</a>
        </li>
      </ol>
    </nav>

    <div class="header">
      <div class="identity">
        <app-avatar class="identity__logo" [name]="a.name" [size]="104" />
        <div class="identity__text">
          <h1 class="identity__name">{{ a.name }}</h1>
          <div class="identity__facts">
            <address class="identity__address">
              {{ a.address.line1 }}<br />
              {{ a.address.city }}, {{ a.address.state }} {{ a.address.zip }}
            </address>
            <dl class="facts">
              <div>
                <dt>Existing account</dt>
                <dd>{{ a.accountNumber }}</dd>
              </div>
              <div>
                <dt>Broker</dt>
                <dd>{{ a.broker }}</dd>
              </div>
              <div>
                <dt>Underwriter</dt>
                <dd>{{ a.underwriter }}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      @if (a.needsAttention.length > 0) {
        <section class="attention" aria-labelledby="attention-title">
          <h2 id="attention-title" class="attention__title">
            <app-icon name="alert-circle" [size]="26" />
            Needs Attention
          </h2>
          <ul class="attention__list" role="list">
            @for (item of a.needsAttention; track item.id) {
              <li>
                <p class="attention__item-title">{{ item.title }}</p>
                <p class="attention__detail">{{ item.detail }}</p>
                <a class="attention__link" [routerLink]="[]" [fragment]="target(item.actionLabel)">
                  {{ item.actionLabel }} <span aria-hidden="true">→</span>
                </a>
              </li>
            }
          </ul>
        </section>
      }
    </div>
  `,
  styleUrl: './account-header.scss',
})
export class AccountHeader {
  readonly account = input.required<Account>();

  protected target(actionLabel: string): string {
    return ATTENTION_TARGET[actionLabel] ?? 'account-details';
  }
}
