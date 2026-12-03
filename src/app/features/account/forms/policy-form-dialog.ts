import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EMPTY, Subject, catchError, exhaustMap, filter, finalize, tap } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { Toasts } from '../../../core/notifications/toasts';
import { AccountApi } from '../data-access/account.api';
import { AccountStore } from '../data-access/account.store';
import {
  LINES_OF_BUSINESS,
  POLICY_STATUSES,
  type Policy,
  type PolicyDraft,
  type PolicyStatus,
} from '../data-access/models';
import {
  POLICY_NUMBER_PATTERN,
  policyDatesValidator,
  uniquePolicyNumberValidator,
} from './policy-validators';
import { Icon } from '../../../shared/ui/icon/icon';

export interface PolicyFormData {
  /** null to create a new policy. */
  readonly policy: Policy | null;
}

type FieldName =
  | 'policyNumber'
  | 'lineOfBusiness'
  | 'status'
  | 'effectiveDate'
  | 'expirationDate'
  | 'expiringTechnicalPremium'
  | 'expiringPremium'
  | 'renewalToTechnical'
  | 'renewalTechnicalPremium'
  | 'renewalPremium'
  | 'lossRatio';

type MoneyField =
  | 'expiringTechnicalPremium'
  | 'expiringPremium'
  | 'renewalToTechnical'
  | 'renewalTechnicalPremium'
  | 'renewalPremium';

const MONEY_FIELDS: readonly { name: MoneyField; label: string; required?: boolean }[] = [
  { name: 'expiringTechnicalPremium', label: 'Expiring technical' },
  { name: 'expiringPremium', label: 'Expiring premium' },
  { name: 'renewalToTechnical', label: 'Renewal to technical' },
  { name: 'renewalTechnicalPremium', label: 'Renewal technical' },
  { name: 'renewalPremium', label: 'Renewal premium', required: true },
];

const MESSAGES: Readonly<Record<string, string>> = {
  required: 'This field is required.',
  pattern: 'Use 7 or 8 digits, e.g. 17030212.',
  min: 'Enter a positive amount.',
  max: 'Must be 200% or less.',
  policyNumberTaken: 'This policy number is already in use.',
};

/**
 * Add or edit a policy. Typed reactive form with sync, cross-field and async validation.
 * Submit uses exhaustMap: repeated clicks while a save is in flight are ignored. The table row
 * updates optimistically (store); if the API rejects the save, the row is restored, the dialog
 * stays open with the user's input, and server field errors are shown on their fields.
 */
@Component({
  selector: 'app-policy-form-dialog',
  imports: [Icon, ReactiveFormsModule],
  templateUrl: './policy-form-dialog.html',
  styleUrl: './policy-form-dialog.scss',
})
export class PolicyFormDialog {
  private readonly data = inject<PolicyFormData>(DIALOG_DATA);
  private readonly dialogRef = inject<DialogRef<Policy>>(DialogRef);
  private readonly store = inject(AccountStore);
  private readonly api = inject(AccountApi);
  private readonly toasts = inject(Toasts);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly lines = LINES_OF_BUSINESS;
  protected readonly statuses = POLICY_STATUSES;
  protected readonly moneyFields = MONEY_FIELDS;
  protected readonly editing = this.data.policy !== null;
  protected readonly title = this.editing ? 'Edit policy' : 'New policy';

