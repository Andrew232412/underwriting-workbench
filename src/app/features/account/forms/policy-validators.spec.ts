import { FormControl, FormGroup } from '@angular/forms';
import { type Observable, of, throwError } from 'rxjs';
import {
  UNIQUE_CHECK_DEBOUNCE_MS,
  policyDatesValidator,
  uniquePolicyNumberValidator,
} from './policy-validators';

function dates(status: string, effectiveDate: string, expirationDate: string) {
  return new FormGroup({
    status: new FormControl(status),
    effectiveDate: new FormControl(effectiveDate),
    expirationDate: new FormControl(expirationDate),
  });
}

describe('policyDatesValidator', () => {
  it('requires both dates for an active policy only', () => {
    expect(policyDatesValidator(dates('Active', '', ''))).toEqual({ datesRequired: true });
    expect(policyDatesValidator(dates('Pending', '', ''))).toBeNull();
  });

  it('requires expiration after the effective date', () => {
    expect(policyDatesValidator(dates('Active', '2027-01-01', '2026-12-31'))).toEqual({
      expirationBeforeEffective: true,
    });
    expect(policyDatesValidator(dates('Active', '2027-01-01', '2027-01-01'))).toEqual({
      expirationBeforeEffective: true,
    });
    expect(policyDatesValidator(dates('Active', '2027-01-01', '2028-01-01'))).toBeNull();
  });
});

describe('uniquePolicyNumberValidator', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function run(
    isUnique: (n: string, excludeId: number | null) => Observable<boolean>,
    value: string,
    excludeId: number | null = null,
  ) {
    const validator = uniquePolicyNumberValidator(isUnique, () => excludeId);
    const results: unknown[] = [];
    const subscription = (validator(new FormControl(value)) as Observable<unknown>).subscribe((r) =>
      results.push(r),
    );
    return { results, subscription };
  }

  it('waits for the user to pause before calling the API', () => {
    const isUnique = vi.fn(() => of(true));
    const { results } = run(isUnique, '17030212');

    vi.advanceTimersByTime(UNIQUE_CHECK_DEBOUNCE_MS - 1);
    expect(isUnique).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(isUnique).toHaveBeenCalledWith('17030212', null);
    expect(results).toEqual([null]);
  });

  it('cancels a pending check when the value changes (Angular unsubscribes it)', () => {
    const isUnique = vi.fn(() => of(true));
    const first = run(isUnique, '1703');
    first.subscription.unsubscribe();
    run(isUnique, '17030212');

    vi.advanceTimersByTime(UNIQUE_CHECK_DEBOUNCE_MS);
    expect(isUnique).toHaveBeenCalledTimes(1);
  });

  it('reports a taken number and passes the edited policy id along', () => {
    const isUnique = vi.fn(() => of(false));
    const { results } = run(isUnique, '17030212', 5001);

    vi.advanceTimersByTime(UNIQUE_CHECK_DEBOUNCE_MS);
    expect(isUnique).toHaveBeenCalledWith('17030212', 5001);
    expect(results).toEqual([{ policyNumberTaken: true }]);
  });

  it('skips the request while the number is unchanged from the edited policy', () => {
    const isUnique = vi.fn(() => of(false));
    const validator = uniquePolicyNumberValidator(
      isUnique,
      () => 5001,
      (v) => v === '17030212',
    );
    const results: unknown[] = [];
    (validator(new FormControl('17030212')) as Observable<unknown>).subscribe((r) =>
      results.push(r),
    );

    expect(results).toEqual([null]);
    expect(isUnique).not.toHaveBeenCalled();
  });

  it('does not block the user when the check itself fails', () => {
    const { results } = run(() => throwError(() => new Error('offline')), '17030212');

    vi.advanceTimersByTime(UNIQUE_CHECK_DEBOUNCE_MS);
    expect(results).toEqual([null]);
  });
});
