import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const theme of ['dark', 'light'] as const) {
  test(`no axe violations (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    await page.goto('/');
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
    expect(await page.locator('#wall li h3').count()).toBeGreaterThan(30);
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

test('theme toggle switches and remembers light mode', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
