import type { Browser, BrowserContext, BrowserContextOptions } from '@playwright/test';

/**
 * A context with JavaScript switched off, on the project's configured `baseURL` (pass the test's `baseURL` fixture),
 * so its pages take the same relative addresses as every other test: `page.goto('kontakt/')`.
 */
export function noJsContext(browser: Browser, baseURL: string | undefined, options: BrowserContextOptions = {}): Promise<BrowserContext> {
  return browser.newContext({ ...options, baseURL, javaScriptEnabled: false });
}

/** One address per page type and state, relative to `baseURL`: what the accessibility and privacy sweeps visit. */
export const SWEEP_PAGES = [
  '', 'o-nama/', 'dr-dragan-vukadinovic/', 'usluge/', 'usluge/porodice/', 'usluge/mladi/', 'usluge/posle-rehabilitacije/',
  'programi/', 'programi/trezvena-kuca/', 'organizacije/', 'organizacije/kompanije/', 'organizacije/advokati/', 'organizacije/skole-i-nvo/',
  'resursi/', 'resursi/tema/porodica/', 'resursi/tema/pravni-sektor/', 'resursi/kako-porodica-prepoznaje-problem/',
  'knjige/', 'pricamo-pricu/', 'pricamo-pricu/price/', 'pricamo-pricu/okovani-slon/', 'pricamo-pricu/provera-hrabrosti/',
  'cesta-pitanja/', 'kontakt/', 'politika-privatnosti/', 'ne-postoji/',
] as const;
