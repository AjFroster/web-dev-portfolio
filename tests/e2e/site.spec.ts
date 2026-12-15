import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const path of ['/', '/resume', '/404']) for (const theme of ['dark', 'light'] as const) {
  test(`no axe violations on ${path} (${theme})`, async ({ page }) => {
    test.slow(); // axe's colour-contrast pass takes ~6 s on this page; give it headroom on a busy machine
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });
  test('name, role and contact links render as plain HTML', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Andrew\s*Foster/);
    await expect(page.getByText('Software developer · Ottawa')).toBeVisible();
    await expect(page.getByRole('link', { name: 'LinkedIn' }).first()).toHaveAttribute('href', /linkedin\.com/);
    await expect(page.getByRole('link', { name: 'GitHub' }).first()).toHaveAttribute('href', /github\.com\/AjFroster/);
    expect(await page.locator('#wall li[data-cat]').count()).toBeGreaterThan(30);
  });
});

test('has the SEO basics', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Andrew Foster/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  for (const sel of ['meta[name="description"]', 'meta[property="og:image"]', 'link[rel="canonical"]', 'link[rel="icon"]'])
    await expect(page.locator(sel)).toHaveCount(1);
});

test('skip link jumps to main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await skip.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

test('icy daylight is the default; the toggle switches to dusk and remembers it', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.+/);
  await page.getByRole('button', { name: 'Switch to dusk theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to daylight theme' })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to daylight theme' }).click();
  await page.reload();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.+/);
});

test('the heron canvas draws in both themes', async ({ page }) => {
  await page.goto('/');
  const inked = () => page.locator('#heron').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n;
  });
  expect(await inked()).toBeGreaterThan(2000);
  await page.click('#theme-toggle');
  await page.waitForTimeout(1200); // the 0.9 s transformation
  expect(await inked()).toBeGreaterThan(2000);
});

test('selected work rows expand without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  const rows = page.locator('#work details');
  expect(await rows.count()).toBeGreaterThanOrEqual(4);
  await rows.first().locator('summary').click();
  await expect(rows.first()).toHaveAttribute('open', '');
  await expect(rows.first().getByRole('link').first()).toBeVisible();
  await ctx.close();
});

test.describe('wall filters with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });
  test('a category chip hides every other category and empty years', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('#wall li[data-cat]');
    const total = await cards.count();
    await page.locator('label:has(#f-hockey)').click();
    const visible = page.locator('#wall li[data-cat]:visible');
    expect(await visible.count()).toBeGreaterThan(0);
    expect(await visible.count()).toBeLessThan(total);
    for (const cat of await visible.evaluateAll((els) => els.map((e) => e.getAttribute('data-cat')))) expect(cat).toBe('hockey');
    await expect(page.locator('#y-2019')).toBeHidden(); // 2019 has no hockey routes
    await page.locator('label:has(#f-all)').click();
    await expect(page.locator('#y-2019')).toBeVisible();
  });
  test('filters are reachable by keyboard', async ({ page }) => {
    await page.goto('/');
    await page.locator('#f-all').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#f-hockey')).toBeChecked();
  });
});

test('résumé page lists work history and links back', async ({ page }) => {
  await page.goto('/resume');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Andrew Foster');
  for (const org of ['JSI', 'Cistel Technology', 'eSight Eyewear']) await expect(page.getByText(org, { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /Back to the wall/ })).toHaveAttribute('href', '/');
});

test('unknown pages get the 404 page', async ({ page }) => {
  const res = await page.goto('/no-such-route');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You fell off the wall.');
});

test('no horizontal scroll on any page', async ({ page }) => {
  for (const path of ['/', '/resume', '/404']) {
    await page.goto(path);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, path).toBeLessThanOrEqual(0);
  }
});
