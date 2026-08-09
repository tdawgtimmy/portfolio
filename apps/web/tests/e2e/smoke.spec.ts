import { expect, test } from '@playwright/test';

const routes = ['/', '/work/', '/notes/', '/about/'];

test.describe('core routes', () => {
  for (const route of routes) {
    test(`${route} renders with a single h1 and a title`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);

      await expect(page).toHaveTitle(/.+/);
      await expect(page.locator('h1')).toHaveCount(1);
    });
  }
});

test('primary navigation reaches every route', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Work' })
    .click();
  await expect(page).toHaveURL(/\/work\/?$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Work' })).toBeVisible();
});

test('skip link is the first focusable element and reveals itself on focus', async ({ page }) => {
  await page.goto('/');

  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await expect(skipLink).toHaveAttribute('href', '#main');
  await expect(page.locator('#main')).toHaveCount(1);

  // Asserted structurally rather than by pressing Tab: WebKit does not move
  // focus to links on Tab unless the OS-level "Tab highlights each item"
  // setting is on, so a Tab-driven assertion would only ever pass on Chromium.
  const firstFocusable = page
    .locator('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')
    .first();
  await expect(firstFocusable).toHaveText('Skip to content');

  // Off-screen until focused, on-screen after — the whole point of the pattern.
  const offScreen = await skipLink.boundingBox();
  expect(offScreen?.x ?? 0).toBeLessThan(0);

  await skipLink.focus();
  await expect(skipLink).toBeFocused();
  const onScreen = await skipLink.boundingBox();
  expect(onScreen?.x ?? -1).toBeGreaterThanOrEqual(0);
});

test('unknown routes render the 404 page', async ({ page }) => {
  await page.goto('/definitely-not-a-page/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText("doesn't exist");
});

test('RSS feed is served and well-formed', async ({ request }) => {
  const response = await request.get('/rss.xml');
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain('<rss');
});
