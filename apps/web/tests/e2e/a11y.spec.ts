import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = [
  '/',
  '/about/',
  '/contact/',
  '/notes/',
  '/notes/why-this-stack/',
  // A full project view: the dark hero, the fold, and the light case-study
  // surface each put the project's accent against a different background,
  // which is exactly where contrast regressions hide.
  '/work/fortune-analytics/',
  '/work/agentic-os/',
  // A publication with a results row and a quote.
  '/work/publications/alliance-portfolios/',
];

/**
 * WCAG 2.1 AA is the bar, enforced rather than aspired to: any violation
 * fails CI, which is the only reason accessibility survives contact with a
 * redesign.
 */
for (const route of routes) {
  test(`${route} has no WCAG A/AA violations`, async ({ page }) => {
    await page.goto(route);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });
}

test('the list view has no WCAG A/AA violations', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('pv-view', 'list'));
  await page.goto('/');
  await expect(page.locator('.pv-item').first()).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(results.violations).toEqual([]);
});
