import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

async function openPoliciesTable(page: Page): Promise<void> {
  await page.goto('/accounts/103');
  await page.locator('#policies-table').scrollIntoViewIfNeeded();
  await expect(page.getByRole('row', { name: /TOTAL \(4\)/i })).toBeVisible();
}

test.describe('forms', () => {
  test.beforeEach(async ({ request }) => {
    // These tests change data; start from the seed so reruns behave like CI.
    expect((await request.post('/api/__reset')).status()).toBe(204);
  });

  test('adds a policy: async uniqueness check, then the row and totals update', async ({
    page,
  }) => {
    await openPoliciesTable(page);
    await page.getByRole('link', { name: 'New policy' }).click();

    const dialog = page.getByRole('dialog', { name: 'New policy' });
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/accounts\/103\/policies\/new$/);

    // A number that exists is rejected by the async validator.
    const policyNumber = dialog.getByLabel(/policy number/i);
    await policyNumber.fill('17030212');
    await expect(dialog.getByText('This policy number is already in use.')).toBeVisible();

    await policyNumber.fill('31000123');
    await dialog.getByLabel(/line of business/i).selectOption('Property');
    await dialog.getByLabel('Status').selectOption('Active');
    await dialog.getByLabel('Effective date').fill('2027-01-01');
    await dialog.getByLabel('Expiration date').fill('2028-01-01');
    await dialog.getByLabel('Expiring premium').fill('60000');
    await dialog.getByLabel('Renewal premium').fill('64500');
    await expect(dialog.getByText('7 or 8 digits, unique across all policies.')).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await dialog.getByRole('button', { name: 'Add policy' }).click();

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/accounts\/103$/);
    await expect(page.getByRole('status')).toContainText('Policy 31000123 added.');
    await expect(page.getByRole('row', { name: /Property 31000123/ })).toBeVisible();
    await expect(page.getByRole('row', { name: /TOTAL \(5\)/i })).toContainText('$1,214,500');
  });

  test('a failed save keeps the dialog open with the input', async ({ page }) => {
    await page.goto('/accounts/103');
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitemcheckbox', { name: 'Simulate API errors' }).click();
    await page.goto('/accounts/103/policies/new');

    const dialog = page.getByRole('dialog', { name: 'New policy' });
    await dialog.getByLabel(/policy number/i).fill('31000124');
    await dialog.getByLabel(/line of business/i).selectOption('Property');
    await dialog.getByLabel('Renewal premium').fill('10000');
    await expect(dialog.getByText('7 or 8 digits, unique across all policies.')).toBeVisible();
    await dialog.getByRole('button', { name: 'Add policy' }).click();

    await expect(dialog.getByRole('alert')).toContainText('Your changes were not saved.');
    await expect(dialog.getByLabel(/policy number/i)).toHaveValue('31000124');
  });

  test('viewers are kept out of the editor even with a direct link', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitemradio', { name: /viewer/i }).click();

    await page.goto('/accounts/103/policies/new');

    await expect(page.getByRole('heading', { level: 1, name: 'Access denied' })).toBeVisible();
  });

  test('replies to a message and marks it responded', async ({ page }) => {
    await page.goto('/accounts/103');
    await page.locator('#communication').scrollIntoViewIfNeeded();
    const message = page
      .getByRole('listitem')
      .filter({ hasText: 'New Quote Request - Workers Comp' });

    await message.getByRole('button', { name: 'Reply' }).click();
    await message
      .getByLabel(/reply to sarah chen/i)
      .fill('Thanks Sarah, reviewing the assessment today.');
    await message.getByRole('button', { name: 'Send reply' }).click();

    await expect(page.getByRole('status')).toContainText('Reply sent to Sarah Chen.');
    await expect(message.getByText('Responded')).toBeVisible();
  });
});
