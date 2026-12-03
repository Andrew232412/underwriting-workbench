import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { type Toast, Toasts } from './toasts';
import { Icon } from '../../shared/ui/icon/icon';

/**
 * Renders toasts into two live regions that exist from app start (screen readers only announce
 * changes inside regions that are already in the DOM): errors are assertive, the rest polite.
 */
@Component({
  selector: 'app-toast-outlet',
  imports: [Icon, NgTemplateOutlet],
  template: `
    <ng-template #toastTemplate let-toast>
      <div
        class="toast"
        [class.toast--error]="toast.kind === 'error'"
        [class.toast--success]="toast.kind === 'success'"
        (mouseenter)="toasts.pause(toast.id)"
        (mouseleave)="toasts.resume(toast.id)"
        (focusin)="toasts.pause(toast.id)"
        (focusout)="toasts.resume(toast.id)"
      >
        <span class="toast__message">{{ toast.message }}</span>
        <button
          type="button"
          class="toast__dismiss"
          aria-label="Dismiss notification"
          (click)="toasts.dismiss(toast.id)"
        >
          <app-icon name="x" [size]="16" />
        </button>
      </div>
    </ng-template>

    <div class="toast-stack">
      <div class="toast-region" role="alert" aria-live="assertive">
        @for (toast of errors(); track toast.id) {
          <ng-container *ngTemplateOutlet="toastTemplate; context: { $implicit: toast }" />
        }
      </div>
      <div class="toast-region" role="status" aria-live="polite">
        @for (toast of messages(); track toast.id) {
          <ng-container *ngTemplateOutlet="toastTemplate; context: { $implicit: toast }" />
        }
      </div>
    </div>
  `,
  styleUrl: './toast-outlet.scss',
})
export class ToastOutlet {
  protected readonly toasts = inject(Toasts);

  protected readonly errors = computed(() => this.toasts.toasts().filter(isError));
  protected readonly messages = computed(() => this.toasts.toasts().filter((t) => !isError(t)));
}

function isError(toast: Toast): boolean {
  return toast.kind === 'error';
}
