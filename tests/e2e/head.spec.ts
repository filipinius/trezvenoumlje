import { expect, test } from '@playwright/test';

test('home has complete, base-aware head metadata and is noindex in preview', async ({ page }) => {
  await page.goto('');
  await expect(page).toHaveTitle(/Trezvenoumlje/);
  const attr = (sel: string, a: string) => page.locator(sel).getAttribute(a);
  expect(await attr('meta[name="robots"]', 'content')).toBe('noindex, nofollow');
  expect(await attr('link[rel="canonical"]', 'href')).toMatch(/\/trezvenoumlje\/$/);
  expect(await attr('meta[property="og:image"]', 'content')).toMatch(/\/trezvenoumlje\/og-default\.png$/);
  const desc = (await attr('meta[name="description"]', 'content')) ?? '';
  expect(desc.length).toBeGreaterThanOrEqual(50);
  expect(desc.length).toBeLessThanOrEqual(160);
  const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(JSON.parse(ld!)['@type']).toBe('Organization');
});

test('fonts are self-hosted: no request leaves the site origin on load', async ({ page }) => {
  const foreign: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) foreign.push(r.url()); });
  await page.goto('');
  await page.waitForLoadState('networkidle');
  expect(foreign).toEqual([]);
});
