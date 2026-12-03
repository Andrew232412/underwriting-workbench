import { expect, type Page, test } from '@playwright/test';

// Scroll and focus after navigation (core/layout/page-scroll.ts and shell.ts): query changes and
// routed dialogs keep the user's place, a new page starts at the top, in-page links move focus.

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test('sorting keeps the scroll position and paging brings the table top back into view', async ({
  page,
}) => {
  await page.goto('/dashboard');
  const accounts = page.getByRole('region', { name: 'My accounts' });
  const sort = accounts.getByRole('button', { name: /Account name/ });
  await sort.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 120);
  const before = await scrollY(page);
  expect(before).toBeGreaterThan(0);

  await sort.click();
  await expect(page).toHaveURL(/sort=name/);
  await expect(accounts.getByRole('row')).not.toHaveCount(0);
  expect(await scrollY(page)).toBe(before);

  await accounts.getByRole('button', { name: 'Next page' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(accounts.getByRole('heading', { name: 'My accounts' })).toBeInViewport();
  expect(await scrollY(page)).toBeGreaterThan(0);
});

test('the policy dialog keeps the page in place, and Back after closing it does not reopen it', async ({
  page,
}) => {
  await page.goto('/dashboard');
  await page.goto('/accounts/103');
  // The policies table is deferred until it scrolls into view.
  await page.locator('#policies-table').scrollIntoViewIfNeeded();
  const newPolicy = page.getByRole('link', { name: 'New policy' });
  await newPolicy.scrollIntoViewIfNeeded();
  const before = await scrollY(page);
  // By id: the dialog hides the page from the accessibility tree, so role queries can't reach it.
  const sectionTop = () =>
    page.locator('#policies-table').evaluate((el) => Math.round(el.getBoundingClientRect().top));
  const topBefore = await sectionTop();

  await newPolicy.click();
  await expect(page.getByRole('dialog', { name: 'New policy' })).toBeVisible();
  // The CDK blocks page scrolling while the dialog is open (window.scrollY reads 0), so compare
  // where the page content sits on screen instead.
  expect(await sectionTop()).toBe(topBefore);

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/accounts\/103$/);
  await expect(newPolicy).toBeFocused();
  expect(await scrollY(page)).toBe(before);

  await page.goBack();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a search from the header lands on the My accounts results', async ({ page }) => {
  await page.goto('/accounts/103');
  await page.getByRole('searchbox', { name: 'Search all accounts' }).fill('Corp');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/dashboard\?q=Corp#my-accounts$/);
  const accounts = page.getByRole('region', { name: 'My accounts' });
  await expect(accounts).toBeFocused();
  await expect(accounts.getByRole('heading', { name: 'My accounts' })).toBeInViewport();
});

test('an in-page link moves focus to its target section', async ({ page }) => {
  await page.goto('/accounts/103');
  await page.getByRole('link', { name: /View history/ }).click();

  await expect(page).toHaveURL(/#policies-table$/);
  await expect(page.getByRole('region', { name: 'Policies', exact: true })).toBeFocused();
});
