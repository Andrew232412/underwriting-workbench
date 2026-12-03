import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { render, screen } from '@testing-library/angular/zoneless';
import userEvent from '@testing-library/user-event';
import { NEVER, type Observable, of, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { AccountApi } from '../data-access/account.api';
import { AccountStore } from '../data-access/account.store';
import type { Policy, PolicyDraft } from '../data-access/models';
import { PolicyFormDialog } from './policy-form-dialog';

interface Setup {
  isUnique?: boolean;
  save?: (draft: PolicyDraft) => Observable<Policy>;
}

async function renderForm({ isUnique = true, save = () => NEVER }: Setup = {}) {
  const savePolicy = vi.fn(save);
  const close = vi.fn();
  await render(PolicyFormDialog, {
    providers: [
      { provide: DIALOG_DATA, useValue: { policy: null } },
      { provide: DialogRef, useValue: { close } },
      { provide: AccountStore, useValue: { savePolicy } },
      { provide: AccountApi, useValue: { isPolicyNumberUnique: () => of(isUnique) } },
    ],
  });
  return { savePolicy, close, user: userEvent.setup() };
}

async function fillValidPolicy(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/policy number/i), '31000001');
  await user.selectOptions(screen.getByLabelText(/line of business/i), 'Property');
  const renewal = screen.getByLabelText(/^renewal premium/i);
  await user.clear(renewal);
  await user.type(renewal, '64500');
  // Let the debounced uniqueness check settle.
  await screen.findByText('7 or 8 digits, unique across all policies.');
}

describe('PolicyFormDialog', () => {
  it('shows inline errors and moves focus to the first invalid field on submit', async () => {
    const { user, savePolicy } = await renderForm();

    await user.click(screen.getByRole('button', { name: 'Add policy' }));

    const policyNumber = screen.getByLabelText(/policy number/i);
    expect(policyNumber).toHaveAttribute('aria-invalid', 'true');
    expect(policyNumber).toHaveAccessibleDescription(/This field is required/);
    await vi.waitFor(() => {
      expect(policyNumber).toHaveFocus();
    });
    expect(savePolicy).not.toHaveBeenCalled();
  });

  it('flags a policy number that is already taken once the user pauses typing', async () => {
    const { user } = await renderForm({ isUnique: false });

    await user.type(screen.getByLabelText(/policy number/i), '17030212');
    await user.tab();

    expect(await screen.findByText('This policy number is already in use.')).toBeInTheDocument();
  });

  it('keeps the dialog open with the input and shows server errors when saving fails', async () => {
    const { user, close } = await renderForm({
      save: () =>
        throwError(
          () =>
            new AppError('conflict', 'A policy with this number already exists.', 409, {
              policyNumber: 'Already in use.',
            }),
        ),
    });
    await fillValidPolicy(user);

    await user.click(screen.getByRole('button', { name: 'Add policy' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A policy with this number already exists. Your changes were not saved.',
    );
    expect(screen.getByText('Already in use.')).toBeInTheDocument();
    expect(screen.getByLabelText(/policy number/i)).toHaveValue('31000001');
    expect(close).not.toHaveBeenCalled();
  });

  it('ignores repeated submits while a save is in flight', async () => {
    const { user, savePolicy } = await renderForm({ save: () => NEVER });
    await fillValidPolicy(user);

    const submit = screen.getByRole('button', { name: 'Add policy' });
    await user.click(submit);
    await user.click(submit);

    expect(savePolicy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
  });
});
