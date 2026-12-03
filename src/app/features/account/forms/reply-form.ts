import {
  Component,
  type ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EMPTY, Subject, catchError, exhaustMap, filter, finalize, tap } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { HeaderData } from '../../../core/layout/header/header-data';
import { Toasts } from '../../../core/notifications/toasts';
import { AccountStore } from '../data-access/account.store';
import type { Message } from '../data-access/models';

export const REPLY_MAX_LENGTH = 2000;

/**
 * Inline reply under a message. The message flips to "Responded" immediately (optimistic); if
 * sending fails it flips back and the text stays in the box with an error, so nothing is lost.
 */
@Component({
  selector: 'app-reply-form',
  imports: [ReactiveFormsModule],
  template: `
    <form class="reply" [formGroup]="form" (ngSubmit)="send()" novalidate>
      <div class="field">
        <label class="field__label" [for]="fieldId()">Reply to {{ message().from }}</label>
        <textarea
          #textarea
          class="field__control"
          formControlName="body"
          [id]="fieldId()"
          [attr.maxlength]="maxLength"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="fieldId() + '-count ' + fieldId() + '-error'"
        ></textarea>
        <p class="field__hint" [id]="fieldId() + '-count'">{{ length() }} / {{ maxLength }}</p>
        <p class="field__error" [id]="fieldId() + '-error'" role="alert">{{ error() }}</p>
      </div>
      <div class="reply__actions">
        <button type="button" class="btn btn--ghost" (click)="closed.emit()">Cancel</button>
        <button type="submit" class="btn btn--primary" [disabled]="sending()">
          @if (sending()) {
            <span class="spinner" aria-hidden="true"></span> Sending…
          } @else {
            Send reply
          }
        </button>
      </div>
    </form>
  `,
  styles: `
    .reply {
      display: grid;
      gap: var(--space-3);
      margin-block-start: var(--space-4);
    }

    .reply__actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-2);
    }

    .field__error:empty {
      display: none;
    }
  `,
})
export class ReplyForm {
  readonly message = input.required<Message>();
  readonly closed = output();

  private readonly store = inject(AccountStore);
  private readonly toasts = inject(Toasts);
  private readonly headerData = inject(HeaderData);

  protected readonly maxLength = REPLY_MAX_LENGTH;
  protected readonly form = inject(NonNullableFormBuilder).group({
    body: ['', [Validators.required, Validators.maxLength(REPLY_MAX_LENGTH)]],
  });
  protected readonly sending = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly submitted = signal(false);
  protected readonly fieldId = computed(() => `reply-${this.message().id}`);

  private readonly value = toSignal(this.form.controls.body.valueChanges, { initialValue: '' });
  protected readonly length = computed(() => this.value().length);
  protected readonly error = computed(() => {
    if (this.serverError()) return this.serverError();
    if (this.submitted() && this.value().trim() === '') return 'Write a reply before sending.';
    return null;
  });

  private readonly textarea = viewChild.required<ElementRef<HTMLTextAreaElement>>('textarea');
  private readonly sends = new Subject<void>();

  constructor() {
    afterNextRender(() => this.textarea().nativeElement.focus());

    this.sends
      .pipe(
        tap(() => {
          this.submitted.set(true);
          this.serverError.set(null);
        }),
        filter(() => this.form.valid && this.value().trim() !== ''),
        exhaustMap(() => {
          this.sending.set(true);
          const author = this.headerData.user()?.fullName ?? 'Underwriter';
          return this.store.reply(this.message(), author, this.value().trim()).pipe(
            tap(() => {
              this.toasts.success(`Reply sent to ${this.message().from}.`);
              this.closed.emit();
            }),
            catchError((error: unknown) => {
              const message =
                error instanceof AppError ? error.userMessage : 'Something went wrong.';
              this.serverError.set(`${message} Your reply was not sent.`);
              return EMPTY;
            }),
            finalize(() => {
              this.sending.set(false);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected send(): void {
    this.sends.next();
  }
}