  protected readonly form = this.fb.group(
    {
      policyNumber: this.fb.control('', {
        validators: [Validators.required, Validators.pattern(POLICY_NUMBER_PATTERN)],
        asyncValidators: [
          uniquePolicyNumberValidator(
            (number, excludeId) => this.api.isPolicyNumberUnique(number, excludeId),
            () => this.data.policy?.id ?? null,
            (value) => value === this.data.policy?.policyNumber,
          ),
        ],
      }),
      lineOfBusiness: this.fb.control('', Validators.required),
      status: this.fb.control<PolicyStatus>('Pending', Validators.required),
      effectiveDate: this.fb.control(''),
      expirationDate: this.fb.control(''),
      expiringTechnicalPremium: this.fb.control(0, [Validators.required, Validators.min(0)]),
      expiringPremium: this.fb.control(0, [Validators.required, Validators.min(0)]),
      renewalToTechnical: this.fb.control(0, [Validators.required, Validators.min(0)]),
      renewalTechnicalPremium: this.fb.control(0, [Validators.required, Validators.min(0)]),
      renewalPremium: this.fb.control(0, [Validators.required, Validators.min(1)]),
      lossRatio: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(200)]),
    },
    { validators: policyDatesValidator },
  );

  /** Zoneless: async validation finishing isn't a DOM event, so the template reads status as a signal. */
  protected readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  protected readonly checkingNumber = computed(
    () => this.status() === 'PENDING' && this.form.controls.policyNumber.pending,
  );
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly serverError = signal<string | null>(null);

  private readonly banner = viewChild<ElementRef<HTMLElement>>('banner');
  private readonly submits = new Subject<void>();

  constructor() {
    const policy = this.data.policy;
    if (policy) {
      this.form.setValue({
        policyNumber: policy.policyNumber,
        lineOfBusiness: policy.lineOfBusiness,
        status: policy.status,
        effectiveDate: policy.effectiveDate ?? '',
        expirationDate: policy.expirationDate ?? '',
        expiringTechnicalPremium: policy.expiringTechnicalPremium,
        expiringPremium: policy.expiringPremium,
        renewalToTechnical: policy.renewalToTechnical,
        renewalTechnicalPremium: policy.renewalTechnicalPremium,
        renewalPremium: policy.renewalPremium,
        lossRatio: policy.lossRatio,
      });
    }

    this.submits
      .pipe(
        tap(() => {
          this.submitted.set(true);
          this.form.markAllAsTouched();
        }),
        filter(() => {
          if (this.form.valid) return true;
          if (!this.form.pending) this.focusFirstInvalid();
          return false;
        }),
        exhaustMap(() => {
          this.saving.set(true);
          // Escape and backdrop clicks wait for the save; Cancel and × are disabled meanwhile.
          this.dialogRef.disableClose = true;
          this.serverError.set(null);
          return this.store.savePolicy(this.draft(), this.data.policy).pipe(
            tap((saved) => {
              this.toasts.success(
                `Policy ${saved.policyNumber} ${this.editing ? 'updated' : 'added'}.`,
              );
              this.dialogRef.close(saved);
            }),
            catchError((error: unknown) => {
              this.showServerError(error);
              return EMPTY;
            }),
            finalize(() => {
              this.saving.set(false);
              this.dialogRef.disableClose = false;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected submit(): void {
    this.submits.next();
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  /** First error message for a field, once the user has interacted with it or tried to submit. */
  protected errorFor(name: FieldName): string | null {
    this.status(); // re-evaluate when validation settles
    const control = this.form.controls[name];
    const errors = control.errors;
    if (!errors) return null;
    // The async "already in use" answer is shown as soon as it arrives, without waiting for blur.
    const visible =
      control.touched || this.submitted() || (control.dirty && !!errors['policyNumberTaken']);
    if (!visible) return null;
    if (typeof errors['server'] === 'string') return errors['server'];
    const key = Object.keys(errors)[0];
    return key ? (MESSAGES[key] ?? 'Check this value.') : null;
  }

  protected dateError(): string | null {
    this.status();
    const errors = this.form.errors;
    const touched =
      this.form.controls.effectiveDate.touched ||
      this.form.controls.expirationDate.touched ||
      this.submitted();
    if (!errors || !touched) return null;
    if (errors['datesRequired']) return 'An active policy needs both dates.';
    if (errors['expirationBeforeEffective']) return 'Expiration must be after the effective date.';
    return null;
  }

  private draft(): PolicyDraft {
    const v = this.form.getRawValue();
    return {
      ...v,
      policyNumber: v.policyNumber.trim(),
      effectiveDate: v.effectiveDate || null,
      expirationDate: v.expirationDate || null,
    };
  }

  private showServerError(error: unknown): void {
    const appError = error instanceof AppError ? error : null;
    this.serverError.set(
      `${appError?.userMessage ?? 'Something went wrong.'} Your changes were not saved.`,
    );
    for (const [field, message] of Object.entries(appError?.fieldErrors ?? {})) {
      const control = this.form.get(field);
      control?.setErrors({ ...control.errors, server: message });
      control?.markAsTouched();
    }
    afterNextRender(() => this.banner()?.nativeElement.focus(), { injector: this.injector });
  }

  /** After the next render, so aria-invalid is already updated in the DOM. */
  private focusFirstInvalid(): void {
    afterNextRender(
      () => {
        this.host.nativeElement
          .querySelector<HTMLElement>('.field__control[aria-invalid="true"]')
          ?.focus();
      },
      { injector: this.injector },
    );
  }
}
