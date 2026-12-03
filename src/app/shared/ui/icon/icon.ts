import { Component, computed, input } from '@angular/core';

/** Symbols in public/icons/sprite.svg: icons from the design mockups, then UI glyphs (chevrons, close, menu, sort). */
export type IconName =
  | 'home'
  | 'database'
  | 'users'
  | 'file-import'
  | 'building'
  | 'target'
  | 'key'
  | 'arrow-left'
  | 'arrow-right'
  | 'alert-circle'
  | 'paperclip'
  | 'check-circle'
  | 'check-circle-dashed'
  | 'ship'
  | 'shield-check'
  | 'user-shield'
  | 'office'
  | 'umbrella'
  | 'rocket'
  | 'arrow-up-circle'
  | 'arrow-down-circle'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-down'
  | 'x'
  | 'dots-vertical'
  | 'check'
  | 'plus'
  | 'arrow-up'
  | 'arrow-down';

const SPRITE_URL = '/icons/sprite.svg';

/**
 * Decorative by default (hidden from assistive technology). Pass `label` when the icon is
 * the only content that conveys meaning; icon-only buttons should label the button instead.
 */
@Component({
  selector: 'app-icon',
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.aria-hidden]="label() ? null : 'true'"
      [attr.role]="label() ? 'img' : null"
      [attr.aria-label]="label()"
      focusable="false"
    >
      <use [attr.href]="href()" />
    </svg>
  `,
  host: { class: 'icon' },
  styles: `
    :host {
      display: inline-flex;
      flex-shrink: 0;
      color: inherit;
    }

    // Sprite symbols lost the root fill="none" of their source files; without it, shapes that
    // only set a stroke would be filled black. Explicit fill attributes still win over this.
    svg {
      fill: none;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(20);
  readonly label = input<string | null>(null);

  protected readonly href = computed(() => `${SPRITE_URL}#${this.name()}`);
}
