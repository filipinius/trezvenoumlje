import { expect, test } from '@playwright/test';

test('empty submit shows three errors with text, not colour alone', async ({ page }) => {
  await page.goto('kontakt/');
  await page.getByRole('button', { name: 'Pošaljite zahtev' }).click();
  await expect(page.getByText('Unesite ime ili inicijale.')).toBeVisible();
  await expect(page.getByText('Unesite ispravan broj telefona ili e-mail.')).toBeVisible();
  await expect(page.getByText('Potrebna je potvrda da ste pročitali politiku privatnosti.')).toBeVisible();
  await expect(page.getByLabel(/Ime ili inicijali/)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel(/Ime ili inicijali/)).toBeFocused();
  await expect(page.getByLabel(/Ime ili inicijali/)).toHaveAccessibleDescription('Unesite ime ili inicijale.');
  await expect(page.locator('[data-contact-error] svg')).toHaveCount(3);
});

test('an error disappears once its field is corrected', async ({ page }) => {
  await page.goto('kontakt/');
  await page.getByRole('button', { name: 'Pošaljite zahtev' }).click();
  const name = page.getByLabel(/Ime ili inicijali/);
  await name.fill('M. P.');
  await expect(page.getByText('Unesite ime ili inicijale.')).toBeHidden();
  await expect(name).not.toHaveAttribute('aria-invalid');
  await expect(name).toHaveAccessibleDescription('');
  await expect(page.getByText('Unesite ispravan broj telefona ili e-mail.')).toBeVisible();
});

test('valid submit shows the confirmation in place and sends no request', async ({ page }) => {
  const sent: string[] = [];
  await page.goto('kontakt/');
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
  await page.getByLabel(/Ime ili inicijali/).fill('Mila');
  await page.getByLabel(/Telefon ili e-mail/).fill('+381 64 123-45-67');
  await page.getByLabel(/Upoznat\/a sam/).check();
  const submit = page.getByRole('button', { name: 'Pošaljite zahtev' });
  await submit.dblclick();
  await expect(page.getByRole('heading', { name: 'Hvala, Mila. Zahtev je poslat.' })).toHaveCount(1);
  await expect(page).toHaveURL(/\/kontakt\/$/);
  expect(sent).toEqual([]);
  await page.getByRole('button', { name: 'Pošaljite novi upit' }).click();
  await expect(page.getByLabel(/Ime ili inicijali/)).toHaveValue('');
});

test('name is rendered as text, not HTML, in the confirmation', async ({ page }) => {
  await page.goto('kontakt/');
  await page.getByLabel(/Ime ili inicijali/).fill('<img src=x onerror=alert(1)>');
  await page.getByLabel(/Telefon ili e-mail/).fill('a@b.rs');
  await page.getByLabel(/Upoznat\/a sam/).check();
  await page.getByRole('button', { name: 'Pošaljite zahtev' }).click();
  await expect(page.locator('[data-contact-done]')).toBeFocused();
  await expect(page.locator('[data-contact-done] img')).toHaveCount(0);
  await expect(page.locator('[data-contact-name]')).toHaveText('<img src=x onerror=alert(1)>');
});

test('nothing the visitor typed is kept in the URL, the fields or browser storage', async ({ page }) => {
  await page.goto('kontakt/');
  await page.getByLabel(/Ime ili inicijali/).fill('Mila');
  await page.getByLabel(/Telefon ili e-mail/).fill('mila@example.rs');
  await page.getByLabel(/Tip upita/).selectOption('porodica');
  await page.getByLabel(/Kratka poruka/).fill('Poruka za proveru');
  await page.getByLabel(/Upoznat\/a sam/).check();
  await page.getByRole('button', { name: 'Pošaljite zahtev' }).click();
  await expect(page.locator('[data-contact-done]')).toBeVisible();
  expect(new URL(page.url()).search).toBe('');
  expect(new URL(page.url()).hash).toBe('');
  const kept = await page.evaluate(() => ({
    fields: [...document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[data-contact-form] :is(input, select, textarea)')]
      .map((f) => (f instanceof HTMLInputElement && f.type === 'checkbox' ? String(f.checked) : f.value)),
    storage: localStorage.length + sessionStorage.length,
    cookie: document.cookie,
    links: [...document.querySelectorAll('a')].filter((a) => /porodica|mila/i.test(a.getAttribute('href') ?? '')).length,
  }));
  expect(kept).toEqual({ fields: ['', '', '', '', '', 'false'], storage: 0, cookie: '', links: 0 });
});

test('a filled honeypot gets the confirmation and the honeypot is out of reach', async ({ page }) => {
  await page.goto('kontakt/');
  const trap = page.locator('input[name="website"]');
  await expect(trap).toHaveAttribute('tabindex', '-1');
  await expect(trap).toHaveAttribute('autocomplete', 'off');
  await expect(page.locator('[aria-hidden="true"]').filter({ has: trap })).toHaveCount(1);
  await expect(trap).not.toBeInViewport();
  await trap.evaluate((el: HTMLInputElement) => { el.value = 'http://x'; });
  await page.getByRole('button', { name: 'Pošaljite zahtev' }).click();
  await expect(page.locator('[data-contact-done]')).toBeVisible();
});

test('page states the dev-preview status and the emergency note', async ({ page }) => {
  await page.goto('kontakt/');
  await expect(page.getByText('Dev pregled: forma ne šalje podatke.')).toBeVisible();
  await expect(page.getByRole('main')).toContainText('Centar nije hitna služba');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the form is replaced by a note with the direct contact', async ({ page }) => {
    await page.goto('kontakt/');
    // Playwright switches script execution off but Chromium's parser still treats <noscript> as raw text,
    // so the note is checked through the element's text rather than as rendered content.
    const note = await page.locator('[data-contact] noscript').evaluate((el) => el.textContent ?? '');
    expect(note).toContain('Za slanje zahteva potreban je JavaScript. Možete nas kontaktirati i direktno.');
    expect(note).toContain('kontakt@');
    await expect(page.locator('[data-contact-form]')).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'Zakažite razgovor' })).toBeVisible();
  });
});
