import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = ['/', '/work/', '/notes/', '/about/', '/notes/why-this-stack/'];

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
