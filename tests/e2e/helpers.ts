import type { Browser, BrowserContext, BrowserContextOptions } from '@playwright/test';

/**
 * A context with JavaScript switched off, on the project's configured `baseURL` (pass the test's `baseURL` fixture),
 * so its pages take the same relative addresses as every other test: `page.goto('kontakt/')`.
 */
export function noJsContext(browser: Browser, baseURL: string | undefined, options: BrowserContextOptions = {}): Promise<BrowserContext> {
  return browser.newContext({ ...options, baseURL, javaScriptEnabled: false });
}
