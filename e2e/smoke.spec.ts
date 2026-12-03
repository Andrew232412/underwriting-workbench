import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('shell greets the user from the API and passes axe', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText('Hi Arthur, welcome! You have 12 open tasks.')).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  const { violations } = await new AxeBuilder({ page }).analyze();
  const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  expect(blocking).toEqual([]);
});

test('switching to the viewer role is announced and persists across reloads', async ({ page }) => {
  await page.goto('/dashboard');

  await page.getByRole('button', { name: /account menu/i }).click();
  await page.getByRole('menuitemradio', { name: /viewer/i }).click();
  await expect(page.getByRole('status')).toContainText('Viewer (read-only)');

  await page.reload();
  await page.getByRole('button', { name: /account menu/i }).click();
  await expect(page.getByRole('menuitemradio', { name: /viewer/i })).toHaveAttribute(
    'aria-checked',
    'true',
  );
});

test('unknown URLs show the not-found page', async ({ page }) => {
  await page.goto('/does-not-exist');

  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await expect(page).toHaveTitle('Page not found · Underwriting Workbench');
});
