import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Runs in both Playwright projects: desktop (1440 px) and tablet (768 px).
// Unlike the per-flow checks in the other specs, this sweep fails on every axe violation,
// moderate and best-practice ones included.

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const ROUTES = [
  { path: '/dashboard', ready: 'Work Queue' },
  { path: '/dashboard?status=Under%20review&group=status', ready: 'Work Queue' },
  { path: '/accounts/103', ready: 'Maritime Logistics Corp' },
  { path: '/accounts/103/policies/new', ready: 'New policy' },
  { path: '/accounts/103/policies/5001/edit', ready: 'Edit policy' },
  { path: '/accounts', ready: 'Accounts is coming soon' },
  { path: '/forbidden', ready: 'Access denied' },
  { path: '/does-not-exist', ready: 'Page not found' },
  { path: '/accounts/999', ready: 'Account not found' },
];

/** Scrolls to the bottom so every `@defer (on viewport)` block renders, then back to the top. */
async function renderDeferredContent(page: Page): Promise<void> {
  let height = 0;
  while (height !== (await page.evaluate(() => document.documentElement.scrollHeight))) {
    height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.mouse.wheel(0, height);
    await page.waitForLoadState('networkidle');
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

for (const route of ROUTES) {
  test(`${route.path} has no axe violations and no horizontal overflow`, async ({ page }) => {
    await page.goto(route.path);
    await expect(page.getByRole('heading', { name: route.ready }).first()).toBeVisible();
    await renderDeferredContent(page);

    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(
      violations.map(
        (v) => `${v.impact}: ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
      ),
    ).toEqual([]);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, 'page is wider than the viewport').toBe(0);
  });
}
