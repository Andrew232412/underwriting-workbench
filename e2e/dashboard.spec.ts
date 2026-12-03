import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('dashboard', () => {
  test('filters, sorting and paging live in the URL and survive a reload', async ({ page }) => {
    await page.goto('/dashboard');
    const accounts = page.getByRole('region', { name: 'My accounts' });
    await expect(accounts.getByRole('link', { name: 'NAMEX Tech Solutions' })).toBeVisible();

    // Filter by status through the Filter menu.
    await accounts.getByRole('button', { name: /^Filter/ }).click();
    await page.getByRole('menuitemradio', { name: 'Under review' }).click();
    await expect(page).toHaveURL(/status=Under(%20|\+)review/);
    await expect(accounts.getByText('Active', { exact: true })).toHaveCount(0);

    // Sort by premium, descending, through the column header.
    const premiumHeader = accounts.getByRole('columnheader', { name: /^Premium/ });
    await premiumHeader.getByRole('button').click();
    await premiumHeader.getByRole('button').click();
    await expect(page).toHaveURL(/sort=-premium/);
    await expect(premiumHeader).toHaveAttribute('aria-sort', 'descending');

    // Everything is restored from the URL after a reload.
    await page.reload();
    await expect(accounts.getByRole('columnheader', { name: /^Premium/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    await expect(accounts.getByRole('button', { name: /^Filter \(1\)/ })).toBeVisible();

    // Search is debounced and also goes to the URL.
    await accounts.getByRole('searchbox', { name: 'Search accounts' }).fill('GreenField');
    await expect(page).toHaveURL(/q=GreenField/);
    await expect(accounts.getByRole('link', { name: 'GreenField Energy Ltd' })).toBeVisible();
    await expect(accounts.locator('tbody tr')).toHaveCount(1);
  });

  test('work queue tabs switch queues and update the URL', async ({ page }) => {
    await page.goto('/dashboard');
    const queue = page.getByRole('region', { name: 'Work Queue' });

    await queue.getByRole('tab', { name: /Pending Review/ }).click();

    await expect(page).toHaveURL(/queue=pending-review/);
    await expect(queue.getByRole('tab', { name: /Pending Review/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(queue.getByRole('tabpanel').getByText('New', { exact: true })).toHaveCount(0);
  });

  test('read-only role hides write actions', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitemradio', { name: /viewer/i }).click();

    await expect(page.getByRole('link', { name: 'New Submission' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /New submission/i })).toHaveCount(0);
  });

  test('has no serious accessibility violations', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'NAMEX Tech Solutions' }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Portfolio goals' })).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).analyze();
    const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(
      blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
});
