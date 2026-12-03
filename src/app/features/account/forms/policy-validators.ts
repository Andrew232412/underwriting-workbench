import type {
  AbstractControl,
  AsyncValidatorFn,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { type Observable, catchError, map, of, switchMap, timer } from 'rxjs';

export const POLICY_NUMBER_PATTERN = /^\d{7,8}$/;
export const UNIQUE_CHECK_DEBOUNCE_MS = 400;

/** Raised on the form group, read by the date fields. */
export interface PolicyDateErrors {
  datesRequired?: true;
  expirationBeforeEffective?: true;
}

/**
 * Cross-field rules: an active policy needs both dates, and expiration must come after the
 * effective date whenever both are set.
 */
export const policyDatesValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const status = group.get('status')?.value as string | undefined;
  const effective = group.get('effectiveDate')?.value as string | undefined;
  const expiration = group.get('expirationDate')?.value as string | undefined;
  const errors: PolicyDateErrors = {};
  if (status === 'Active' && (!effective || !expiration)) errors.datesRequired = true;
  if (effective && expiration && expiration <= effective) errors.expirationBeforeEffective = true;
  return Object.keys(errors).length > 0 ? errors : null;
};

/**
 * Async uniqueness check against GET /policies/check-unique.
 * - Debounced: Angular unsubscribes the previous async validation when the value changes, so
 *   timer() followed by switchMap only hits the API once the user pauses typing.
 * - Skipped while the sync validators fail (Angular only runs async validators on valid input).
 * - `excludeId` lets an edited policy keep its own number; `unchanged` skips the request entirely
 *   while the number is still the one the form was opened with.
 * - If the check itself fails, the field stays valid instead of blocking the user; the server still
 *   rejects duplicates with 409, which the form shows on this field.
 */
export function uniquePolicyNumberValidator(
  isUnique: (policyNumber: string, excludeId: number | null) => Observable<boolean>,
  excludeId: () => number | null,
  unchanged: (value: string) => boolean = () => false,
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const value = String(control.value ?? '').trim();
    if (unchanged(value)) return of(null);
    return timer(UNIQUE_CHECK_DEBOUNCE_MS).pipe(
      switchMap(() => isUnique(value, excludeId())),
      map((unique) => (unique ? null : { policyNumberTaken: true })),
      catchError(() => of(null)),
    );
  };
}
