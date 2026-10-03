import { expect, test } from '@playwright/test';

test('header nav has the seven items and a contact CTA, all under the base path', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'desktop navigation');
  await page.goto('');
  const nav = page.getByRole('navigation', { name: 'Glavna navigacija' });
  await expect(nav.getByRole('link')).toHaveText(['O nama', 'Usluge', 'Programi', 'Za organizacije', 'Pričamo priču', 'Trezvene misli', 'Knjige']);
  for (const a of await nav.getByRole('link').all()) expect(await a.getAttribute('href')).toMatch(/^\/trezvenoumlje\//);
  await expect(page.getByRole('banner').getByRole('link', { name: 'Zakažite razgovor' })).toHaveAttribute('href', '/trezvenoumlje/kontakt/');
});

test('mobile menu toggles, exposes its state and closes on Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile navigation');
  await page.goto('');
  const toggle = page.getByRole('button', { name: 'Meni' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('navigation', { name: 'Glavna navigacija' }).getByRole('link', { name: 'Usluge' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('without JavaScript the navigation links are still reachable on mobile', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4399/trezvenoumlje/');
  await expect(page.getByRole('navigation', { name: 'Glavna navigacija' }).getByRole('link', { name: 'Usluge' })).toBeVisible();
  await ctx.close();
});

test('footer has legal links, FAQ link and the emergency note; preview banner is shown', async ({ page }) => {
  await page.goto('');
  const footer = page.getByRole('contentinfo');
  for (const name of ['Politika privatnosti', 'Politika kolačića', 'Uslovi korišćenja', 'Priroda usluga', 'Česta pitanja'])
    await expect(footer.getByRole('link', { name })).toBeVisible();
  await expect(footer).toContainText('Centar nije hitna služba');
  await expect(page.getByText('Dev pregled')).toBeVisible();
});
