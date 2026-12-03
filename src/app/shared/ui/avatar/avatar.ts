import { Component, computed, input } from '@angular/core';
import { initialsOf } from '../../util/initials';

/** Circular initials badge used for people and accounts without a logo. */
@Component({
  selector: 'app-avatar',
  template: `{{ initials() }}`,
  host: {
    class: 'avatar',
    'aria-hidden': 'true',
    '[style.--avatar-size.px]': 'size()',
  },
  styles: `
    :host {
      --avatar-size: 32px;
      display: inline-grid;
      place-items: center;
      flex-shrink: 0;
      width: var(--avatar-size);
      height: var(--avatar-size);
      border-radius: 50%;
      background: var(--color-primary-deep);
      color: var(--color-text);
      font-size: calc(var(--avatar-size) * 0.42);
      font-weight: var(--weight-medium);
      letter-spacing: 0.02em;
      user-select: none;
    }
  `,
})
export class Avatar {
  /** Full name; the avatar shows its initials. The name itself should be rendered next to it. */
  readonly name = input.required<string>();
  readonly size = input(32);

  protected readonly initials = computed(() => initialsOf(this.name()));
}
