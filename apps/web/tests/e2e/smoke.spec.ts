import { expect, test } from '@playwright/test';

const routes = ['/', '/about/', '/contact/', '/notes/', '/work/fortune-analytics/'];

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
  const nav = page.getByRole('navigation', { name: 'Primary' });

  await nav.getByRole('link', { name: 'about' }).click();
  await expect(page).toHaveURL(/\/about\/?$/);

  await nav.getByRole('link', { name: 'contact' }).click();
  await expect(page).toHaveURL(/\/contact\/?$/);

  await nav.getByRole('link', { name: 'work' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('a project node is a real link that works without the gallery script', async ({ browser }) => {
  // The animated in-place reveal is an enhancement; the underlying anchor has
  // to stand on its own, which is also what a crawler follows.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');

  const link = page.locator('a[href="/work/fortune-analytics/"]:visible').first();
  await expect(link).toHaveAttribute('href', '/work/fortune-analytics/');
  await link.click();
  await expect(page).toHaveURL(/\/work\/fortune-analytics\/?$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Fortune Analytics');

  await context.close();
});

test('a case study is server-rendered prose, not a link to one elsewhere', async ({ page }) => {
  await page.goto('/work/fortune-analytics/');

  // The At a Glance fold.
  await expect(page.getByText('Design challenge', { exact: true })).toBeVisible();
  await expect(page.getByText('Why it mattered', { exact: true })).toBeVisible();
  await expect(page.locator('.pv-fold').getByText('iF Design Award 2025')).toBeVisible();
  // The hero repeats the award, so it's seen without scrolling.
  await expect(page.locator('.pv-hero .pv-award')).toHaveText('iF Design Award 2025');

  // The narrative itself, including a numbered problem and a figure caption.
  await expect(page.getByRole('heading', { name: 'The bet' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'The boundary problem' })).toBeVisible();
  await expect(page.locator('.pv-case-body')).toContainText('golden answer');

  const words = (await page.locator('.pv-case').innerText()).split(/\s+/).length;
  expect(words).toBeGreaterThan(800);
});

test('opening a project from the gallery reveals the same case study in place', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('a[href="/work/agentic-os/"]:visible').first().click();

  await expect(page).toHaveURL(/\/work\/agentic-os\/?$/);
  const view = page.locator('[data-project-view]');
  await expect(view).toBeVisible();
  await expect(view.getByRole('heading', { level: 1 })).toContainText('Agentic OS');

  // On this surface the case study starts behind "tell me more". Located by
  // class, not by name: the label is what changes when it opens.
  const toggle = page.locator('button.pv-case-toggle');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveText(/tell me more/i);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveText(/show less/i);
  await expect(view.getByRole('heading', { name: 'Where it stands' })).toBeVisible();

  // Back returns to the graph without a full navigation.
  await page.getByRole('button', { name: /all projects/i }).click();
  await expect(page).toHaveURL(/\/$/);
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

test.describe('gallery legend highlight lock', () => {
  // Hover has no equivalent on the touch layout, where the graph never runs
  // at all — the lock is a pointer-driven affordance for the desktop graph.
  test.skip(({ isMobile }) => Boolean(isMobile), 'pointer hover only');

  const caseStudyLegend = 'Highlight case study nodes';

  test('a legend entry locks its kind lit, and hover still overrides it', async ({ page }) => {
    await page.goto('/');
    const legend = page.getByRole('button', { name: caseStudyLegend });
    const project = page.locator('.pv-node').first();
    const screensNode = page.locator('.pv-screens-node').first();
    const heading = page.getByRole('heading', { name: 'Selected work' });

    // Hover alone is transient: it dims the other kinds, and gives it all
    // back the moment the pointer leaves.
    await legend.hover();
    await expect(screensNode).toHaveClass(/pv-dim/);
    await expect(project).not.toHaveClass(/pv-dim/);
    await heading.hover();
    await expect(screensNode).not.toHaveClass(/pv-dim/);

    // Clicking locks it, and it survives the pointer leaving.
    await legend.click();
    await expect(legend).toHaveAttribute('aria-pressed', 'true');
    await heading.hover();
    await expect(screensNode).toHaveClass(/pv-dim/);
    await expect(project).not.toHaveClass(/pv-dim/);

    // Hovering a node still wins while the lock is on — and the lock is
    // what the graph falls back to when that hover ends, not a cleared graph.
    await screensNode.hover();
    await expect(screensNode).not.toHaveClass(/pv-dim/);
    await heading.hover();
    await expect(screensNode).toHaveClass(/pv-dim/);
    await expect(project).not.toHaveClass(/pv-dim/);

    // A click anywhere but the legend releases it.
    await heading.click();
    await expect(legend).toHaveAttribute('aria-pressed', 'false');
    await expect(screensNode).not.toHaveClass(/pv-dim/);
  });

  test('clicking the locked entry again releases it', async ({ page }) => {
    await page.goto('/');
    const legend = page.getByRole('button', { name: caseStudyLegend });
    const screensNode = page.locator('.pv-screens-node').first();

    await legend.click();
    await expect(legend).toHaveAttribute('aria-pressed', 'true');
    await legend.click();
    await expect(legend).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('heading', { name: 'Selected work' }).hover();
    await expect(screensNode).not.toHaveClass(/pv-dim/);
  });
});

test('every item in the list has a type, a description, and skills', async ({ browser }) => {
  // Without JS the list is the whole page, so this also covers the fallback.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');

  const rows = page.locator('.pv-item');
  const count = await rows.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const row = rows.nth(i);
    await expect(row.locator('.pv-item-badge')).toHaveText(
      /case study|product screens|publication/,
    );
    await expect(row.locator('.pv-item-description')).toHaveText(/\S/);
    await expect(row.locator('.pv-item-skills li').first()).toBeVisible();
  }
  await context.close();
});

test.describe('graph and list views', () => {
  test.skip(({ isMobile }) => Boolean(isMobile), 'phones only get the list');

  test('the toggle switches views and the choice survives a reload', async ({ page }) => {
    await page.goto('/');
    const node = page.locator('.pv-node').first();
    const row = page.locator('.pv-item').first();
    await expect(node).toBeVisible();
    await expect(row).toBeHidden();

    await page.getByRole('button', { name: 'list', exact: true }).click();
    await expect(row).toBeVisible();
    await expect(node).toBeHidden();

    await page.reload();
    await expect(row).toBeVisible();
    await expect(page.getByRole('button', { name: 'list', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await page.getByRole('button', { name: 'graph', exact: true }).click();
    await expect(node).toBeVisible();
    await expect(row).toBeHidden();
  });

  test('a list row opens in place and returns to the list', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'list', exact: true }).click();
    await page.getByRole('link', { name: 'Dialog for Data' }).click();
    await expect(page).toHaveURL(/\/work\/screens\/dialog-for-data\/?$/);
    await expect(page.locator('[data-screens-view]')).toBeVisible();

    await page.goBack();
    await expect(page.locator('[data-screens-view]')).toHaveCount(0);
    await expect(page.locator('.pv-item').first()).toBeVisible();
  });

  test('a graph node shows its description as a tooltip', async ({ page }) => {
    // Reduced motion resolves the layout up front, so nodes hold still.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const node = page.locator('.pv-pub-node').first();
    const tooltip = page.locator('[data-pv-tooltip]');
    const description = await page
      .locator(`#${await node.getAttribute('aria-describedby')}`)
      .textContent();

    await node.hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toHaveText(description?.trim() ?? '');

    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();
  });
});
