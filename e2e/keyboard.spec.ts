import { expect, test } from '@playwright/test';

// Keyboard-only paths through both screens. Each step uses the keyboard, not clicks.

test('the skip link leads to the main content and the work queue tabs follow the arrow keys', async ({
  page,
}) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('tab', { name: /Assigned to me/ })).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('tab', { name: /Assigned to me/ })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  const pending = page.getByRole('tab', { name: /Pending Review/ });
  await expect(pending).toBeFocused();
  await expect(pending).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/queue=pending-review/);
});

test('menus close on Escape and return focus to their trigger', async ({ page }) => {
  await page.goto('/dashboard');
  const trigger = page
    .getByRole('region', { name: 'Work Queue' })
    .getByRole('button', { name: /^Actions for/ })
    .first();

  await trigger.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem').first()).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('the policy dialog keeps focus inside and gives it back on close', async ({ page }) => {
  await page.goto('/accounts/103');
  await page.locator('#policies-table').scrollIntoViewIfNeeded();
  const newPolicy = page.getByRole('link', { name: /New policy/ });

  await newPolicy.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'New policy' });
  await expect(dialog.getByLabel('Policy number', { exact: false })).toBeFocused();

  for (let i = 0; i < 20; i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(
    true,
  );

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/accounts\/103$/);
  await expect(newPolicy).toBeFocused();
});
