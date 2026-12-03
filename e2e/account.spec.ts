import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

/** Scroll through the page so the @defer (on viewport) sections render. */
async function revealDeferredSections(page: Page): Promise<void> {
  // The sections exist before their deferred content does; scrolling them into view triggers it.
  await page.locator('#communication').scrollIntoViewIfNeeded();
  await page.locator('#policies-table').scrollIntoViewIfNeeded();
  await expect(page.getByRole('table', { name: /Policies with expiring/ })).toBeVisible();
}

test.describe('account page', () => {
  test('opens from the dashboard with header, metrics and computed policy totals', async ({
    page,
  }) => {
    await page.goto('/dashboard');
    await page
      .getByRole('region', { name: 'My accounts' })
      .getByRole('link', { name: 'Maritime Logistics Corp' })
      .click();

    await expect(page).toHaveURL(/\/accounts\/103$/);
    await expect(page).toHaveTitle('Maritime Logistics Corp · Underwriting Workbench');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Maritime Logistics Corp' }),
    ).toBeVisible();
    await expect(page.getByText('Marine Cargo: 71.4%')).toBeVisible();

    await revealDeferredSections(page);
    const totals = page.getByRole('row', { name: /TOTAL \(4\)/i });
    await expect(totals).toContainText('$1,150,000');
    await expect(totals).toContainText('5.4%');
  });

  test('applies a recommendation, and rolls it back when the API fails', async ({
    page,
    request,
  }) => {
    // This test changes data; start from the seed so reruns against a reused server pass.
    expect((await request.post('/api/__reset')).status()).toBe(204);
    await page.goto('/accounts/103');
    const recommendations = page.getByRole('region', { name: 'AI-Powered Recommendations' });
    await expect(recommendations.getByRole('button', { name: 'Apply' }).first()).toBeVisible();

    // Failure first: the optimistic "Applied" state is reverted and explained.
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitemcheckbox', { name: 'Simulate API errors' }).click();
    await recommendations.getByRole('button', { name: 'Apply' }).first().click();
    await expect(page.getByRole('alert')).toContainText('was not applied');
    await expect(recommendations.getByRole('button', { name: 'Apply' })).toHaveCount(2);

    // Then success.
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitemcheckbox', { name: 'Simulate API errors' }).click();
    await recommendations.getByRole('button', { name: 'Apply' }).first().click();
    await expect(recommendations.getByText('Applied')).toBeVisible();
    await expect(recommendations.getByRole('button', { name: 'Apply' })).toHaveCount(1);
  });

  test('viewers see no Apply buttons', async ({ page }) => {
    await page.goto('/accounts/103');
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitemradio', { name: /viewer/i }).click();

    const recommendations = page.getByRole('region', { name: 'AI-Powered Recommendations' });
    await expect(
      recommendations.getByText('Offer 5% premium discount', { exact: false }),
    ).toBeVisible();
    await expect(recommendations.getByRole('button', { name: 'Apply' })).toHaveCount(0);
  });

  test('unknown accounts show the not-found page', async ({ page }) => {
    await page.goto('/accounts/999');

    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await expect(page).toHaveURL(/\/accounts\/999$/);
  });

  test('has no serious accessibility violations', async ({ page }) => {
    await page.goto('/accounts/103');
    await revealDeferredSections(page);
    await expect(page.getByRole('row', { name: /TOTAL/i })).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).analyze();
    const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(
      blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
});
