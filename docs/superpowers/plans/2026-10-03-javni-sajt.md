# Trezvenoumlje Public Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Trezvenoumlje public site from the design canvas as a static Astro site, deployed as a `noindex` dev preview on GitHub Pages and movable to a paid domain by changing two environment values.

**Architecture:** Static Astro output. All copy lives in schema-validated content collections; pages are thin templates over them. Framework-independent logic (slugs, status visibility, SEO meta, JSON-LD, URL base handling, form validation, post-build checks) lives in plain TypeScript/JS modules covered by unit tests. Interactivity is small vanilla TS modules that progressively enhance working HTML.

**Tech Stack:** Astro 7 (static), TypeScript strict, Node 22, npm, plain CSS with custom properties, `@fontsource/*` self-hosted fonts, Vitest, Playwright + `@axe-core/playwright`, `node-html-parser`, GitHub Actions → GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-10-03-javni-sajt-design.md` — read it before any task.

## Global Constraints

- All site copy is Serbian in Latin script. No Cyrillic characters anywhere in `src/content/`. `<html lang="sr-Latn">` on every page.
- Copy is taken **verbatim** from the artboards in `design-source/project/*.dc.html`. Do not rewrite, shorten or invent copy. Where the artboard has a bracketed value (`[TELEFON]`, `[BROJ HITNE SLUŽBE]`, `[datum]` …) keep the brackets exactly.
- **No prices in the repo.** `Services.dc.html` contains price amounts. Never copy them (this plan's test fixtures use the made-up amount `1.234 RSD`). Every `usluge`/`programi` entry has `prikazCene: "skriveno"` and no `cena`.
- `design-source/` is git-ignored and must never be committed (it holds the internal dossier and prices).
- URLs: lowercase Latin without diacritics, trailing slash, exactly the routes in spec §4.
- Every internal link, asset URL and `fetch` goes through `href()` from `src/lib/site.ts` so the site works under `BASE_PATH=/trezvenoumlje/` and under `/`.
- No request to any third-party origin on page load (no Google Fonts, no analytics, no embeds). YouTube loads only after a click, from `youtube-nocookie.com`.
- No React/Vue/Svelte, no Tailwind, no UI library. Pages must be usable with JavaScript disabled.
- Colors, fonts and type scale come only from `src/styles/tokens.css` (values from the Brand artboard). No new visual elements for pages without an artboard — compose existing components.
- Touch targets ≥ 44px; overlay animations ≤ 200ms and disabled under `prefers-reduced-motion`.
- Never use the schema types `MedicalOrganization`, `MedicalClinic`, `Physician` or `MedicalBusiness`.
- Astro 7 is newer than the examples below were written against (content-layer API as introduced in Astro 5). If an Astro import or config key in this plan does not exist in the installed version, use the installed version's equivalent (check `node_modules/astro/dist` types and https://docs.astro.build) and keep the behaviour and the exported names of *our* modules unchanged.
- Commits: small, one per task step that says "Commit". End every commit message with
  `Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>`.

## Review Focus

1. **Site served from a subfolder.** A link, image, font, or the story-overlay `fetch` that ignores `BASE_PATH` works locally and 404s on GitHub Pages. Expectation: everything works under `/trezvenoumlje/`. → Task 3 (unit), Task 18 (dist link check), all e2e run under `/trezvenoumlje/` (Task 1 config).
2. **Story overlay history.** Open a story from the library, press "next" twice, press browser Back. Expectation: one Back closes the overlay and restores the library URL; it does not step back through stories. Reloading on a story URL shows the standalone story page. → Task 15.
3. **Brackets that are not placeholders.** A Markdown link `[tekst](https://…)` in an article must not be reported as an unfilled placeholder, while `kontakt@[domen].rs` must be. → Task 2.
4. **JavaScript disabled or failed.** Menu, story cards, topic/week filters and FAQ must still navigate and show content. → Task 7 (menu), Task 13, Task 15.
5. **Contact input variants.** `+381 64 123-45-67`, `064/123 4567`, upper-case e-mail, whitespace-only name, double click on submit, filled honeypot. Expectation: valid variants pass, whitespace name fails, double submit shows one confirmation, honeypot shows confirmation and sends nothing. → Task 16.

## File Structure

```
astro.config.mjs            site/base/trailingSlash from env
package.json  tsconfig.json  vitest.config.ts  playwright.config.ts
.github/workflows/deploy.yml
design-source/              (git-ignored) artboards, stories.json, assets/
scripts/
  import-stories.mjs        one-off: design-source/stories.json → src/content/{price,nedelje}
  make-og-default.mjs       one-off: writes public/og-default.png
  postbuild.mjs             writes dist/sitemap.xml, runs dist checks, exits 1 on issues
  lib/distcheck.mjs         pure checks over built HTML
src/
  content.config.ts         collection definitions
  content/schemas.ts        zod schemas (pure)
  content/<collection>/…    usluge programi ciljneGrupe b2b clanci knjige tim mediji
                            pitanja nedelje price pravno podesavanja
  lib/
    text.ts                 slugify, hasCyrillic, findPlaceholders, markPlaceholders
    env.ts                  readEnv
    url.ts                  withBase, absoluteUrl
    site.ts                 bound config: site, href(), abs()
    status.ts               isVisible, isIndexable
    seo.ts                  buildSeo, clampDescription
    jsonld.ts               organization, breadcrumbs, person, article, faqPage, book, videoObject, localBusiness
    price.ts                priceLabel
    content.ts              getVisible(), sorted getters
    contact.ts              validateContact
    contact-transport.ts    submitContact (preview stub)
  styles/  tokens.css  base.css
  assets/img/…              images copied from design-source/assets
  components/               Logo Head Header MobileMenu Footer DevBanner Breadcrumbs Button Card
                            EmergencyNote StatusBadge Text Dialog FaqBlock PriceNote ArticleCard
                            StoryCard StoryArticle VideoCard CtaBand
  layouts/BaseLayout.astro
  scripts/                  dialog.ts menu.ts filter.ts story-overlay.ts video.ts contact-form.ts
  pages/                    routes from spec §4, robots.txt.ts, resursi/rss.xml.ts, 404.astro
tests/
  unit/*.test.ts
  e2e/*.spec.ts
```

---

### Task 1: Project scaffold and tooling

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `.nvmrc`, `src/pages/index.astro`, `tests/unit/smoke.test.ts`, `tests/e2e/smoke.spec.ts`
- Precondition (done by the controller before this task): `design-source/project/*.dc.html` (14 files), `design-source/stories.json`, `design-source/assets/<id>.webp` (21 files) exist.

**Interfaces:**
- Produces: npm scripts `dev`, `build`, `preview`, `check`, `test`, `e2e`, `verify`; env vars `SITE_ENV` (`preview`|`production`, default `preview`), `SITE_URL` (default `http://localhost:4321`), `BASE_PATH` (default `/`). E2E always builds and serves with `BASE_PATH=/trezvenoumlje/`.

- [ ] **Step 1: Write `.gitignore` and `.nvmrc`**

`.gitignore`:
```
node_modules/
dist/
.astro/
design-source/
test-results/
playwright-report/
.env
.DS_Store
```
`.nvmrc`: `22`

Run `git check-ignore design-source/project/Main.dc.html` — expected output: the path (ignored).

- [ ] **Step 2: Install dependencies**

```bash
npm init -y
npm install astro @astrojs/rss @fontsource/montserrat @fontsource/lato @fontsource/lora
npm install -D typescript @astrojs/check vitest @playwright/test @axe-core/playwright node-html-parser sharp
npx playwright install chromium
```

Set in `package.json`: `"type": "module"`, `"private": true`, `"engines": {"node": ">=22.12.0"}`, and:
```json
"scripts": {
  "dev": "astro dev",
  "build": "astro build && node scripts/postbuild.mjs",
  "preview": "astro preview",
  "check": "astro check && tsc --noEmit",
  "test": "vitest run",
  "e2e": "playwright test",
  "verify": "npm run check && npm run test && npm run e2e"
}
```
Until Task 18 creates `scripts/postbuild.mjs`, create it containing only `console.log('postbuild: no checks yet');`.

- [ ] **Step 3: Write config files**

`astro.config.mjs`:
```js
import { defineConfig } from 'astro/config';

const siteUrl = process.env.SITE_URL ?? 'http://localhost:4321';
const basePath = process.env.BASE_PATH ?? '/';

export default defineConfig({
  site: siteUrl,
  base: basePath,
  trailingSlash: 'always',
  build: { format: 'directory' },
  image: { layout: 'constrained' },
  vite: {
    define: {
      'import.meta.env.PUBLIC_SITE_ENV': JSON.stringify(process.env.SITE_ENV ?? 'preview'),
    },
  },
});
```
`tsconfig.json`:
```json
{ "extends": "astro/tsconfigs/strict", "include": [".astro/types.d.ts", "**/*"], "exclude": ["dist", "design-source"] }
```
`vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['tests/unit/**/*.test.ts'] } });
```
`playwright.config.ts`:
```ts
import { defineConfig, devices } from '@playwright/test';

const BASE = '/trezvenoumlje/';
const PORT = 4399;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${PORT}${BASE}` },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run build && npx astro preview --port ${PORT}`,
    url: `http://localhost:${PORT}${BASE}`,
    env: { SITE_ENV: 'preview', SITE_URL: `http://localhost:${PORT}`, BASE_PATH: BASE },
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
```
In e2e tests always navigate with **relative** paths without a leading slash (`page.goto('kontakt/')`, `page.goto('')` for home) so `baseURL` with the subfolder applies.

- [ ] **Step 4: Minimal page and smoke tests**

`src/pages/index.astro`:
```astro
---
---
<html lang="sr-Latn"><head><meta charset="utf-8" /><title>Trezvenoumlje</title></head>
<body><h1>Trezvenoumlje</h1></body></html>
```
`tests/unit/smoke.test.ts`:
```ts
import { expect, test } from 'vitest';
test('vitest runs', () => { expect(1 + 1).toBe(2); });
```
`tests/e2e/smoke.spec.ts`:
```ts
import { expect, test } from '@playwright/test';
test('home renders under the base path', async ({ page }) => {
  await page.goto('');
  await expect(page).toHaveURL(/\/trezvenoumlje\/$/);
  await expect(page.locator('h1')).toHaveText('Trezvenoumlje');
  await expect(page.locator('html')).toHaveAttribute('lang', 'sr-Latn');
});
```

- [ ] **Step 5: Run everything**

Run: `npm run check && npm test && npm run e2e`
Expected: astro check 0 errors; vitest 1 passed; playwright 2 passed (desktop, mobile).

- [ ] **Step 6: Commit**

```bash
git add -A && git status --short   # confirm nothing under design-source/ is staged
git commit -m "chore: scaffold Astro project with test tooling"
```

---

### Task 2: Text utilities (slug, Cyrillic, placeholders)

**Files:**
- Create: `src/lib/text.ts`
- Test: `tests/unit/text.test.ts`

**Interfaces:**
- Produces:
  - `slugify(input: string): string`
  - `hasCyrillic(input: string): boolean`
  - `findPlaceholders(input: string): string[]` — bracketed unfilled values, in order, without duplicates removed
  - `markPlaceholders(input: string): string` — HTML-escaped text with each placeholder wrapped in `<mark class="ph">…</mark>`

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, test } from 'vitest';
import { findPlaceholders, hasCyrillic, markPlaceholders, slugify } from '../../src/lib/text';

describe('slugify', () => {
  test.each([
    ['Šta posle rehabilitacije', 'sta-posle-rehabilitacije'],
    ['Čist izbor', 'cist-izbor'],
    ['Đorđe Džaković', 'djordje-dzakovic'],
    ['Mentalna higijena 360°', 'mentalna-higijena-360'],
    ['  Škole  i  NVO ', 'skole-i-nvo'],
    ['Kako razgovarati sa mladima o alkoholu, drogama i kockanju', 'kako-razgovarati-sa-mladima-o-alkoholu-drogama-i-kockanju'],
    ['„Okovani slon“', 'okovani-slon'],
    ['Café – naïve', 'cafe-naive'],
  ])('%s → %s', (input, expected) => { expect(slugify(input)).toBe(expected); });
  test('empty and symbol-only input give empty string', () => {
    expect(slugify('')).toBe('');
    expect(slugify('—°!')).toBe('');
  });
});

describe('hasCyrillic', () => {
  test('detects Cyrillic, including a single look-alike letter inside a Latin word', () => {
    expect(hasCyrillic('Смисао')).toBe(true);
    expect(hasCyrillic('Smisaо')).toBe(true); // last letter is Cyrillic о
  });
  test('accepts Latin with Serbian diacritics', () => {
    expect(hasCyrillic('Čćšžđ ČĆŠŽĐ Lj Nj Dž „navodnici“ – 360°')).toBe(false);
  });
});

describe('findPlaceholders', () => {
  test('finds bracketed values, also inside other text', () => {
    expect(findPlaceholders('Pozovite [BROJ HITNE SLUŽBE] ili kontakt@[domen].rs'))
      .toEqual(['[BROJ HITNE SLUŽBE]', '[domen]']);
  });
  test('ignores Markdown links and images', () => {
    expect(findPlaceholders('Vidi [politiku privatnosti](/politika-privatnosti/) i ![slika](a.webp)')).toEqual([]);
  });
  test('ignores Markdown reference links and empty brackets', () => {
    expect(findPlaceholders('Vidi [tekst][1] i []')).toEqual([]);
  });
  test('returns empty for plain text', () => { expect(findPlaceholders('Bez zagrada.')).toEqual([]); });
});

describe('markPlaceholders', () => {
  test('escapes HTML and wraps placeholders', () => {
    expect(markPlaceholders('<b> [TELEFON]')).toBe('&lt;b&gt; <mark class="ph">[TELEFON]</mark>');
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/unit/text.test.ts` — Expected: FAIL, cannot resolve `../../src/lib/text`.

- [ ] **Step 3: Implement**

```ts
const MAP: Record<string, string> = { đ: 'dj', Đ: 'dj', č: 'c', ć: 'c', š: 's', ž: 'z', Č: 'c', Ć: 'c', Š: 's', Ž: 'z' };

export function slugify(input: string): string {
  return input
    .replace(/[đĐčćšžČĆŠŽ]/g, (ch) => MAP[ch]!)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function hasCyrillic(input: string): boolean {
  return /[Ѐ-ӿ]/.test(input);
}

// [..] not preceded by "!" or "]" and not followed by "(" or "[" → not a Markdown link/image/reference.
const PLACEHOLDER = /(?<![!\]])\[[^\]\n]+\](?![(\[])/g;

export function findPlaceholders(input: string): string[] {
  return input.match(PLACEHOLDER) ?? [];
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function markPlaceholders(input: string): string {
  return escapeHtml(input).replace(PLACEHOLDER, (m) => `<mark class="ph">${m}</mark>`);
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run tests/unit/text.test.ts` — Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/text.ts tests/unit/text.test.ts && git commit -m "feat: add slug, Cyrillic and placeholder text utilities"
```

---

### Task 3: Environment, URL base handling, status visibility

**Files:**
- Create: `src/lib/env.ts`, `src/lib/url.ts`, `src/lib/status.ts`, `src/lib/site.ts`
- Test: `tests/unit/env-url-status.test.ts`

**Interfaces:**
- Produces:
  - `type SiteEnv = 'preview' | 'production'`
  - `interface EnvConfig { env: SiteEnv; siteUrl: string; basePath: string }`
  - `readEnv(src: { PUBLIC_SITE_ENV?: string; SITE?: string; BASE_URL?: string }): EnvConfig` — `siteUrl` without trailing slash, `basePath` with leading and trailing slash
  - `withBase(path: string, basePath: string): string`
  - `absoluteUrl(path: string, cfg: EnvConfig): string`
  - `type Status = 'nacrt' | 'pregled' | 'objavljeno'`
  - `isVisible(status: Status, env: SiteEnv): boolean`
  - `isIndexable(entry: { status: Status; noindex?: boolean }, env: SiteEnv): boolean`
  - `src/lib/site.ts`: `site: EnvConfig`, `href(path: string): string`, `abs(path: string): string`, `isPreview: boolean`

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, test } from 'vitest';
import { readEnv } from '../../src/lib/env';
import { isIndexable, isVisible } from '../../src/lib/status';
import { absoluteUrl, withBase } from '../../src/lib/url';

describe('readEnv', () => {
  test('defaults to preview at root', () => {
    expect(readEnv({})).toEqual({ env: 'preview', siteUrl: 'http://localhost:4321', basePath: '/' });
  });
  test('normalises slashes', () => {
    expect(readEnv({ PUBLIC_SITE_ENV: 'production', SITE: 'https://example.rs/', BASE_URL: 'trezvenoumlje' }))
      .toEqual({ env: 'production', siteUrl: 'https://example.rs', basePath: '/trezvenoumlje/' });
  });
  test('unknown env value falls back to preview (never accidentally indexable)', () => {
    expect(readEnv({ PUBLIC_SITE_ENV: 'prod' }).env).toBe('preview');
  });
});

describe('withBase', () => {
  const B = '/trezvenoumlje/';
  test.each([
    ['/', B, '/trezvenoumlje/'],
    ['/kontakt/', B, '/trezvenoumlje/kontakt/'],
    ['/usluge/#programi', B, '/trezvenoumlje/usluge/#programi'],
    ['/kontakt/', '/', '/kontakt/'],
    ['#osnivac', B, '#osnivac'],
    ['https://youtube-nocookie.com/x', B, 'https://youtube-nocookie.com/x'],
    ['mailto:a@b.rs', B, 'mailto:a@b.rs'],
    ['tel:+381111', B, 'tel:+381111'],
  ])('%s with %s → %s', (path, base, expected) => { expect(withBase(path, base)).toBe(expected); });
  test('does not double-prefix an already prefixed path', () => {
    expect(withBase('/trezvenoumlje/kontakt/', B)).toBe('/trezvenoumlje/kontakt/');
  });
  test('rejects a relative path', () => { expect(() => withBase('kontakt/', B)).toThrow(/must start with/); });
});

test('absoluteUrl joins site, base and path', () => {
  const cfg = { env: 'preview' as const, siteUrl: 'https://x.github.io', basePath: '/trezvenoumlje/' };
  expect(absoluteUrl('/kontakt/', cfg)).toBe('https://x.github.io/trezvenoumlje/kontakt/');
  expect(absoluteUrl('https://a.b/c', cfg)).toBe('https://a.b/c');
});

describe('status', () => {
  test('production shows only objavljeno; preview shows everything', () => {
    expect(isVisible('nacrt', 'production')).toBe(false);
    expect(isVisible('pregled', 'production')).toBe(false);
    expect(isVisible('objavljeno', 'production')).toBe(true);
    expect(isVisible('nacrt', 'preview')).toBe(true);
  });
  test('nothing is indexable in preview; noindex and drafts are not indexable in production', () => {
    expect(isIndexable({ status: 'objavljeno' }, 'preview')).toBe(false);
    expect(isIndexable({ status: 'objavljeno' }, 'production')).toBe(true);
    expect(isIndexable({ status: 'objavljeno', noindex: true }, 'production')).toBe(false);
    expect(isIndexable({ status: 'nacrt' }, 'production')).toBe(false);
  });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run tests/unit/env-url-status.test.ts` → FAIL (modules missing).

- [ ] **Step 3: Implement**

`src/lib/env.ts`:
```ts
export type SiteEnv = 'preview' | 'production';
export interface EnvConfig { env: SiteEnv; siteUrl: string; basePath: string }

export function readEnv(src: { PUBLIC_SITE_ENV?: string; SITE?: string; BASE_URL?: string }): EnvConfig {
  const env: SiteEnv = src.PUBLIC_SITE_ENV === 'production' ? 'production' : 'preview';
  const siteUrl = (src.SITE ?? 'http://localhost:4321').replace(/\/+$/, '');
  const trimmed = (src.BASE_URL ?? '/').replace(/^\/+|\/+$/g, '');
  return { env, siteUrl, basePath: trimmed ? `/${trimmed}/` : '/' };
}
```
`src/lib/url.ts`:
```ts
import type { EnvConfig } from './env';

const PASS_THROUGH = /^(#|[a-z][a-z0-9+.-]*:)/i;

export function withBase(path: string, basePath: string): string {
  if (PASS_THROUGH.test(path)) return path;
  if (!path.startsWith('/')) throw new Error(`Internal path must start with "/": ${path}`);
  if (basePath !== '/' && path.startsWith(basePath)) return path;
  return basePath.replace(/\/$/, '') + path;
}

export function absoluteUrl(path: string, cfg: EnvConfig): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return path;
  return cfg.siteUrl + withBase(path, cfg.basePath);
}
```
`src/lib/status.ts`:
```ts
import type { SiteEnv } from './env';
export type Status = 'nacrt' | 'pregled' | 'objavljeno';

export function isVisible(status: Status, env: SiteEnv): boolean {
  return env === 'preview' || status === 'objavljeno';
}
export function isIndexable(entry: { status: Status; noindex?: boolean }, env: SiteEnv): boolean {
  return env === 'production' && entry.status === 'objavljeno' && !entry.noindex;
}
```
`src/lib/site.ts`:
```ts
import { readEnv } from './env';
import { absoluteUrl, withBase } from './url';

export const site = readEnv({
  PUBLIC_SITE_ENV: import.meta.env.PUBLIC_SITE_ENV,
  SITE: import.meta.env.SITE,
  BASE_URL: import.meta.env.BASE_URL,
});
export const isPreview = site.env === 'preview';
export const href = (path: string): string => withBase(path, site.basePath);
export const abs = (path: string): string => absoluteUrl(path, site);
```

- [ ] **Step 4: Run to verify pass** — `npx vitest run tests/unit/env-url-status.test.ts` → all pass.

- [ ] **Step 5: Commit** — `git add src/lib tests/unit && git commit -m "feat: add env config, base-aware URLs and status visibility"`

---

### Task 4: Content schemas, collections and seed content

**Files:**
- Create: `src/content/schemas.ts`, `src/content.config.ts`, `src/lib/price.ts`, `src/lib/content.ts`
- Create content (copy verbatim from the named artboard):
  - `src/content/podesavanja/sajt.json`
  - `src/content/usluge/*.json` (7, from `Services.dc.html` script `services`)
  - `src/content/programi/*.json` (6, from `Services.dc.html` script `programs`)
  - `src/content/ciljneGrupe/{porodice,mladi,posle-rehabilitacije}.json` (intro from Home "Kome pomažemo" cards)
  - `src/content/b2b/{kompanije,advokati,skole-i-nvo}.json` (from `Organizations.dc.html`)
  - `src/content/clanci/*.md` (6, from `Resources.dc.html` script `all`)
  - `src/content/knjige/*.json` (Pričamo priču + 4 placeholder books, from `Resources.dc.html`)
  - `src/content/tim/*.json` (3, from `Founder.dc.html` script `T`)
  - `src/content/mediji/*.json` (2 placeholder appearances + initiative note, from `Resources.dc.html`)
  - `src/content/pitanja/*.json` (table below)
  - `src/content/pravno/{politika-privatnosti,kolacici,uslovi-koriscenja,priroda-usluga}.md`
- Test: `tests/unit/schemas.test.ts`, `tests/unit/content-integrity.test.ts`

**Interfaces:**
- Consumes: `Status`, `isVisible` (Task 3); `slugify`, `hasCyrillic` (Task 2).
- Produces:
  - Zod schemas exported from `src/content/schemas.ts`: `seoSchema`, `uslugaSchema`, `programSchema`, `ciljnaGrupaSchema`, `b2bSchema`, `clanakSchema`, `knjigaSchema`, `timSchema`, `medijSchema`, `pitanjeSchema`, `nedeljaSchema`, `pricaSchema`, `pravnoSchema`, `podesavanjaSchema`; constants `KATEGORIJE_CLANAKA`, `KATEGORIJE_PITANJA`, `REZERVISANI_SLUGOVI_CLANAKA = ['tema', 'rss.xml']`.
  - `priceLabel(prikaz: 'tacna'|'od'|'na-upit'|'skriveno', cena?: string): string | null`
  - `src/lib/content.ts`: `getVisible<C>(collection: C)` → entries filtered by `isVisible(data.status, site.env)`; `getSettings()` → the `podesavanja` entry data.

- [ ] **Step 1: Write the failing schema tests**

```ts
import { describe, expect, test } from 'vitest';
import { clanakSchema, pitanjeSchema, pricaSchema, uslugaSchema } from '../../src/content/schemas';
import { priceLabel } from '../../src/lib/price';

describe('uslugaSchema', () => {
  const base = { naziv: 'Psihoedukacija o zavisnostima', slug: 'psihoedukacija', meta: 'pojedinci i porodice', opis: 'Mehanizmi zavisnosti.', status: 'objavljeno' };
  test('price display defaults to hidden', () => {
    expect(uslugaSchema.parse(base).prikazCene).toBe('skriveno');
  });
  test('rejects Cyrillic in copy', () => {
    expect(() => uslugaSchema.parse({ ...base, opis: 'Смисао' })).toThrow(/latinic/i);
  });
  test('rejects a slug with diacritics or capitals', () => {
    expect(() => uslugaSchema.parse({ ...base, slug: 'Psiho-edukacija' })).toThrow();
    expect(() => uslugaSchema.parse({ ...base, slug: 'čist' })).toThrow();
  });
  test('status is required and constrained', () => {
    expect(() => uslugaSchema.parse({ ...base, status: 'published' })).toThrow();
  });
});

test('article slug cannot be a reserved word', () => {
  const a = { naslov: 'N', slug: 'tema', autor: 'A', kategorija: 'porodica', sazetak: 'S', status: 'nacrt' };
  expect(() => clanakSchema.parse(a)).toThrow(/rezervisan/i);
});

test('FAQ id is a stable lowercase identifier', () => {
  const q = { id: 'da-li-je-razgovor-lecenje', pitanje: 'P?', odgovor: 'O.', kategorija: 'opste', redosled: 1, status: 'objavljeno' };
  expect(pitanjeSchema.parse(q).id).toBe('da-li-je-razgovor-lecenje');
  expect(() => pitanjeSchema.parse({ ...q, id: 'Da li' })).toThrow();
});

test('story requires stable question ids', () => {
  const s = { id: 'p02', n: 2, nedelja: 1, dan: '1. nedelja – utorak', naslov: 'Okovani slon', slug: 'okovani-slon', podnaslov: 'Šta me još drži vezanog?', izvor: 'Prema priči Horhea Bukaja', tekst: ['a'], pitanja: [{ id: 'p02-q1', tekst: 'x?' }], poruka: 'm', zadatak: 'z', citat: 'c', status: 'objavljeno' };
  expect(pricaSchema.parse(s).pitanja[0]!.id).toBe('p02-q1');
  expect(() => pricaSchema.parse({ ...s, pitanja: [{ tekst: 'x?' }] })).toThrow();
});

describe('priceLabel', () => {
  test.each([
    ['skriveno', '1.234 RSD', null],
    ['na-upit', undefined, 'Na upit'],
    ['od', '1.234 RSD', 'od 1.234 RSD'],
    ['tacna', '1.234 RSD', '1.234 RSD'],
    ['tacna', undefined, null],
  ] as const)('%s / %s → %s', (prikaz, cena, expected) => { expect(priceLabel(prikaz, cena)).toBe(expected); });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run tests/unit/schemas.test.ts` → FAIL.

- [ ] **Step 3: Implement schemas, price label, collections**

`src/content/schemas.ts`:
```ts
import { z } from 'astro/zod';
import { hasCyrillic } from '../lib/text';

const latin = (s: z.ZodString) => s.refine((v) => !hasCyrillic(v), 'Sadržaj mora biti na latinici');
const text = latin(z.string().min(1));
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug: mala slova bez dijakritika, crtice');
const stableId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
export const status = z.enum(['nacrt', 'pregled', 'objavljeno']);
const prikazCene = z.enum(['tacna', 'od', 'na-upit', 'skriveno']).default('skriveno');

export const KATEGORIJE_CLANAKA = ['zavisnosti', 'porodica', 'mladi', 'oporavak', 'radno-mesto', 'pravni-sektor', 'zdravi-stilovi-zivota'] as const;
export const NAZIVI_KATEGORIJA: Record<(typeof KATEGORIJE_CLANAKA)[number], string> = {
  zavisnosti: 'Zavisnosti', porodica: 'Porodica', mladi: 'Mladi', oporavak: 'Oporavak',
  'radno-mesto': 'Radno mesto', 'pravni-sektor': 'Pravni sektor', 'zdravi-stilovi-zivota': 'Zdravi stilovi života',
};
export const KATEGORIJE_PITANJA = ['opste', 'porodica', 'mladi', 'posle-rehabilitacije', 'programi', 'organizacije', 'pravni-sektor', 'privatnost', 'pricamo-pricu'] as const;
export const NAZIVI_KATEGORIJA_PITANJA: Record<(typeof KATEGORIJE_PITANJA)[number], string> = {
  opste: 'Opšta pitanja', porodica: 'Porodica', mladi: 'Mladi', 'posle-rehabilitacije': 'Posle rehabilitacije',
  programi: 'Programi', organizacije: 'Organizacije', 'pravni-sektor': 'Pravni sektor',
  privatnost: 'Privatnost i poverljivost', 'pricamo-pricu': 'Pričamo priču',
};
export const REZERVISANI_SLUGOVI_CLANAKA = ['tema', 'rss.xml'];

// Optional on purpose (no object-level default: its semantics differ between Zod 3 and 4). Read as `data.seo?.noindex ?? false`.
export const seoSchema = z.object({
  naslov: text.optional(), opis: text.optional(), slika: z.string().optional(), noindex: z.boolean().optional(),
}).optional();

const base = { status, seo: seoSchema, pravnaNapomena: text.optional() };

export const uslugaSchema = z.object({
  ...base, naziv: text, slug, meta: text, opis: text,
  ciljneGrupe: z.array(slug).default([]), prikazCene, cena: z.string().optional(), redosled: z.number().int().default(0),
});
export const programSchema = z.object({
  ...base, naziv: text, slug, publika: text, opis: text, format: text,
  ciljneGrupe: z.array(slug).default([]), prikazCene, cena: z.string().optional(),
  uIzradi: z.boolean().default(false), redosled: z.number().int().default(0),
  kategorijaPitanja: z.enum(KATEGORIJE_PITANJA).default('programi'),
});
export const ciljnaGrupaSchema = z.object({
  ...base, naziv: text, slug, uvod: text,
  kategorijeClanaka: z.array(z.enum(KATEGORIJE_CLANAKA)).default([]),
  kategorijaPitanja: z.enum(KATEGORIJE_PITANJA),
});
export const b2bSchema = z.object({
  ...base, segment: text, slug, nadnaslov: text.optional(), naslov: text, uvod: text,
  moduli: z.array(z.object({ naziv: text, opis: text.optional(), status: status.default('objavljeno') })).default([]),
  stavke: z.array(text).default([]),
  nije: z.object({ uvod: text, stavke: z.array(text), napomena: text.optional() }).optional(),
  kategorijaPitanja: z.enum(KATEGORIJE_PITANJA),
});
export const clanakSchema = z.object({
  ...base, naslov: text,
  slug: slug.refine((v) => !REZERVISANI_SLUGOVI_CLANAKA.includes(v), 'Slug je rezervisan'),
  autor: text, recenzent: text.optional(), kategorija: z.enum(KATEGORIJE_CLANAKA), sazetak: text,
  datum: z.coerce.date().optional(), datumRevizije: z.coerce.date().optional(),
  slika: z.string().optional(), slikaAlt: text.optional(),
});
export const knjigaSchema = z.object({
  ...base, naslov: text, slug, autor: text, godina: text.optional(), izdavac: text.optional(), isbn: text.optional(),
  korica: z.string().optional(), opis: text.optional(), nabavka: text.optional(), oznaka: text.optional(),
  spoljnaStranica: z.string().optional(), redosled: z.number().int().default(0),
});
export const timSchema = z.object({
  ...base, ime: text, slug, uloga: text, kratko: text, bio: text, zadaci: z.array(text),
  napomena: text.optional(), fotografija: z.string(), oblik: z.enum(['krug', 'kvadrat']).default('krug'),
  zdravstvenaUloga: z.boolean().default(false), stranica: z.string().optional(), redosled: z.number().int().default(0),
});
export const medijSchema = z.object({
  ...base, naslov: text, slug, medij: text, datum: text, youtubeId: z.string().optional(),
  link: z.string().regex(/^https?:\/\//).optional(), opis: text.optional(),
});
export const pitanjeSchema = z.object({
  status, id: stableId, pitanje: text, odgovor: text, kategorija: z.enum(KATEGORIJE_PITANJA), redosled: z.number().int(),
});
const pitanjeSaId = z.object({ id: stableId, tekst: text });
export const nedeljaSchema = z.object({
  status, n: z.number().int().min(1).max(10), oznaka: text, tema: text, uvod: z.array(text),
  osvrt: z.object({ naslov: text, napomena: text, pitanja: z.array(pitanjeSaId).length(5) }),
});
export const pricaSchema = z.object({
  status, seo: seoSchema, id: z.string().regex(/^p\d{2}$/), n: z.number().int().min(1).max(50),
  nedelja: z.number().int().min(1).max(10), dan: text, naslov: text, slug, podnaslov: text, izvor: text,
  slika: z.string().optional(), tekst: z.array(text).min(1), pitanja: z.array(pitanjeSaId).min(1),
  poruka: text, zadatak: text, citat: text,
});
export const pravnoSchema = z.object({ ...base, naslov: text, slug, datumIzmene: z.coerce.date().optional() });
export const podesavanjaSchema = z.object({
  naziv: text, podnaslov: text, slogan: text, email: text, telefon: text, adresa: text, radnoVreme: text,
  hitnaSluzba: text, poslovniPodaci: text, rokOdgovora: text, rokCuvanja: text, facebook: text,
});
```
`src/lib/price.ts`:
```ts
export type PrikazCene = 'tacna' | 'od' | 'na-upit' | 'skriveno';
export function priceLabel(prikaz: PrikazCene, cena?: string): string | null {
  if (prikaz === 'skriveno') return null;
  if (prikaz === 'na-upit') return 'Na upit';
  if (!cena) return null;
  return prikaz === 'od' ? `od ${cena}` : cena;
}
```
`src/content.config.ts` (one `defineCollection` per collection; `glob` loader, JSON for data, Markdown for `clanci` and `pravno`):
```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import * as s from './content/schemas';

const data = (dir: string, schema: Parameters<typeof defineCollection>[0]['schema']) =>
  defineCollection({ loader: glob({ pattern: '**/*.json', base: `./src/content/${dir}` }), schema });
const md = (dir: string, schema: Parameters<typeof defineCollection>[0]['schema']) =>
  defineCollection({ loader: glob({ pattern: '**/*.md', base: `./src/content/${dir}` }), schema });

export const collections = {
  usluge: data('usluge', s.uslugaSchema), programi: data('programi', s.programSchema),
  ciljneGrupe: data('ciljneGrupe', s.ciljnaGrupaSchema), b2b: data('b2b', s.b2bSchema),
  clanci: md('clanci', s.clanakSchema), knjige: data('knjige', s.knjigaSchema),
  tim: data('tim', s.timSchema), mediji: data('mediji', s.medijSchema),
  pitanja: data('pitanja', s.pitanjeSchema), nedelje: data('nedelje', s.nedeljaSchema),
  price: data('price', s.pricaSchema), pravno: md('pravno', s.pravnoSchema),
  podesavanja: data('podesavanja', s.podesavanjaSchema),
};
```
`src/lib/content.ts`:
```ts
import { getCollection, getEntry, type CollectionKey } from 'astro:content';
import { site } from './site';
import { isVisible, type Status } from './status';

export async function getVisible<C extends CollectionKey>(collection: C) {
  const all = await getCollection(collection);
  return all.filter((e) => isVisible(((e.data as { status?: Status }).status ?? 'objavljeno'), site.env));
}
export async function getSettings() {
  const entry = await getEntry('podesavanja', 'sajt');
  if (!entry) throw new Error('Nedostaje src/content/podesavanja/sajt.json');
  return entry.data;
}
```

- [ ] **Step 4: Run schema tests** — `npx vitest run tests/unit/schemas.test.ts` → pass.

- [ ] **Step 5: Write the seed content**

`src/content/podesavanja/sajt.json`:
```json
{
  "naziv": "Trezvenoumlje",
  "podnaslov": "Centar za prevenciju zavisnosti, podršku porodici i zdravim stilovima života",
  "slogan": "Trezven um. Snažna porodica. Stabilan život.",
  "email": "kontakt@[domen].rs", "telefon": "[TELEFON]", "adresa": "[ADRESA]", "radnoVreme": "[RADNO VREME]",
  "hitnaSluzba": "[BROJ HITNE SLUŽBE]", "poslovniPodaci": "[PUNI POSLOVNI PODACI POSLE REGISTRACIJE]",
  "rokOdgovora": "[BROJ] radnih dana", "rokCuvanja": "[ROK ČUVANJA]", "facebook": "Facebook: Trezvenoumlje"
}
```
Rules for the rest (all values verbatim from the artboards):
- `usluge`: `slug` = the artboard `id`; `status: "objavljeno"`; **omit `cena`**, leave `prikazCene` out (defaults to hidden). `ciljneGrupe`: `porodice`→`["porodice"]`, `psihoedukacija`→`["porodice","posle-rehabilitacije"]`, `roditelji`→`["porodice","mladi"]`, `motivacioni`→`["posle-rehabilitacije"]`, `mladi`→`["mladi"]`, `posle-rehabilitacije`→`["posle-rehabilitacije"]`, `upucivanje`→all three. `redosled` 1–7 in artboard order.
- `programi`: `slug` = artboard `id`; `uIzradi` = artboard `draft`; `status: "objavljeno"` for all except `online` → `"nacrt"`; omit `cena`. `ciljneGrupe`: `trezvena-kuca`→`["porodice"]`, `cist-izbor`→`["mladi"]`, `put-stabilnosti`→`["posle-rehabilitacije"]`, others `[]`.
- `ciljneGrupe`: `porodice` (naziv "Roditelji i porodice", kategorijeClanaka `["porodica","zavisnosti"]`, kategorijaPitanja `porodica`), `mladi` ("Mladi i adolescenti", `["mladi"]`, `mladi`), `posle-rehabilitacije` ("Posle rehabilitacije", `["oporavak"]`, `posle-rehabilitacije`); `uvod` = the card sentence on Home.
- `b2b`: `kompanije` — the six modules; module 06 has `status: "nacrt"`. `advokati` — `stavke` = the three bullets, `nije` = the "Šta ova usluga nije" block. `skole-i-nvo` — `stavke` = the five bullets. `kategorijaPitanja`: `organizacije`, `pravni-sektor`, `organizacije`.
- `clanci`: frontmatter from the `all` array; `slug` = `slugify(naslov)`; use the Resources title "Kako razgovarati sa mladima o alkoholu, drogama i kocki" (Home will read the same entry, which fixes the inconsistency). `autor` verbatim (keep `[Autor]`); no `datum` (artboard shows `[datum]`); `status: "nacrt"`; body = one paragraph `[TEKST ČLANKA ČEKA AUTORA]`. `slika` = file name in `src/assets/img/` (Task 6 copies them), `slikaAlt` = the artboard `img` text without the `Ilustracija:` prefix, trimmed (the source has a double space).
- `knjige`: `pricamo-pricu` (`status: "objavljeno"`, `oznaka: "Novo · 2026."`, `spoljnaStranica: "/pricamo-pricu/"`, `opis` from the card) and `knjiga-1`…`knjiga-4` (`naslov: "[Naslov knjige 1]"` …, `izdavac: "[Izdavač]"`, `godina: "[godina]"`, `isbn: "[—]"`, `status: "nacrt"`).
- `tim`: three entries from `T`; founder `stranica: "/dr-dragan-vukadinovic/"`, `zdravstvenaUloga: false` for all (the centre provides non-health services), psiholog and partner `status: "nacrt"`, partner `oblik: "kvadrat"`.
- `mediji`: two placeholder entries (`naslov: "[Naslov emisije]"`, `medij: "[Medij]"`, `datum: "[datum]"`, no `youtubeId`), `status: "nacrt"`.
- `pravno`: four files, `status: "nacrt"`, body `[TEKST ČEKA PRAVNU PROVERU]`. Titles: "Politika privatnosti", "Politika kolačića", "Uslovi korišćenja", "Priroda usluga".
- `pitanja` — one JSON file per row, file name = `id`:

| id | kategorija | status | pitanje | odgovor |
|---|---|---|---|---|
| da-li-je-razgovor-lecenje | opste | objavljeno | Da li je razgovor lečenje? | Ne. Razgovori su edukativni i savetodavni. Kada proceni da je potrebna zdravstvena usluga, tim vas upućuje lekaru ili ustanovi. |
| da-li-je-centar-zdravstvena-ustanova | opste | nacrt | Da li je Trezvenoumlje zdravstvena ustanova? | Ne. U prvoj fazi Trezvenoumlje pruža isključivo nezdravstvene usluge: edukaciju, psihoedukaciju i savetodavnu podršku. Ne obavljamo medicinske preglede, postavljanje dijagnoze ni propisivanje lekova. |
| sta-ako-je-hitno | opste | nacrt | Šta ako je situacija hitna? | Centar nije hitna služba. Ako je nečiji život ili zdravlje u neposrednoj opasnosti, pozovite [BROJ HITNE SLUŽBE] ili se obratite najbližoj zdravstvenoj ustanovi. |
| kako-izgleda-prvi-razgovor | opste | nacrt | Kako izgleda prvi razgovor? | Prvi razgovor služi da razumemo potrebu i dogovorimo sledeći korak. |
| sta-ako-mi-treba-lekar | opste | nacrt | Šta ako mi je potreban lekar? | Znamo gde je granica naše uloge. Kada je potreban lekar, ustanova ili druga služba, jasno to kažemo i uputimo vas. |
| koliko-kostaju-usluge | opste | nacrt | Koliko koštaju usluge? | Informacije o ceni dobijate pri dogovoru termina. |
| cemu-sluzi-razgovor-sa-porodicom | porodica | nacrt | Čemu služi savetodavni razgovor sa roditeljima i porodicom? | Komunikacija, granice, podrška i izbegavanje obrazaca koji nesvesno održavaju problem. |
| moze-li-roditelj-bez-deteta | mladi | objavljeno | Može li roditelj doći bez deteta? | Da. Roditelj ili staratelj može sam zatražiti informaciju ili termin. Rad sa maloletnicima uvek uključuje roditelja. |
| moze-li-maloletnik-sam-da-posalje-upit | mladi | nacrt | Može li maloletnik sam da pošalje upit? | Ne. Upit šalje roditelj ili staratelj. Rad sa maloletnicima uvek uključuje roditelja. |
| da-li-podrska-zamenjuje-lecenje | posle-rehabilitacije | nacrt | Da li podrška posle rehabilitacije zamenjuje lečenje? | Ne. Podrška se pruža u edukativno-savetodavnom okviru: povratak u porodicu i svakodnevicu, plan stabilnosti i prepoznavanje ranih znakova rizika. |
| program-ili-razgovor | programi | nacrt | Po čemu se program razlikuje od pojedinačnog razgovora? | Programi su strukturisani ciklusi, ne pojedinačni saveti. |
| na-sta-je-fokus-rada-sa-organizacijama | organizacije | nacrt | Na šta je usmeren rad sa organizacijama? | Fokus nije na lečenju zaposlenih, već na znanju, ranom prepoznavanju i zdravijoj kulturi. |
| kako-se-formira-cena-za-organizacije | organizacije | nacrt | Kako se formira cena za organizacije? | B2B cene formiramo prema obimu i formatu. Javite se sa kratkim opisom potrebe. |
| da-li-je-konsalting-vestacenje | pravni-sektor | nacrt | Da li je konsalting za advokate sudsko veštačenje? | Ne. Edukativni i stručni konsalting jasno se razlikuje od sudskog veštačenja, sudsko-psihijatrijskog nalaza, procene uračunljivosti i medicinskog mišljenja za sud. |
| sta-da-posaljem-pre-razgovora | privatnost | objavljeno | Šta da pošaljem pre prvog razgovora? | Ništa osim imena i kontakta. Ne šaljite medicinsku dokumentaciju ni laboratorijske nalaze. |
| da-li-su-razgovori-poverljivi | privatnost | objavljeno | Da li su razgovori poverljivi? | Da. Prikupljamo samo neophodne podatke i čuvamo ih ograničeno vreme. Detalji su u politici privatnosti. |
| ko-vidi-moj-upit | privatnost | nacrt | Ko vidi moj upit? | Upit vide samo ovlašćena lica centra. Čuva se [ROK ČUVANJA] i ne koristi se za marketing. |
| mogu-li-da-citam-price-na-sajtu | pricamo-pricu | nacrt | Mogu li da čitam priče na sajtu? | Da. Sve priče možete čitati na sajtu. |
| da-li-sajt-cuva-moj-osvrt | pricamo-pricu | nacrt | Da li sajt čuva moje odgovore iz osvrta? | Ne. Odgovore zapišite za sebe, na papiru. Sajt ih ne prikuplja. |

`redosled` = row order within its category, starting at 1.

- [ ] **Step 6: Content integrity test**

`tests/unit/content-integrity.test.ts` (reads files directly, no Astro runtime):
```ts
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { hasCyrillic } from '../../src/lib/text';

const ROOT = 'src/content';
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const files = walk(ROOT).filter((f) => /\.(json|md)$/.test(f));
const json = (dir: string) => walk(join(ROOT, dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(f, 'utf8')));

test('no content file contains Cyrillic', () => {
  expect(files.filter((f) => hasCyrillic(readFileSync(f, 'utf8')))).toEqual([]);
});
test('no content file contains a price amount', () => {
  expect(files.filter((f) => /\d[\d.]*\s*RSD/.test(readFileSync(f, 'utf8')))).toEqual([]);
});
test('no service or program exposes a price', () => {
  for (const e of [...json('usluge'), ...json('programi')]) {
    expect(e.cena).toBeUndefined();
    expect(e.prikazCene ?? 'skriveno').toBe('skriveno');
  }
});
test('slugs are unique per collection', () => {
  for (const dir of ['usluge', 'programi', 'ciljneGrupe', 'b2b', 'knjige', 'tim', 'mediji']) {
    const slugs = json(dir).map((e) => e.slug);
    expect(new Set(slugs).size, dir).toBe(slugs.length);
  }
});
test('FAQ ids are unique and every category used by a page has at least one question', () => {
  const qs = json('pitanja');
  expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
  for (const cat of ['opste', 'porodica', 'mladi', 'posle-rehabilitacije', 'programi', 'organizacije', 'pravni-sektor', 'privatnost', 'pricamo-pricu']) {
    expect(qs.some((q) => q.kategorija === cat), cat).toBe(true);
  }
});
test('expected entry counts', () => {
  expect(json('usluge')).toHaveLength(7);
  expect(json('programi')).toHaveLength(6);
  expect(json('pitanja')).toHaveLength(19);
});
```

- [ ] **Step 7: Run** — `npm test && npx astro sync && npm run check` → all pass, content collections type-generate without schema errors.

- [ ] **Step 8: Commit** — `git add src tests && git commit -m "feat: add content schemas, collections and seed content"`

---

### Task 5: Import the 50 stories

**Files:**
- Create: `scripts/import-stories.mjs`, `src/content/price/*.json` (50), `src/content/nedelje/*.json` (10), `src/assets/img/price/*.webp` (8)
- Modify: `tests/unit/content-integrity.test.ts`

**Interfaces:**
- Consumes: `design-source/stories.json` with shape `{ weeks: [{ n, label, theme, intro: string[], review: { title, note, qs: string[5] } }], stories: [{ n, w, slug, title, q, day, source, text: string[], questions: string[], message, task, quote, img }] }` (`img` is `""` or `/_blob/<id>`); `pricaSchema`, `nedeljaSchema` (Task 4).
- Produces: story files `src/content/price/NN-<slug>.json`, week files `src/content/nedelje/NN.json`. **Stable IDs** (never change after first import): story `pNN`; story question `pNN-qK`; review question `nNN-oK` (NN zero-padded, K from 1).

- [ ] **Step 1: Add failing integrity tests** (append to `tests/unit/content-integrity.test.ts`)

```ts
test('50 stories in 10 weeks, 5 per week, unique slugs and ids', () => {
  const stories = json('price');
  const weeks = json('nedelje');
  expect(stories).toHaveLength(50);
  expect(weeks).toHaveLength(10);
  expect(new Set(stories.map((s) => s.slug)).size).toBe(50);
  expect(stories.map((s) => s.n).sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  for (let w = 1; w <= 10; w++) expect(stories.filter((s) => s.nedelja === w), `week ${w}`).toHaveLength(5);
  const ids = [...stories.flatMap((s) => [s.id, ...s.pitanja.map((q) => q.id)]), ...weeks.flatMap((w) => w.osvrt.pitanja.map((q) => q.id))];
  expect(new Set(ids).size).toBe(ids.length);
});
test('story ids follow the stable pattern', () => {
  const s2 = json('price').find((s) => s.n === 2);
  expect(s2.id).toBe('p02');
  expect(s2.slug).toBe('okovani-slon');
  expect(s2.pitanja[0].id).toBe('p02-q1');
  expect(json('nedelje').find((w) => w.n === 1).osvrt.pitanja[4].id).toBe('n01-o5');
});
test('week labels and intros carry no stray markers', () => {
  const weeks = json('nedelje');
  expect(weeks.find((w) => w.n === 2).oznaka).toBe('druga nedelja');
  for (const w of weeks) {
    expect(w.oznaka).toMatch(/nedelja$/);
    expect(w.uvod.length).toBeGreaterThan(0);
    expect(JSON.stringify(w)).not.toContain('##');
  }
});
test('every story image file exists', () => {
  for (const s of json('price')) if (s.slika) expect(statSync(join('src/assets/img/price', s.slika)).isFile()).toBe(true);
});
```
Run `npm test` → the three new tests FAIL (directories missing).

- [ ] **Step 2: Write the import script**

```js
// scripts/import-stories.mjs — one-off import. Re-running overwrites files but IDs are derived
// from story number, so they stay stable.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const src = JSON.parse(readFileSync('design-source/stories.json', 'utf8'));
const pad = (n) => String(n).padStart(2, '0');
mkdirSync('src/content/price', { recursive: true });
mkdirSync('src/content/nedelje', { recursive: true });
mkdirSync('src/assets/img/price', { recursive: true });

// The source has two defects: week 2's label is "##" with the real label as the first intro
// paragraph, and week 8's intro starts with a stray "##".
for (const w of src.weeks) {
  let intro = w.intro.filter((p) => p.trim() !== '##');
  let label = w.label;
  if (label.trim() === '##') { label = intro[0]; intro = intro.slice(1); }
  const out = {
    status: 'objavljeno', n: w.n, oznaka: label, tema: w.theme, uvod: intro,
    osvrt: { naslov: w.review.title, napomena: w.review.note,
      pitanja: w.review.qs.map((tekst, i) => ({ id: `n${pad(w.n)}-o${i + 1}`, tekst })) },
  };
  writeFileSync(`src/content/nedelje/${pad(w.n)}.json`, JSON.stringify(out, null, 2) + '\n');
}

for (const s of src.stories) {
  let slika;
  if (s.img) {
    const id = s.img.split('/').pop();
    slika = `${s.slug}.webp`;
    copyFileSync(`design-source/assets/${id}.webp`, `src/assets/img/price/${slika}`);
  }
  const out = {
    status: 'objavljeno', id: `p${pad(s.n)}`, n: s.n, nedelja: s.w, dan: s.day, naslov: s.title, slug: s.slug,
    podnaslov: s.q, izvor: s.source, ...(slika ? { slika } : {}), tekst: s.text,
    pitanja: s.questions.map((tekst, i) => ({ id: `p${pad(s.n)}-q${i + 1}`, tekst })),
    poruka: s.message, zadatak: s.task, citat: s.quote,
  };
  writeFileSync(`src/content/price/${pad(s.n)}-${s.slug}.json`, JSON.stringify(out, null, 2) + '\n');
}
console.log(`Imported ${src.stories.length} stories, ${src.weeks.length} weeks.`);
```

- [ ] **Step 3: Run the import and the tests**

Run: `node scripts/import-stories.mjs && npm test && npx astro sync`
Expected: `Imported 50 stories, 10 weeks.`; all tests pass; no schema errors.

- [ ] **Step 4: Commit** — `git add scripts/import-stories.mjs src/content/price src/content/nedelje src/assets/img/price tests && git commit -m "feat: import 50 stories and 10 weeks with stable ids"`

---

### Task 6: Design tokens, fonts, SEO head, JSON-LD and base layout

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/base.css`, `src/lib/images.ts`, `src/lib/seo.ts`, `src/lib/jsonld.ts`, `src/components/Head.astro`, `src/components/Logo.astro`, `src/layouts/BaseLayout.astro`, `scripts/make-og-default.mjs`, `public/og-default.png`, `public/favicon.svg`, `src/assets/img/*.webp`
- Modify: `src/pages/index.astro` (use BaseLayout)
- Test: `tests/unit/seo.test.ts`, `tests/unit/jsonld.test.ts`, `tests/e2e/head.spec.ts`

**Interfaces:**
- Consumes: `EnvConfig`, `absoluteUrl` (Task 3).
- Produces:
  - `interface SeoInput { title: string; description: string; path: string; image?: string; noindex?: boolean; type?: 'website' | 'article'; isHome?: boolean }`
  - `interface SeoMeta { title: string; description: string; canonical: string; ogImage: string; robots: string; ogType: 'website' | 'article' }`
  - `buildSeo(input: SeoInput, cfg: EnvConfig): SeoMeta`
  - `clampDescription(text: string, max?: number): string`
  - `jsonld.ts`: `organization(cfg, s)`, `breadcrumbs(items: { label: string; path: string }[], cfg)`, `person(cfg)`, `article(a, cfg)`, `faqPage(items: { pitanje: string; odgovor: string }[])`, `book(b, cfg)`, `videoObject(v, cfg)`, `localBusiness(cfg, s)` — each returns a plain object with `@context` and `@type`.
  - `src/lib/images.ts`: `getImageAsset(name: string): ImageMetadata` — looks the file up in `import.meta.glob<{ default: ImageMetadata }>('/src/assets/img/**/*.webp', { eager: true })` by path relative to `src/assets/img/` (e.g. `'osnivac.webp'`, `'price/okovani-slon.webp'`) and **throws** when it is missing; `ogImageUrl(name: string): Promise<string>` — `(await getImage({ src: getImageAsset(name), width: 1200, format: 'jpg' })).src` from `astro:assets` (already base-prefixed; `withBase` leaves it unchanged). Every page task renders content images as `<Image src={getImageAsset(name)} alt=… />` and passes `await ogImageUrl(name)` as `seo.image`.
  - `BaseLayout.astro` props: `{ seo: SeoInput; jsonLd?: object[]; breadcrumbs?: { label: string; path: string }[] }`. Renders `<Head>`, a skip link, `<slot name="header" />` placeholder regions filled in Task 7, `<main id="sadrzaj"><slot /></main>`.

- [ ] **Step 1: Failing unit tests**

`tests/unit/seo.test.ts`:
```ts
import { describe, expect, test } from 'vitest';
import { buildSeo, clampDescription } from '../../src/lib/seo';

const preview = { env: 'preview' as const, siteUrl: 'https://x.github.io', basePath: '/trezvenoumlje/' };
const prod = { env: 'production' as const, siteUrl: 'https://example.rs', basePath: '/' };

describe('buildSeo', () => {
  test('inner page title gets the brand suffix; home does not', () => {
    expect(buildSeo({ title: 'Kontakt', description: 'd', path: '/kontakt/' }, prod).title).toBe('Kontakt – Trezvenoumlje');
    expect(buildSeo({ title: 'Trezvenoumlje – centar', description: 'd', path: '/', isHome: true }, prod).title).toBe('Trezvenoumlje – centar');
  });
  test('canonical and og image are absolute and base-aware', () => {
    const m = buildSeo({ title: 'K', description: 'd', path: '/kontakt/' }, preview);
    expect(m.canonical).toBe('https://x.github.io/trezvenoumlje/kontakt/');
    expect(m.ogImage).toBe('https://x.github.io/trezvenoumlje/og-default.png');
  });
  test('robots: preview is always noindex; production honours the flag', () => {
    expect(buildSeo({ title: 'K', description: 'd', path: '/' }, preview).robots).toBe('noindex, nofollow');
    expect(buildSeo({ title: 'K', description: 'd', path: '/' }, prod).robots).toBe('index, follow');
    expect(buildSeo({ title: 'K', description: 'd', path: '/', noindex: true }, prod).robots).toBe('noindex, follow');
  });
});

describe('clampDescription', () => {
  test('short text is unchanged', () => { expect(clampDescription('Kratak opis.')).toBe('Kratak opis.'); });
  test('long text is cut at a word boundary within 160 chars with an ellipsis', () => {
    const out = clampDescription('reč '.repeat(80));
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith('…')).toBe(true);
    expect(out).not.toMatch(/\s…$/);
  });
  test('collapses whitespace and newlines', () => { expect(clampDescription('a\n\n  b')).toBe('a b'); });
});
```
`tests/unit/jsonld.test.ts`:
```ts
import { expect, test } from 'vitest';
import { breadcrumbs, faqPage, organization } from '../../src/lib/jsonld';

const cfg = { env: 'production' as const, siteUrl: 'https://example.rs', basePath: '/' };

test('organization is a plain Organization, never a medical type', () => {
  const o = organization(cfg, { naziv: 'Trezvenoumlje', podnaslov: 'Centar' });
  expect(o['@type']).toBe('Organization');
  expect(JSON.stringify(o)).not.toMatch(/Medical|Physician/);
  expect(o.url).toBe('https://example.rs/');
});
test('breadcrumbs are positioned from 1 with absolute urls', () => {
  const b = breadcrumbs([{ label: 'Početna', path: '/' }, { label: 'Kontakt', path: '/kontakt/' }], cfg);
  expect(b.itemListElement.map((i: { position: number }) => i.position)).toEqual([1, 2]);
  expect(b.itemListElement[1].item).toBe('https://example.rs/kontakt/');
});
test('faqPage maps questions and answers', () => {
  const f = faqPage([{ pitanje: 'P?', odgovor: 'O.' }]);
  expect(f['@type']).toBe('FAQPage');
  expect(f.mainEntity[0]).toEqual({ '@type': 'Question', name: 'P?', acceptedAnswer: { '@type': 'Answer', text: 'O.' } });
});
```
Run → FAIL.

- [ ] **Step 2: Implement `seo.ts` and `jsonld.ts`**

`src/lib/seo.ts`:
```ts
import type { EnvConfig } from './env';
import { absoluteUrl } from './url';

export interface SeoInput { title: string; description: string; path: string; image?: string; noindex?: boolean; type?: 'website' | 'article'; isHome?: boolean }
export interface SeoMeta { title: string; description: string; canonical: string; ogImage: string; robots: string; ogType: 'website' | 'article' }

const BRAND = 'Trezvenoumlje';

export function clampDescription(text: string, max = 160): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const atWord = cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:–-]+$/, '');
  return `${atWord || cut}…`;
}

export function buildSeo(input: SeoInput, cfg: EnvConfig): SeoMeta {
  const robots = cfg.env === 'preview' ? 'noindex, nofollow' : input.noindex ? 'noindex, follow' : 'index, follow';
  return {
    title: input.isHome ? input.title : `${input.title} – ${BRAND}`,
    description: clampDescription(input.description),
    canonical: absoluteUrl(input.path, cfg),
    ogImage: absoluteUrl(input.image ?? '/og-default.png', cfg),
    robots,
    ogType: input.type ?? 'website',
  };
}
```
`src/lib/jsonld.ts` — pure builders. `organization`: `{ '@context': 'https://schema.org', '@type': 'Organization', name, description: podnaslov, url: absoluteUrl('/', cfg), logo: absoluteUrl('/favicon.svg', cfg) }`. `breadcrumbs`: `BreadcrumbList` with `ListItem { position, name, item }`. `person`: `{ '@type': 'Person', name: 'Dragan Vukadinović', honorificPrefix: 'dr', jobTitle: 'Specijalista psihijatrije, subspecijalista za bolesti zavisnosti', url: absoluteUrl('/dr-dragan-vukadinovic/', cfg), worksFor: { '@type': 'Organization', name: 'Trezvenoumlje' } }`. `article(a)`: `Article` with `headline`, `description`, `author: { '@type': 'Person', name }`, optional `reviewedBy`, `datePublished`/`dateModified` as ISO strings only when the date exists, `mainEntityOfPage`. `faqPage`: as tested; returns `null` for an empty list. `book(b)`: `Book` with `name`, `author`, and `isbn`/`publisher`/`datePublished` only when the value contains no `[`. `videoObject(v)`: `VideoObject` with `name`, `description`, `embedUrl: https://www.youtube-nocookie.com/embed/<id>`. `localBusiness`: `LocalBusiness` with `name`, `telephone`, `address`, `openingHours`; **returns `null` when `telefon` or `adresa` still contains `[`**.

- [ ] **Step 3: Run unit tests** — `npm test` → pass.

- [ ] **Step 4: Tokens, fonts, base CSS**

`src/styles/tokens.css` (values from `design-source/project/Brand.dc.html`):
```css
:root {
  --zelena: #0F4C3A; --zelena-hover: #0B3A2C; --zelena-tinta: #E3ECE7;
  --plava: #2F546F; --plava-tinta: #E4EBF0;
  --pesak: #EDE6DA; --pesak-svetli: #F7F3EC;
  --bela: #FFFFFF; --tekst: #1C1C1C; --tekst-prigusen: #5A564F; --tekst-sekundarni: #4A4741;
  --greska: #A3352A; --linija: #E2DACB; --linija-jaka: #8E887E;
  --font-naslov: 'Montserrat', system-ui, sans-serif;
  --font-tekst: 'Lato', system-ui, sans-serif;
  --font-citat: 'Lora', Georgia, serif;
  --h1-hero: 2.5rem; --h1: 2.125rem; --h2: 1.75rem; --h3: 1.25rem; --uvod: 1.125rem; --tekst-vel: 1rem; --nadnaslov: 0.8125rem;
  --radius-s: 10px; --radius-m: 16px; --radius-l: 20px;
  --sirina: 1248px; --gutter: 20px; --razmak-sekcije: 64px;
  --dodir: 48px;
}
@media (min-width: 900px) {
  :root { --h1-hero: 4rem; --h1: 3rem; --h2: 2.25rem; --h3: 1.375rem; --uvod: 1.25rem; --tekst-vel: 1.0625rem; --gutter: 96px; --razmak-sekcije: 96px; }
}
```
`src/styles/base.css`: import fonts —
```css
@import '@fontsource/montserrat/latin-500.css'; @import '@fontsource/montserrat/latin-ext-500.css';
@import '@fontsource/montserrat/latin-600.css'; @import '@fontsource/montserrat/latin-ext-600.css';
@import '@fontsource/montserrat/latin-700.css'; @import '@fontsource/montserrat/latin-ext-700.css';
@import '@fontsource/lato/latin-400.css'; @import '@fontsource/lato/latin-ext-400.css';
@import '@fontsource/lato/latin-700.css'; @import '@fontsource/lato/latin-ext-700.css';
@import '@fontsource/lato/latin-400-italic.css'; @import '@fontsource/lato/latin-ext-400-italic.css';
@import '@fontsource/lora/latin-500.css'; @import '@fontsource/lora/latin-ext-500.css';
@import '@fontsource/lora/latin-400-italic.css'; @import '@fontsource/lora/latin-ext-400-italic.css';
@import './tokens.css';
```
then: `box-sizing: border-box` reset; `body { margin: 0; font-family: var(--font-tekst); font-size: var(--tekst-vel); line-height: 1.65; color: var(--tekst); background: var(--bela); }`; heading styles per the Brand type scale (h1 600/1.1, h2 600/1.2, h3 600/1.3, Montserrat); `a { color: var(--zelena) } a:hover { color: var(--plava) }`; `:focus-visible { outline: 3px solid var(--plava); outline-offset: 2px }`; `.container { max-width: calc(var(--sirina) + 2 * var(--gutter)); margin-inline: auto; padding-inline: var(--gutter) }`; `.nadnaslov` (Montserrat 600, `var(--nadnaslov)`, letter-spacing 0.12em, uppercase, `var(--plava)`); `.visually-hidden`; `.skip-link` (visible on focus); `mark.ph { background: #FFE9A8; color: var(--tekst); padding: 0 2px; border-radius: 3px }`; `img { max-width: 100%; height: auto }`; `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important } }`. If a `latin-ext-*` file does not exist for a weight in the installed `@fontsource` version, list `node_modules/@fontsource/<font>/` and import the matching file name.

- [ ] **Step 5: Images, logo, favicon, default OG image**

Copy from `design-source/assets/` to `src/assets/img/` with these names (the "Okovani slon" illustration is already at `price/okovani-slon.webp` from Task 5 — use that one on Home and the book page):

| asset id (prefix) | file |
|---|---|
| 3acd3db6 | `osnivac.webp` |
| a7aafa5a | `clanak-porodica.webp` |
| cd5e6f61 | `clanak-mladi.webp` |
| 750de115 | `clanak-oporavak.webp` |
| 3725964e | `clanak-zavisnosti.webp` |
| f1bac7cf | `clanak-radno-mesto.webp` |
| 5efbfd55 | `clanak-zdravi-stilovi.webp` |
| 8b1d18c2 | `tim-osnivac.webp` |
| e0d10b89 | `tim-psiholog.webp` |
| 0629dfec | `tim-partner.webp` |
| cabea7d7 | `korica-placeholder.webp` |
| 535ec339 | `pricamo-pricu-knjiga.webp` |

`Logo.astro`: copy the logo `<svg>` from the header of `design-source/project/Home.dc.html` verbatim (props `{ variant?: 'horizontal' | 'symbol' }`, `aria-hidden="true"` on the svg; the wordmark text sits next to it in the header). `public/favicon.svg`: the simplified symbol SVG from the "Simbol / favicon" block of `Brand.dc.html`.

`scripts/make-og-default.mjs` — renders a 1200×630 PNG with sharp from an inline SVG (background `#0F4C3A`, "Trezvenoumlje" in white 84px sans-serif, the slogan "Trezven um. Snažna porodica. Stabilan život." in `#E3ECE7` 36px) to `public/og-default.png`. Run it once: `node scripts/make-og-default.mjs`; commit the PNG.

- [ ] **Step 6: Head and BaseLayout**

`src/components/Head.astro`:
```astro
---
import { buildSeo, type SeoInput } from '../lib/seo';
import { site } from '../lib/site';
interface Props { seo: SeoInput; jsonLd?: object[] }
const { seo, jsonLd = [] } = Astro.props;
const m = buildSeo(seo, site);
---
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{m.title}</title>
<meta name="description" content={m.description} />
<meta name="robots" content={m.robots} />
<link rel="canonical" href={m.canonical} />
<link rel="icon" type="image/svg+xml" href={`${site.basePath}favicon.svg`} />
<meta property="og:type" content={m.ogType} />
<meta property="og:site_name" content="Trezvenoumlje" />
<meta property="og:locale" content="sr_RS" />
<meta property="og:title" content={m.title} />
<meta property="og:description" content={m.description} />
<meta property="og:url" content={m.canonical} />
<meta property="og:image" content={m.ogImage} />
<meta name="twitter:card" content="summary_large_image" />
<link rel="alternate" type="application/rss+xml" title="Trezvene misli" href={`${site.basePath}resursi/rss.xml`} />
{jsonLd.filter(Boolean).map((obj) => <script type="application/ld+json" set:html={JSON.stringify(obj).replace(/</g, '\\u003c')} />)}
```
`src/layouts/BaseLayout.astro`: imports `../styles/base.css`; `<html lang="sr-Latn">`; `<head><Head seo={seo} jsonLd={[organization(site, settings), breadcrumbs && breadcrumbs.length > 1 ? breadcrumbsLd(breadcrumbs, site) : null, ...jsonLd]} /></head>`; body: `<a class="skip-link" href="#sadrzaj">Preskoči na sadržaj</a>`, `<slot name="header" />`, `<main id="sadrzaj"><slot /></main>`, `<slot name="footer" />`. Update `src/pages/index.astro` to use it with `seo={{ title: 'Trezvenoumlje – centar za prevenciju zavisnosti i podršku porodici', description: 'Centar za prevenciju zavisnosti, podršku porodici i zdravim stilovima života. Edukacija, psihoedukacija i savetodavna podrška.', path: '/', isHome: true }}` and keep the `<h1>`.

- [ ] **Step 7: E2E head test**

`tests/e2e/head.spec.ts`:
```ts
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
```

- [ ] **Step 8: Run** — `npm run check && npm test && npm run e2e` → pass.

- [ ] **Step 9: Commit** — `git add -A && git commit -m "feat: add design tokens, self-hosted fonts, SEO head, JSON-LD and base layout"`

---

### Task 7: Site shell and shared components

**Files:**
- Create: `src/components/{Header,MobileMenu,Footer,DevBanner,Breadcrumbs,Button,Card,EmergencyNote,StatusBadge,Text,Dialog,CtaBand,PriceNote}.astro`, `src/scripts/menu.ts`, `src/scripts/dialog.ts`
- Modify: `src/layouts/BaseLayout.astro` (render Header, DevBanner, Breadcrumbs, Footer by default)
- Test: `tests/e2e/shell.spec.ts`

**Interfaces:**
- Consumes: `href`, `isPreview`, `site` (Task 3); `getSettings` (Task 4); `markPlaceholders` (Task 2).
- Produces:
  - `NAV: { label: string; path: string }[]` exported from `src/lib/nav.ts`: O nama `/o-nama/`, Usluge `/usluge/`, Programi `/programi/`, Za organizacije `/organizacije/`, Pričamo priču `/pricamo-pricu/`, Trezvene misli `/resursi/`, Knjige `/knjige/`.
  - `<Button href variant="primary|secondary|text">` (renders `<a>`); `<Card>`; `<EmergencyNote compact?>`; `<StatusBadge status>` (renders nothing for `objavljeno`, and nothing at all in production); `<Text value as?>` (renders `markPlaceholders(value)` via `set:html` in preview, plain text in production); `<Breadcrumbs items>`; `<CtaBand title text primary secondary?>`; `<PriceNote prikaz cena?>`.
  - `<Dialog id title?>` with default slot → `<dialog id class="overlay" aria-labelledby="{id}-title">` containing a close button `<button data-dialog-close aria-label="Zatvori">` and, **only when `title` is given**, `<h2 id="{id}-title">`. Without `title` no heading is rendered and the slotted content must supply the element with id `{id}-title` (the story overlay injects it). Opened by any element with `data-dialog-open="<id>"`.
  - `src/scripts/dialog.ts` exports `openDialog(el: HTMLDialogElement): void`, `closeDialog(el: HTMLDialogElement): void`, `initDialogs(root?: ParentNode): void`.

- [ ] **Step 1: Write the failing e2e test**

`tests/e2e/shell.spec.ts`:
```ts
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
```
Run → FAIL.

- [ ] **Step 2: Implement components**

Port markup and inline styles from the artboards into scoped `<style>` blocks using tokens:
- **Markup contract the tests rely on:** exactly one `<nav aria-label="Glavna navigacija">` in the document, containing only the seven `NAV` links (the same element serves desktop and mobile through CSS); the "Zakažite razgovor" CTA appears exactly once inside `<header>` and, like the `tel:`/`mailto:` links, sits outside `<nav>`.
- **Header** — from the header of `Home.dc.html`: logo + wordmark linking to `href('/')`, `<nav aria-label="Glavna navigacija">` rendering `NAV`, primary button "Zakažite razgovor". Add `aria-current="page"` to the item for which `Astro.url.pathname.startsWith(href(item.path))` (the pathname includes the base).
- **MobileMenu** — from `HomeMobile.dc.html`: `<button class="menu-toggle" aria-expanded="false" aria-controls="glavni-meni">Meni</button>`; panel under the header containing the nav, the CTA and "Pozovite" (`tel:`) / "Pošaljite e-mail" (`mailto:`) links built from settings (render those two only when the value has no `[`). **Progressive enhancement:** the nav is visible by default; an inline `<script is:inline>document.documentElement.classList.add('js')</script>` in `<head>` enables the collapsed state via `.js .menu-panel:not([data-open]) { display: none }` below 900px. `src/scripts/menu.ts` toggles `data-open` and `aria-expanded`, closes on Escape and on link click.
- **Footer** — the full footer of `Home.dc.html` on every page: description paragraph, link columns (O nama, Usluge i programi → `/usluge/`, Za organizacije, Trezvene misli, Česta pitanja → `/cesta-pitanja/`), legal links, contact lines from settings through `<Text>`, copyright line, "Centar nije hitna služba."
- **DevBanner** — rendered only when `isPreview`: a slim bar "Dev pregled · sadržaj i podaci u uglastim zagradama još nisu konačni".
- **EmergencyNote** — the "Centar nije hitna služba" block from `Brand.dc.html`/`Home.dc.html`, text built with `settings.hitnaSluzba`, icon + text (never colour alone).
- **Button, Card, CtaBand, Breadcrumbs, StatusBadge, PriceNote** — from the component section of `Brand.dc.html`; buttons `min-height: var(--dodir)`. `PriceNote` renders `priceLabel(...)` or nothing.
- **Dialog** + `dialog.ts`:
```ts
export function openDialog(el: HTMLDialogElement): void {
  if (!el.open) el.showModal();
}
export function closeDialog(el: HTMLDialogElement): void {
  if (el.open) el.close();
}
export function initDialogs(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-dialog-open]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      const target = document.getElementById(trigger.dataset.dialogOpen!);
      if (target instanceof HTMLDialogElement) { e.preventDefault(); openDialog(target); }
    });
  });
  document.querySelectorAll<HTMLDialogElement>('dialog.overlay').forEach((dlg) => {
    if (dlg.dataset.bound) return;
    dlg.dataset.bound = '1';
    dlg.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === dlg || t.closest('[data-dialog-close]')) closeDialog(dlg); // backdrop click targets the dialog itself
    });
  });
}
initDialogs();
```
  CSS: `dialog.overlay { max-width: 780px; width: calc(100% - 32px); border: 0; border-radius: var(--radius-l); padding: 0 }`, inner wrapper holds the padding so a click on padding is not a backdrop click; `dialog.overlay::backdrop { background: rgb(0 0 0 / 0.62) }`; `html:has(dialog[open]) { overflow: hidden }`; below 700px `width: 100%; max-width: none; height: 100dvh; max-height: none; border-radius: 0; margin: 0`; open animation 160ms opacity. Close button 44×44 top right. Native `showModal()` provides focus trapping, Escape and focus return.

- [ ] **Step 3: Wire into BaseLayout** — render `DevBanner`, `Header`, `Breadcrumbs` (when `breadcrumbs` given), `Footer` by default; include `<script>import '../scripts/menu.ts'; import '../scripts/dialog.ts';</script>`.

- [ ] **Step 4: Run** — `npm run check && npm run e2e` → pass on desktop and mobile projects.

- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: add site shell, navigation, footer and shared components"`

---

### Task 8: Home page

**Files:**
- Modify: `src/pages/index.astro`, `tests/e2e/smoke.spec.ts` (remove the `h1` text assertion; keep the URL and `lang` assertions)
- Create: `src/components/ArticleCard.astro`
- Test: `tests/e2e/home.spec.ts`

**Interfaces:**
- Consumes: components (Task 7), `getVisible`, `getSettings` (Task 4), images (Task 6).
- Produces: `<ArticleCard entry>` — category label as plain text (**not a link**, so topic chips stay the only links named after a category), title link to `/resursi/<slug>/`, excerpt, author · date line (through `<Text>`), image with `slikaAlt`.

Source: `design-source/project/Home.dc.html` (desktop) and `HomeMobile.dc.html` (mobile layout). Sections in order: hero (use the default `heroLine`; two buttons: "Zakažite razgovor" → `/kontakt/`, "Pogledajte programe" → `/programi/`; the non-health note; slogan) · founder block ("Pročitajte biografiju →" → `/dr-dragan-vukadinovic/`) · "Kome pomažemo" six cards → `/usluge/porodice/`, `/usluge/mladi/`, `/usluge/posle-rehabilitacije/`, `/organizacije/kompanije/`, `/organizacije/skole-i-nvo/`, `/organizacije/advokati/` · three programs (from `programi` collection: `trezvena-kuca`, `cist-izbor`, `put-stabilnosti`) → `/programi/<slug>/` · "Zašto Trezvenoumlje" · Pričamo priču teaser ("Čitajte priče" → `/pricamo-pricu/price/`, "O knjizi" → `/pricamo-pricu/`) · three latest articles (`porodica`, `mladi`, `oporavak` entries; "Svi resursi →" → `/resursi/`) · closing CTA ("Zakažite razgovor" → `/kontakt/`, "Postavite pitanje" → `/cesta-pitanja/`) · EmergencyNote.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from '@playwright/test';

test('home shows the main sections with working destinations', async ({ page }) => {
  await page.goto('');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByText('Stručno znanje i ljudska podrška za prevenciju zavisnosti, porodicu i zdravije izbore.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Podrška pre nego što problem postane kriza' })).toBeVisible();
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'Pogledajte programe' })).toHaveAttribute('href', '/trezvenoumlje/programi/');
  await expect(main.getByRole('link', { name: /Pročitajte biografiju/ })).toHaveAttribute('href', '/trezvenoumlje/dr-dragan-vukadinovic/');
  await expect(main.getByRole('heading', { name: 'Kako razgovarati sa mladima o alkoholu, drogama i kocki' })).toBeVisible();
  await expect(main.getByText('RSD')).toHaveCount(0);
});

test('home has no horizontal scroll on mobile', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
```
Run → FAIL.

- [ ] **Step 2: Implement the page** per the section list. Images through Astro's `<Image>` with explicit `alt` (founder: "dr Dragan Vukadinović"; illustrations: `slikaAlt`). Hero image `loading="eager"`, others lazy.

- [ ] **Step 3: Run** — `npm run check && npx playwright test tests/e2e/home.spec.ts` → pass. Then compare visually against the artboard: `npx playwright screenshot --viewport-size=1440,900 --full-page http://localhost:4399/trezvenoumlje/ test-results/home.png` and fix any section order, spacing or colour that differs from `Home.dc.html`.

- [ ] **Step 4: Commit** — `git add -A && git commit -m "feat: add home page"`

---

### Task 9: O nama and founder pages

**Files:**
- Create: `src/pages/o-nama.astro`, `src/pages/dr-dragan-vukadinovic.astro`
- Test: `tests/e2e/about.spec.ts`

**Interfaces:**
- Consumes: `Dialog`, `initDialogs` (Task 7); `tim` collection; `person()` JSON-LD (Task 6).

Source: `design-source/project/Founder.dc.html`.
- `/o-nama/`: breadcrumb, h1 "Iskustvo iz adiktologije, dostupno pre nego što problem postane kriza", intro, Misija, Vizija u fazama (4), Vrednosti (8), Granice našeg rada (6), a short founder block (photo, name, the three credential lines, link "Cela biografija →" → `/dr-dragan-vukadinovic/`), Tim. Each team card is a `<button data-dialog-open="tim-<slug>">` showing photo, name, role, short text, "Više o ulozi →"; one `<Dialog id="tim-<slug>">` per member with bio, "U centru radi na" task list, note, and for the founder the link "Cela biografija →". Keep `id="osnivac"` on the founder block (existing anchors point to it).
- `/dr-dragan-vukadinovic/`: h1 "Dr Dragan Vukadinović", the four biography paragraphs and the pull-quote, "Profesionalni put" timeline (5 rows), links "Knjige i publikacije" → `/knjige/`, "Medijski nastupi" → `/resursi/#mediji`. JSON-LD `person(site)`. `seo.title`: "Dr Dragan Vukadinović – psihijatar, subspecijalista za bolesti zavisnosti". `seo.type`: `website`.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from '@playwright/test';

test('team overlay opens, traps focus, closes on Escape and returns focus', async ({ page }) => {
  await page.goto('o-nama/');
  const card = page.getByRole('button', { name: /dr Dragan Vukadinović/ });
  await card.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('U centru radi na');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(card).toBeFocused();
});

test('team overlay closes on backdrop click', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'overlay is full-screen on mobile; no backdrop');
  await page.goto('o-nama/');
  await page.getByRole('button', { name: /dr Dragan Vukadinović/ }).click();
  await page.mouse.click(5, 5);
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('founder page has Person structured data and a single h1', async ({ page }) => {
  await page.goto('dr-dragan-vukadinovic/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dr Dragan Vukadinović');
  const all = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(all.map((t) => JSON.parse(t)['@type'])).toContain('Person');
});
```
Run → FAIL.

- [ ] **Step 2: Implement both pages.**
- [ ] **Step 3: Run** — `npm run check && npx playwright test tests/e2e/about.spec.ts` → pass.
- [ ] **Step 4: Commit** — `git add -A && git commit -m "feat: add about and founder pages with team overlay"`

---

### Task 10: Usluge, audience landing pages and FAQ

**Files:**
- Create: `src/components/FaqBlock.astro`, `src/pages/usluge/index.astro`, `src/pages/usluge/[grupa].astro`, `src/pages/cesta-pitanja.astro`
- Test: `tests/e2e/services-faq.spec.ts`

**Interfaces:**
- Consumes: `usluge`, `programi`, `ciljneGrupe`, `clanci`, `pitanja` collections; `faqPage()`; `ArticleCard` (Task 8); `PriceNote`, `CtaBand`, `EmergencyNote` (Task 7).
- Produces: `<FaqBlock questions category heading?>` — `questions` is the array the page already fetched with `getFaq(category)`; renders them as `<details id={q.id}><summary>…</summary><p>…</p></details>` plus a link "Sva česta pitanja →" to `/cesta-pitanja/#<category>`; renders nothing when `questions` is empty. Add `getFaq(category)` to `src/lib/content.ts` (visible questions of one category sorted by `redosled`). **Each page emits exactly one `FAQPage` object** built from all questions it shows: `faqPage([...a, ...b])`. Change `faqPage` (Task 6) to return `null` for an empty list so pages can pass it unconditionally. Every `getStaticPaths` in Tasks 10–15 uses `getVisible(...)`, never `getCollection` directly.

Source: `design-source/project/Services.dc.html`.
- `/usluge/`: breadcrumb, h1 "Usluge za pojedince i porodice", intro, the non-treatment note, three links to the audience pages (cards from Home "Kome pomažemo", first three), list of 7 services each with `id={slug}`, name, meta, description, `PriceNote`, link "Zakažite razgovor →" → `/kontakt/`; the line "Informacije o ceni dobijate pri dogovoru termina." in `<p data-cena-napomena>` when every price is hidden; link band to `/programi/`; `FaqBlock` for `opste` and `FaqBlock` for `privatnost` (one combined `faqPage`); EmergencyNote.
- `/usluge/[grupa]/` (`getStaticPaths` over `ciljneGrupe`): breadcrumb (Početna / Usluge / naziv), h1 = `naziv`, `uvod`, services whose `ciljneGrupe` include the slug, programs whose `ciljneGrupe` include the slug, up to three articles whose `kategorija` is in `kategorijeClanaka`, `FaqBlock category={kategorijaPitanja}`, `CtaBand`, EmergencyNote. `seo.description` = `uvod`. For `mladi` add the line "Upit šalje roditelj ili staratelj." (derived from the contact form option "Mladi (upit šalje roditelj ili staratelj)").
- `/cesta-pitanja/`: h1 "Česta pitanja", one `<section id={category}>` per category in `KATEGORIJE_PITANJA` order with `<h2>` from `NAZIVI_KATEGORIJA_PITANJA`, all visible questions; JSON-LD `faqPage(allVisible)`; CtaBand.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from '@playwright/test';

test('services page lists 7 services without any price', async ({ page }) => {
  await page.goto('usluge/');
  await expect(page.locator('[data-usluga]')).toHaveCount(7);
  await expect(page.getByRole('main').getByText('RSD')).toHaveCount(0);
  await expect(page.locator('[data-cena-napomena]')).toHaveText('Informacije o ceni dobijate pri dogovoru termina.');
});

test('FAQ opens in place and the page carries matching FAQPage data', async ({ page }) => {
  await page.goto('usluge/');
  const q = page.locator('details', { hasText: 'Da li je razgovor lečenje?' });
  await expect(q.locator('p')).toBeHidden();
  await q.locator('summary').click();
  await expect(q.locator('p')).toBeVisible();
  const lds = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  const faq = lds.find((l) => l['@type'] === 'FAQPage');
  expect(faq.mainEntity.length).toBe(await page.locator('main details').count());
});

test('each audience page exists with its own h1 and links back into the site', async ({ page }) => {
  for (const [slug, h1] of [['porodice', 'Roditelji i porodice'], ['mladi', 'Mladi i adolescenti'], ['posle-rehabilitacije', 'Posle rehabilitacije']] as const) {
    await page.goto(`usluge/${slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
    await expect(page.getByRole('main').getByRole('link', { name: /Zakažite razgovor/ }).first()).toBeVisible();
  }
});

test('FAQ hub groups questions by category with anchors', async ({ page }) => {
  await page.goto('cesta-pitanja/#privatnost');
  await expect(page.locator('section#privatnost h2')).toHaveText('Privatnost i poverljivost');
  await expect(page.locator('main details')).toHaveCount(19); // preview shows drafts too
  await expect(page.locator('details#da-li-su-razgovori-poverljivi')).toBeVisible();
});
```
Add `data-usluga` to each service element. Run → FAIL.

- [ ] **Step 2: Implement** `getFaq`, `FaqBlock`, the three pages. Draft questions show `<StatusBadge>`.
- [ ] **Step 3: Run** — `npm run check && npx playwright test tests/e2e/services-faq.spec.ts` → pass.
- [ ] **Step 4: Commit** — `git add -A && git commit -m "feat: add services, audience landing pages and FAQ hub"`

---

### Task 11: Programi

**Files:**
- Create: `src/pages/programi/index.astro`, `src/pages/programi/[slug].astro`
- Test: `tests/e2e/programs.spec.ts`

**Interfaces:** Consumes `programi`, `FaqBlock`, `getFaq`, `PriceNote`, `StatusBadge`, `CtaBand`.

Source: the "Programi" section of `Services.dc.html`.
- `/programi/`: h1 "Šest programa, jedna logika: razumevanje pre promene", six cards sorted by `redosled` (audience label, "Sadržaj u izradi" badge when `uIzradi`, name, description, "Format" row, `PriceNote`, link "Pogledajte program →" → `/programi/<slug>/`).
- `/programi/[slug]/`: breadcrumb, audience as `.nadnaslov`, h1 = `naziv`, description, Format, the "Sadržaj u izradi" badge when `uIzradi`, `FaqBlock category={kategorijaPitanja}`, `CtaBand`, EmergencyNote. `seo.noindex = uIzradi` (thin until content arrives). Old anchors: add `id={slug}` on each list card so `/programi/#trezvena-kuca` works.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from '@playwright/test';

test('program list shows six programs and marks those in preparation', async ({ page }) => {
  await page.goto('programi/');
  await expect(page.locator('[data-program]')).toHaveCount(6);
  await expect(page.locator('[data-program]', { hasText: 'Trezvena kuća' })).toContainText('Sadržaj u izradi');
  await expect(page.locator('[data-program]', { hasText: 'Mentalna higijena 360°' })).not.toContainText('Sadržaj u izradi');
  await expect(page.getByRole('main').getByText('RSD')).toHaveCount(0);
});

test('program detail page renders and is reachable from the list', async ({ page }) => {
  await page.goto('programi/');
  await page.locator('[data-program]', { hasText: 'Čist izbor' }).getByRole('link', { name: /Pogledajte program/ }).click();
  await expect(page).toHaveURL(/\/programi\/cist-izbor\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Čist izbor');
});
```
Run → FAIL.

- [ ] **Step 2: Implement.** — [ ] **Step 3: Run** `npm run check && npx playwright test tests/e2e/programs.spec.ts` → pass. — [ ] **Step 4: Commit** `git commit -am "feat: add program list and detail pages"` (after `git add -A`).

---

### Task 12: Za organizacije

**Files:**
- Create: `src/pages/organizacije/index.astro`, `src/pages/organizacije/[segment].astro`
- Test: `tests/e2e/organizations.spec.ts`

**Interfaces:** Consumes `b2b`, `FaqBlock`, `getFaq`, `CtaBand`, `StatusBadge`, images `clanak-radno-mesto.webp`, `clanak-zavisnosti.webp`.

Source: `design-source/project/Organizations.dc.html`.
- `/organizacije/`: h1 "Prevencija, edukacija i jasni protokoli za vaš tim", intro, three segment cards linking to the segment pages, a short summary of each segment (`naslov` + `uvod`), CTA "Zatražite ponudu za vašu organizaciju" with button "Za organizacije: pošaljite upit" → `/kontakt/`, `FaqBlock category="organizacije"`.
- `/organizacije/[segment]/`: h1 = `naslov`, `uvod`; `kompanije`: numbered module list (module with `status: "nacrt"` shows its "čeka pravnu definiciju" label and is omitted entirely in production via `isVisible`); `advokati`: `stavke` + the "Šta ova usluga nije" box + `nije.napomena`; `skole-i-nvo`: `stavke`; then `FaqBlock`, the CTA band. Section ids `kompanije`, `advokati`, `skole` stay on the overview cards.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from '@playwright/test';

test('overview links to the three segment pages', async ({ page }) => {
  await page.goto('organizacije/');
  for (const slug of ['kompanije', 'advokati', 'skole-i-nvo'])
    await expect(page.getByRole('main').locator(`a[href="/trezvenoumlje/organizacije/${slug}/"]`).first()).toBeVisible();
});

test('lawyers page states clearly what the service is not', async ({ page }) => {
  await page.goto('organizacije/advokati/');
  await expect(page.getByRole('heading', { name: 'Šta ova usluga nije' })).toBeVisible();
  for (const t of ['sudskog veštačenja', 'sudsko-psihijatrijskog nalaza', 'procene uračunljivosti', 'medicinskog mišljenja za sud'])
    await expect(page.getByText(t, { exact: true })).toBeVisible();
});

test('companies page lists the modules', async ({ page }) => {
  await page.goto('organizacije/kompanije/');
  await expect(page.locator('[data-modul]')).toHaveCount(6); // preview includes the draft module
});
```
Run → FAIL.

- [ ] **Step 2: Implement.** — [ ] **Step 3: Run** → pass. — [ ] **Step 4: Commit** `feat: add organisations overview and segment pages`.

---

### Task 13: Trezvene misli (articles, topics, guides, media, RSS)

**Files:**
- Create: `src/pages/resursi/index.astro`, `src/pages/resursi/tema/[kategorija].astro`, `src/pages/resursi/[slug].astro`, `src/pages/resursi/rss.xml.ts`, `src/components/VideoCard.astro`, `src/scripts/filter.ts`, `src/scripts/video.ts`
- Test: `tests/e2e/resources.spec.ts`

**Interfaces:**
- Consumes: `clanci`, `mediji`, `ArticleCard`, `Dialog`, `article()`, `videoObject()`, `KATEGORIJE_CLANAKA`, `NAZIVI_KATEGORIJA`.
- Produces: `src/scripts/filter.ts` — generic in-place filter: container `[data-filter-root]`, chips `a[data-filter-value]` (value `""` = all), items `[data-filter-item="<value>"]`, empty-state element `[data-filter-empty]`. On chip click: `preventDefault`, toggle `hidden` on items, set `aria-current="true"` on the active chip, set `data-filter-active` on the root when the value is non-empty and remove it otherwise, `history.replaceState(null, '', chip.href)`. Reused in Task 15.

Source: `design-source/project/Resources.dc.html`.
- `/resursi/`: h1 "Trezvene misli", intro, topic chips ("Sve" → `/resursi/`, then one per category → `/resursi/tema/<kategorija>/`), all visible articles as `ArticleCard` with `data-filter-item={kategorija}`, empty state "U ovoj kategoriji još nema objavljenih tekstova.", "Vodiči za preuzimanje" (three titles; no PDF exists yet, so render each as a non-link card with a `<StatusBadge status="nacrt">` — do not render dead links), section `id="mediji"` "Medijski nastupi" with `VideoCard`s and the 2020 initiative note. Books are **not** on this page (they live at `/knjige/`); add a link "Knjige i publikacije →".
- `/resursi/tema/[kategorija]/`: same layout pre-filtered on the server, h1 "Trezvene misli: <naziv kategorije>", same chips with the current one marked; generated for all 7 categories even when empty (shows the empty state). `seo.noindex` when the category has no visible article.
- `/resursi/[slug]/`: breadcrumb, category link, h1, author line, "Stručni pregled: <recenzent>" when present, dates ("Objavljeno", "Poslednja revizija") when present, image, rendered Markdown body, related articles of the same category, CtaBand, EmergencyNote. JSON-LD `article(...)`, `seo.type: 'article'`, `seo.noindex` when `status !== 'objavljeno'`.
- `VideoCard` + `video.ts`: a button with the title and "Video se učitava tek na klik (YouTube, režim privatnosti)."; when the entry has `youtubeId`, click opens a `Dialog` and only then inserts `<iframe src="https://www.youtube-nocookie.com/embed/<id>?autoplay=1" title=… allow="autoplay; encrypted-media" allowfullscreen>`; closing the dialog removes the iframe. Without `youtubeId` the card is not a button. (Both seed entries lack `youtubeId`, so there is no e2e for the click path yet; add one when the first real video is entered.)
- `rss.xml.ts`: `@astrojs/rss` feed of visible articles with `pubDate` only when `datum` exists; item links absolute and base-aware.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from '@playwright/test';

test('topic chip filters in place and updates the address', async ({ page }) => {
  await page.goto('resursi/');
  await expect(page.locator('[data-filter-item]:visible')).toHaveCount(6);
  await page.getByRole('link', { name: 'Porodica', exact: true }).click();
  await expect(page).toHaveURL(/\/resursi\/tema\/porodica\/$/);
  await expect(page.locator('[data-filter-item]:visible')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Kako porodica prepoznaje problem' })).toBeVisible();
});

test('empty topic shows the empty state instead of a blank page', async ({ page }) => {
  await page.goto('resursi/tema/pravni-sektor/');
  await expect(page.getByText('U ovoj kategoriji još nema objavljenih tekstova.')).toBeVisible();
});

test('topic pages work without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4399/trezvenoumlje/resursi/');
  await page.getByRole('link', { name: 'Mladi', exact: true }).click();
  await expect(page).toHaveURL(/\/resursi\/tema\/mladi\/$/);
  await expect(page.getByRole('heading', { name: /Kako razgovarati sa mladima/ })).toBeVisible();
  await ctx.close();
});

test('article page has Article data, one h1 and no dead guide links', async ({ page }) => {
  await page.goto('resursi/kako-porodica-prepoznaje-problem/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kako porodica prepoznaje problem');
  const types = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t)['@type']);
  expect(types).toContain('Article');
  await page.goto('resursi/');
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
});

test('RSS feed is served', async ({ request }) => {
  const res = await request.get('resursi/rss.xml');
  expect(res.ok()).toBe(true);
  expect(await res.text()).toContain('<rss');
});
```
Run → FAIL.

- [ ] **Step 2: Implement.** — [ ] **Step 3: Run** `npm run check && npx playwright test tests/e2e/resources.spec.ts` → pass. — [ ] **Step 4: Commit** `feat: add articles, topic pages, media section and RSS`.

---

### Task 14: Knjige

**Files:**
- Create: `src/pages/knjige/index.astro`, `src/pages/knjige/[slug].astro`
- Test: `tests/e2e/books.spec.ts`

**Interfaces:** Consumes `knjige`, `Dialog`, `book()`, `StatusBadge`, `Text`.

Source: the "Knjige i publikacije" section and the "Kako do knjige" overlay of `Resources.dc.html`.
- `/knjige/`: h1 "Knjige dr Dragana Vukadinovića", cards sorted by `redosled`. The Pričamo priču card links to `spoljnaStranica` ("Pogledajte knjigu →"). Other books: cover, title, "izdavač · godina · ISBN" line through `<Text>`, button "Kako do knjige →" opening a per-book `Dialog` (Naslov, Izdavač, ISBN, Gde se nabavlja, description, button "Pošaljite upit" → `/kontakt/`).
- `/knjige/[slug]/`: generated only for entries with `status === 'objavljeno'` and no `spoljnaStranica`. Today that is zero pages — `getStaticPaths` returning `[]` must build without error. Layout: cover, h1, bibliographic data, description, "Kako do knjige", JSON-LD `book()`. When such a page exists the list card title links to it.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from '@playwright/test';

test('book list shows Pričamo priču first and opens the how-to-get overlay for others', async ({ page }) => {
  await page.goto('knjige/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Knjige dr Dragana Vukadinovića');
  await expect(page.getByRole('link', { name: /Pogledajte knjigu/ })).toHaveAttribute('href', '/trezvenoumlje/pricamo-pricu/');
  await page.getByRole('button', { name: /Kako do knjige/ }).first().click();
  const dlg = page.getByRole('dialog');
  await expect(dlg).toContainText('Gde se nabavlja');
  await expect(dlg.getByRole('link', { name: 'Pošaljite upit' })).toHaveAttribute('href', '/trezvenoumlje/kontakt/');
});
```
Run → FAIL.

- [ ] **Step 2: Implement.** — [ ] **Step 3: Run** → pass. — [ ] **Step 4: Commit** `feat: add books list with how-to-get overlay`.

---

### Task 15: Pričamo priču (book page, library, story pages, overlay)

**Files:**
- Create: `src/pages/pricamo-pricu/index.astro`, `src/pages/pricamo-pricu/price.astro`, `src/pages/pricamo-pricu/[slug].astro`, `src/components/StoryCard.astro`, `src/components/StoryArticle.astro`, `src/scripts/story-overlay.ts`
- Test: `tests/e2e/stories.spec.ts`

**Interfaces:**
- Consumes: `price`, `nedelje`, `Dialog`/`dialog.ts`, `filter.ts` (Task 13), `href`, `book()`.
- Produces:
  - `<StoryArticle story week prev next>` → `<article data-story data-title="{naslov} – Pričamo priču – Trezvenoumlje">` with header (`NN / 50 · tema · dan`), subtitle question, h1/h2 title (prop `headingLevel: 1 | 2`), source, image, paragraphs, "Pitanja za razmišljanje" (ordered list, each `<li data-question-id={id}>`), "Poruka za dan", "Mali zadatak", quote, and nav links `<a data-story-nav="prev">` / `<a data-story-nav="next">` to neighbouring story pages (omitted at 1 and 50).
  - `<StoryCard story>` → `<a class="story-card" data-story-link href="/pricamo-pricu/<slug>/">`.

Sources: `Book.dc.html`, `Stories.dc.html`, `StoryMobile.dc.html`.
- `/pricamo-pricu/`: everything in `Book.dc.html` in order; "Čitajte priče" / "Sve priče →" / "Biblioteka priča →" → `/pricamo-pricu/price/`; "Pročitajte celu priču" → `/pricamo-pricu/okovani-slon/`; "Kako do knjige" and "Pročitajte sažetak" open Dialogs with the artboard text; "Za ustanove i NVO →" → `/kontakt/` (Dnevnik terapeuta itself is never published); the ten-week list comes from `nedelje` + `price`. JSON-LD `book()`. `FaqBlock category="pricamo-pricu"`.
- `/pricamo-pricu/price/`: h1 "Biblioteka priča", intro, quote, week chips ("Sve priče" → `#sve`, then `N. tema` → `#nedelja-N`, `data-filter-value="N"`), ten `<section id="nedelja-N" data-filter-item="N">` each with week label, theme, intro paragraphs, five `StoryCard`s and the review block ("Kraj nedelje", "Moj osvrt: <naslov>", "Pet pitanja za tihi pregled nedelje. Ništa se ne upisuje i ne čuva.", button "Otvorite osvrt →" opening `<Dialog id="osvrt-N">` with the five questions as `<li data-question-id>` and "Odgovore zapišite za sebe, na papiru. Sajt ih ne prikuplja."). The review dialogs contain **no** input, textarea or form. One `<Dialog id="story-dialog">` **without `title`** at the end of the page, containing only `<div data-story-slot></div>`.
- `/pricamo-pricu/[slug]/` (50 pages): breadcrumb, `StoryArticle headingLevel={1}`, link "← Biblioteka priča". `seo.title` = story title; `seo.description` = `clampDescription(podnaslov + ' ' + tekst[0])`; `seo.image` = story image when present; `seo.type: 'article'`.
- `story-overlay.ts` (library page only):
```ts
import { closeDialog, openDialog } from './dialog';

const dialog = document.getElementById('story-dialog') as HTMLDialogElement | null;
const slot = dialog?.querySelector<HTMLElement>('[data-story-slot]');
const libraryUrl = location.pathname;
const libraryTitle = document.title;
let overlayInHistory = false;

async function load(url: string): Promise<boolean> {
  try {
    const res = await fetch(url);
    if (!res.ok) return false;
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const article = doc.querySelector('article[data-story]');
    if (!article || !slot) return false;
    article.querySelector('h1')?.replaceWith(Object.assign(document.createElement('h2'), {
      id: 'story-dialog-title', textContent: article.querySelector('h1')?.textContent ?? '',
    }));
    slot.replaceChildren(document.importNode(article, true));
    document.title = article.getAttribute('data-title') ?? libraryTitle;
    slot.scrollTop = 0;
    return true;
  } catch { return false; }
}

async function show(url: string, mode: 'push' | 'replace'): Promise<void> {
  if (!dialog) return;
  if (!(await load(url))) { location.href = url; return; } // fall back to the real page
  if (mode === 'push' && !overlayInHistory) { history.pushState({ story: true }, '', url); overlayInHistory = true; }
  else history.replaceState({ story: true }, '', url);
  openDialog(dialog);
}

document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-story-link], #story-dialog a[data-story-nav]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  void show(a.href, a.hasAttribute('data-story-nav') ? 'replace' : 'push');
});

dialog?.addEventListener('close', () => {
  document.title = libraryTitle;
  if (overlayInHistory) { overlayInHistory = false; history.back(); }
});

window.addEventListener('popstate', () => {
  if (dialog?.open) { overlayInHistory = false; closeDialog(dialog); }
  if (location.pathname !== libraryUrl) location.reload();
});
```
  The library's `Dialog` for stories uses `aria-labelledby="story-dialog-title"` and contains `<div data-story-slot>`.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from '@playwright/test';

const LIB = /\/pricamo-pricu\/price\/(#.*)?$/;

test('story opens in an overlay with its own address', async ({ page }) => {
  await page.goto('pricamo-pricu/price/');
  await page.getByRole('link', { name: /Okovani slon/ }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole('heading', { name: 'Okovani slon' })).toBeVisible();
  await expect(page).toHaveURL(/\/pricamo-pricu\/okovani-slon\/$/);
  await expect(page).toHaveTitle(/Okovani slon/);
});

test('next/next then one Back closes the overlay and restores the library', async ({ page }) => {
  await page.goto('pricamo-pricu/price/');
  await page.getByRole('link', { name: /Okovani slon/ }).click();
  const dlg = page.getByRole('dialog');
  await dlg.locator('a[data-story-nav="next"]').click();
  await expect(page).toHaveURL(/vilinsko-kolo/);
  await dlg.locator('a[data-story-nav="next"]').click();
  await expect(page).toHaveURL(/pruzi-mi-ruku/);
  await page.goBack();
  await expect(dlg).toBeHidden();
  await expect(page).toHaveURL(LIB);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Biblioteka priča');
});

test('Escape closes the overlay and restores the library address', async ({ page }) => {
  await page.goto('pricamo-pricu/price/');
  await page.getByRole('link', { name: /Okovani slon/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(LIB);
});

test('a story address opened directly is a full page with its own metadata', async ({ page }) => {
  await page.goto('pricamo-pricu/okovani-slon/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Okovani slon');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Okovani slon/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /okovani-slon/);
  await expect(page.locator('[data-question-id="p02-q1"]')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Okovani slon');
});

test('first story has no previous link and the last has no next link', async ({ page }) => {
  await page.goto('pricamo-pricu/provera-hrabrosti/');
  await expect(page.locator('a[data-story-nav="prev"]')).toHaveCount(0);
  await page.goto('pricamo-pricu/prazna-sveska/');
  await expect(page.locator('a[data-story-nav="next"]')).toHaveCount(0);
});

test('week chip filters the library; review overlay collects nothing', async ({ page }) => {
  await page.goto('pricamo-pricu/price/');
  await expect(page.locator('a[data-story-link]:visible')).toHaveCount(50);
  await page.locator('a[data-filter-value="3"]').click();
  await expect(page.locator('a[data-story-link]:visible')).toHaveCount(5);
  await page.getByRole('button', { name: /Otvorite osvrt/ }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg.locator('li')).toHaveCount(5);
  await expect(dlg.locator('input, textarea, form')).toHaveCount(0);
});

test('without JavaScript a story card is an ordinary link', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4399/trezvenoumlje/pricamo-pricu/price/');
  await page.getByRole('link', { name: /Okovani slon/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Okovani slon');
  await ctx.close();
});

test('long story title does not overflow on mobile', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('pricamo-pricu/vilinsko-kolo-kolo-iz-kog-se-ne-izlazi-bez-rana/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
```
Run → FAIL.

- [ ] **Step 2: Implement** components, the three pages and `story-overlay.ts`. In the week filter, "Sve priče" has `data-filter-value=""`. Hide week intro and review blocks while no week is selected (`[data-filter-root]:not([data-filter-active]) .week-extra { display: none }`; `filter.ts` sets `data-filter-active` on the root when a non-empty value is chosen); without JavaScript show them via `section:target .week-extra { display: block }`.
- [ ] **Step 3: Run** — `npm run check && npx playwright test tests/e2e/stories.spec.ts` → pass on both projects.
- [ ] **Step 4: Commit** — `git add -A && git commit -m "feat: add Pričamo priču book page, story library, story pages and overlay reader"`

---

### Task 16: Kontakt

**Files:**
- Create: `src/lib/contact.ts`, `src/lib/contact-transport.ts`, `src/scripts/contact-form.ts`, `src/pages/kontakt.astro`
- Test: `tests/unit/contact.test.ts`, `tests/e2e/contact.spec.ts`

**Interfaces:**
- Produces:
  - `interface ContactValues { name: string; contact: string; type: string; message: string; consent: boolean; website: string }` (`website` is the honeypot)
  - `validateContact(v: ContactValues): { ok: boolean; errors: { name?: true; contact?: true; consent?: true } }`
  - `isSpam(v: ContactValues): boolean`
  - `submitContact(v: ContactValues): Promise<{ ok: boolean }>` in `contact-transport.ts` — preview stub; the only place a real service is wired later.

- [ ] **Step 1: Failing unit tests**

```ts
import { describe, expect, test } from 'vitest';
import { isSpam, validateContact, type ContactValues } from '../../src/lib/contact';

const ok: ContactValues = { name: 'M. P.', contact: 'ime@example.rs', type: '', message: '', consent: true, website: '' };

describe('validateContact', () => {
  test('minimal valid input passes', () => { expect(validateContact(ok)).toEqual({ ok: true, errors: {} }); });
  test.each(['+381 64 123-45-67', '064/123 4567', '0641234567', 'IME.PREZIME@EXAMPLE.RS', '  ime@example.rs  '])(
    'accepts contact %s', (contact) => { expect(validateContact({ ...ok, contact }).ok).toBe(true); });
  test.each(['', '   ', 'ime@', '@example.rs', 'ime example.rs', '12345', 'abc', '+++++++'])(
    'rejects contact "%s"', (contact) => { expect(validateContact({ ...ok, contact }).errors.contact).toBe(true); });
  test('whitespace-only name fails', () => { expect(validateContact({ ...ok, name: '   ' }).errors.name).toBe(true); });
  test('consent is required', () => { expect(validateContact({ ...ok, consent: false }).errors.consent).toBe(true); });
  test('reports all errors at once', () => {
    expect(validateContact({ ...ok, name: '', contact: '', consent: false }).errors).toEqual({ name: true, contact: true, consent: true });
  });
});

test('honeypot marks spam', () => {
  expect(isSpam(ok)).toBe(false);
  expect(isSpam({ ...ok, website: 'http://x' })).toBe(true);
});
```
Run → FAIL.

- [ ] **Step 2: Implement**

`src/lib/contact.ts`:
```ts
export interface ContactValues { name: string; contact: string; type: string; message: string; consent: boolean; website: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9][0-9 /-]{5,}$/;

export function validateContact(v: ContactValues): { ok: boolean; errors: { name?: true; contact?: true; consent?: true } } {
  const errors: { name?: true; contact?: true; consent?: true } = {};
  const c = v.contact.trim();
  const digits = c.replace(/\D/g, '').length;
  if (v.name.trim().length === 0) errors.name = true;
  if (!(EMAIL.test(c) || (PHONE.test(c) && digits >= 6))) errors.contact = true;
  if (!v.consent) errors.consent = true;
  return { ok: Object.keys(errors).length === 0, errors };
}
export function isSpam(v: ContactValues): boolean { return v.website.trim().length > 0; }
```
`src/lib/contact-transport.ts`:
```ts
import type { ContactValues } from './contact';
// Dev preview: nothing leaves the browser. Replace this body when a form backend exists.
export async function submitContact(_values: ContactValues): Promise<{ ok: boolean }> {
  return { ok: true };
}
```
Run unit tests → pass.

- [ ] **Step 3: Failing e2e test**

```ts
import { expect, test } from '@playwright/test';

test('empty submit shows three errors with text, not colour alone', async ({ page }) => {
  await page.goto('kontakt/');
  await page.getByRole('button', { name: 'Pošaljite zahtev' }).click();
  await expect(page.getByText('Unesite ime ili inicijale.')).toBeVisible();
  await expect(page.getByText('Unesite ispravan broj telefona ili e-mail.')).toBeVisible();
  await expect(page.getByText('Potrebna je potvrda da ste pročitali politiku privatnosti.')).toBeVisible();
  await expect(page.getByLabel(/Ime ili inicijali/)).toHaveAttribute('aria-invalid', 'true');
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
  await expect(page.locator('[data-contact-done] img')).toHaveCount(0);
});

test('page states the dev-preview status and the emergency note', async ({ page }) => {
  await page.goto('kontakt/');
  await expect(page.getByText('Dev pregled: forma ne šalje podatke.')).toBeVisible();
  await expect(page.getByRole('main')).toContainText('Centar nije hitna služba');
});
```
Run → FAIL.

- [ ] **Step 4: Implement the page and script**

Source: `design-source/project/Contact.dc.html`. JSON-LD: add `localBusiness(site, settings)` (it is `null` until phone and address are filled). Left column: h1 "Zakažite razgovor", intro, three steps, "Molimo vas da ne šaljete" list, direct contact from settings, EmergencyNote. Right column: `<form novalidate data-contact-form>` with labelled fields exactly as the artboard (name, contact with hint "Dovoljan je jedan kanal.", select "Tip upita (nije obavezno)" with the six options, textarea with the hint, consent checkbox linking to `/politika-privatnosti/`), a visually hidden honeypot `<input name="website" tabindex="-1" autocomplete="off">` inside a wrapper with `aria-hidden="true"`, submit button, the retention note through `<Text>`. Error messages are `<p id=… hidden>` with an icon and text, linked by `aria-describedby`. Confirmation block `[data-contact-done] hidden` with `tabindex="-1"`, heading "Hvala, <span data-contact-name></span>. Zahtev je poslat.", the two paragraphs, button "Pošaljite novi upit". In preview show "Dev pregled: forma ne šalje podatke." above the form.

`contact-form.ts`: on submit `preventDefault`; ignore when already submitting; read values; if `isSpam` → show confirmation without calling transport; `validateContact`; on errors toggle `hidden` on each message and `aria-invalid` on each field, focus the first invalid field; on success `await submitContact(values)`, set the name with `textContent`, hide the form, show and focus the confirmation. "Pošaljite novi upit" resets the form and swaps back. The form has no `action` with query parameters and never puts field values in the URL.

- [ ] **Step 5: Run** — `npm run check && npm test && npx playwright test tests/e2e/contact.spec.ts` → pass.
- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat: add contact page with validated form (no network in preview)"`

---

### Task 17: Legal pages and 404

**Files:**
- Create: `src/pages/[pravno].astro`, `src/pages/404.astro`
- Test: `tests/e2e/legal.spec.ts`

**Interfaces:** Consumes `pravno` collection, `StatusBadge`.

- `[pravno].astro`: `getStaticPaths` over visible `pravno` entries → `/politika-privatnosti/`, `/kolacici/`, `/uslovi-koriscenja/`, `/priroda-usluga/`. h1 = `naslov`, `StatusBadge`, "Poslednja izmena" when `datumIzmene` exists, rendered Markdown. `seo.noindex` when `status !== 'objavljeno'`. Astro static routes (`/kontakt/` etc.) take priority over this dynamic route — confirm with the build output that no route collision warning appears.
- `404.astro`: h1 "Stranica nije pronađena", one sentence "Adresa je možda promenjena ili stranica više ne postoji.", links to Početna, Usluge, Trezvene misli, Kontakt. `seo.noindex: true`.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from '@playwright/test';

test('the four legal pages exist and are marked as drafts in preview', async ({ page }) => {
  for (const [slug, h1] of [['politika-privatnosti', 'Politika privatnosti'], ['kolacici', 'Politika kolačića'], ['uslovi-koriscenja', 'Uslovi korišćenja'], ['priroda-usluga', 'Priroda usluga']] as const) {
    await page.goto(`${slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
    await expect(page.getByRole('main').getByText('Nacrt')).toBeVisible();
  }
});

test('unknown address shows the 404 page with a way back', async ({ page }) => {
  const res = await page.goto('ne-postoji/');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stranica nije pronađena');
  await expect(page.getByRole('main').getByRole('link', { name: 'Početna' })).toHaveAttribute('href', '/trezvenoumlje/');
});
```
Run → FAIL.

- [ ] **Step 2: Implement.** — [ ] **Step 3: Run** → pass. — [ ] **Step 4: Commit** `feat: add legal pages and 404`.

---

### Task 18: Post-build checks, sitemap and robots

**Files:**
- Create: `scripts/lib/distcheck.mjs`, `src/pages/robots.txt.ts`
- Modify: `scripts/postbuild.mjs`
- Test: `tests/unit/distcheck.test.ts`

**Interfaces:**
- Produces (`scripts/lib/distcheck.mjs`):
  - `checkPage(path: string, html: string, opts: { production: boolean }): Issue[]` where `Issue = { path: string; rule: string; detail: string }`
  - `checkSite(pages: Map<string, string>, opts: { basePath: string; production: boolean; files: Set<string> }): Issue[]` — `pages` maps dist-relative file path (`kontakt/index.html`) to HTML; `files` is every dist-relative file path.
  - `buildSitemap(pages: Map<string, string>, opts: { siteUrl: string; basePath: string; production: boolean }): string`
  - Rules: `title-missing`, `title-duplicate`, `description-length` (outside 50–160), `canonical-missing`, `lang`, `h1-count` (≠ 1), `img-alt` (attribute absent), `third-party` (script/link[rel=stylesheet]/img/iframe/source/video with an absolute http(s) or `//` URL), `link-outside-base`, `link-broken`, `anchor-missing`, `dead-link` (`href="#"` or empty), `placeholder` (production only; visible text contains a bracket placeholder), `price` (text matches `/\d[\d.]*\s*RSD/`).

- [ ] **Step 1: Failing tests**

```ts
import { describe, expect, test } from 'vitest';
import { buildSitemap, checkPage, checkSite } from '../../scripts/lib/distcheck.mjs';

const page = (o: { title?: string; desc?: string; body?: string; canonical?: boolean; lang?: string; robots?: string } = {}) => `<!doctype html>
<html lang="${o.lang ?? 'sr-Latn'}"><head>${o.title === '' ? '' : `<title>${o.title ?? 'Naslov – Trezvenoumlje'}</title>`}
<meta name="description" content="${o.desc ?? 'Opis stranice koji je dovoljno dug da prođe proveru dužine opisa.'}">
<meta name="robots" content="${o.robots ?? 'index, follow'}">
${o.canonical === false ? '' : '<link rel="canonical" href="https://example.rs/x/">'}</head>
<body><main>${o.body ?? '<h1>Naslov</h1>'}</main></body></html>`;

const rules = (issues: { rule: string }[]) => issues.map((i) => i.rule).sort();

describe('checkPage', () => {
  test('a clean page has no issues', () => { expect(checkPage('x/index.html', page(), { production: true })).toEqual([]); });
  test('missing title, canonical and wrong lang', () => {
    expect(rules(checkPage('x/index.html', page({ title: '', canonical: false, lang: 'en' }), { production: false })))
      .toEqual(['canonical-missing', 'lang', 'title-missing']);
  });
  test('description length bounds', () => {
    expect(rules(checkPage('x', page({ desc: 'Kratko.' }), { production: false }))).toEqual(['description-length']);
    expect(rules(checkPage('x', page({ desc: 'a'.repeat(161) }), { production: false }))).toEqual(['description-length']);
  });
  test('h1 count, missing alt (empty alt allowed), dead link', () => {
    const body = '<h1>A</h1><h1>B</h1><img src="/a.webp"><img src="/b.webp" alt=""><a href="#">x</a>';
    expect(rules(checkPage('x', page({ body }), { production: false }))).toEqual(['dead-link', 'h1-count', 'img-alt']);
  });
  test('third-party resources are flagged, plain external links are not', () => {
    const body = '<h1>A</h1><script src="https://cdn.example.com/a.js"></script><iframe src="//youtube.com/embed/x"></iframe><a href="https://example.com">ok</a>';
    expect(rules(checkPage('x', page({ body }), { production: false }))).toEqual(['third-party', 'third-party']);
  });
  test('placeholders fail only in production', () => {
    const body = '<h1>A</h1><p>Pozovite [BROJ HITNE SLUŽBE]</p>';
    expect(checkPage('x', page({ body }), { production: false })).toEqual([]);
    expect(rules(checkPage('x', page({ body }), { production: true }))).toEqual(['placeholder']);
  });
  test('a price amount is always an error', () => {
    expect(rules(checkPage('x', page({ body: '<h1>A</h1><p>1.234 RSD</p>' }), { production: false }))).toEqual(['price']);
  });
});

describe('checkSite', () => {
  const base = '/trezvenoumlje/';
  const mk = (entries: Record<string, string>) => new Map(Object.entries(entries));
  test('resolves base-prefixed links, directories and anchors', () => {
    const pages = mk({
      'index.html': page({ title: 'Home', body: '<h1>A</h1><a href="/trezvenoumlje/kontakt/">k</a><a href="/trezvenoumlje/usluge/#programi">p</a><a href="/trezvenoumlje/og.png">f</a>' }),
      'kontakt/index.html': page({ title: 'Kontakt' }),
      'usluge/index.html': page({ title: 'Usluge', body: '<h1>U</h1><section id="programi"></section>' }),
    });
    expect(checkSite(pages, { basePath: base, production: false, files: new Set([...pages.keys(), 'og.png']) })).toEqual([]);
  });
  test('flags broken link, missing anchor and link outside the base path', () => {
    const pages = mk({
      'index.html': page({ title: 'Home', body: '<h1>A</h1><a href="/trezvenoumlje/nema/">x</a><a href="/trezvenoumlje/kontakt/#nema">y</a><a href="/kontakt/">z</a>' }),
      'kontakt/index.html': page({ title: 'Kontakt' }),
    });
    expect(rules(checkSite(pages, { basePath: base, production: false, files: new Set(pages.keys()) })))
      .toEqual(['anchor-missing', 'link-broken', 'link-outside-base']);
  });
  test('duplicate titles are flagged once per extra page', () => {
    const pages = mk({ 'a/index.html': page({ title: 'Isto' }), 'b/index.html': page({ title: 'Isto' }) });
    expect(rules(checkSite(pages, { basePath: '/', production: false, files: new Set(pages.keys()) }))).toEqual(['title-duplicate']);
  });
});

describe('buildSitemap', () => {
  const pages = new Map([
    ['index.html', page()], ['kontakt/index.html', page()], ['404.html', page()],
    ['nacrt/index.html', page({ robots: 'noindex, follow' })],
  ]);
  test('production: absolute urls, excludes 404 and noindex pages', () => {
    const xml = buildSitemap(pages, { siteUrl: 'https://example.rs', basePath: '/', production: true });
    expect(xml).toContain('<loc>https://example.rs/</loc>');
    expect(xml).toContain('<loc>https://example.rs/kontakt/</loc>');
    expect(xml).not.toContain('404');
    expect(xml).not.toContain('nacrt');
  });
  test('preview: lists every page except 404, under the base path', () => {
    const xml = buildSitemap(pages, { siteUrl: 'https://x.github.io', basePath: '/trezvenoumlje/', production: false });
    expect(xml).toContain('<loc>https://x.github.io/trezvenoumlje/nacrt/</loc>');
  });
});
```
Run → FAIL.

- [ ] **Step 2: Implement `scripts/lib/distcheck.mjs`**

```js
import { parse } from 'node-html-parser';

const PLACEHOLDER = /(?<![!\]])\[[^\]\n]+\](?![(\[])/;
const PRICE = /\d[\d.]*\s*RSD/;
const ABSOLUTE = /^(https?:)?\/\//i;
const SKIP_LINK = /^(#|mailto:|tel:|https?:|\/\/)/i;

export function checkPage(path, html, { production }) {
  const root = parse(html);
  const issues = [];
  const add = (rule, detail = '') => issues.push({ path, rule, detail });

  if (!(root.querySelector('title')?.text.trim())) add('title-missing');
  const desc = root.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() ?? '';
  if (desc.length < 50 || desc.length > 160) add('description-length', String(desc.length));
  if (!root.querySelector('link[rel="canonical"]')) add('canonical-missing');
  if (root.querySelector('html')?.getAttribute('lang') !== 'sr-Latn') add('lang');
  const h1 = root.querySelectorAll('h1').length;
  if (h1 !== 1) add('h1-count', String(h1));
  for (const img of root.querySelectorAll('img')) if (img.getAttribute('alt') === undefined) add('img-alt', img.getAttribute('src') ?? '');
  for (const el of root.querySelectorAll('script[src], img[src], iframe[src], source[src], video[src], link[rel="stylesheet"]')) {
    const url = el.getAttribute('src') ?? el.getAttribute('href') ?? '';
    if (ABSOLUTE.test(url)) add('third-party', url);
  }
  for (const a of root.querySelectorAll('a')) {
    const h = a.getAttribute('href');
    if (h === undefined || h === '' || h === '#') add('dead-link', a.text.trim());
  }
  const body = root.querySelector('body');
  body?.querySelectorAll('script, style').forEach((n) => n.remove());
  const text = body?.text ?? '';
  if (PRICE.test(text)) add('price', text.match(PRICE)[0]);
  if (production && PLACEHOLDER.test(text)) add('placeholder', text.match(PLACEHOLDER)[0]);
  return issues;
}

function resolve(href, basePath, files) {
  const [pathPart, hash] = href.split('#');
  if (!pathPart.startsWith(basePath)) return { outside: true };
  const rel = decodeURI(pathPart.slice(basePath.length).split('?')[0]);
  const file = rel === '' || rel.endsWith('/') ? `${rel}index.html` : rel;
  return { file, exists: files.has(file), hash };
}

export function checkSite(pages, { basePath, production, files }) {
  const issues = [];
  const seenTitles = new Map();
  const ids = new Map();
  for (const [path, html] of pages) ids.set(path, new Set(parse(html).querySelectorAll('[id]').map((n) => n.getAttribute('id'))));

  for (const [path, html] of pages) {
    issues.push(...checkPage(path, html, { production }));
    const root = parse(html);
    const title = root.querySelector('title')?.text.trim();
    if (title && path !== '404.html') {
      if (seenTitles.has(title)) issues.push({ path, rule: 'title-duplicate', detail: `${title} (also ${seenTitles.get(title)})` });
      else seenTitles.set(title, path);
    }
    for (const a of root.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href');
      if (!href || SKIP_LINK.test(href)) continue;
      if (!href.startsWith('/')) { issues.push({ path, rule: 'link-broken', detail: `relative: ${href}` }); continue; }
      const r = resolve(href, basePath, files);
      if (r.outside) issues.push({ path, rule: 'link-outside-base', detail: href });
      else if (!r.exists) issues.push({ path, rule: 'link-broken', detail: href });
      else if (r.hash && ids.has(r.file) && !ids.get(r.file).has(decodeURIComponent(r.hash))) issues.push({ path, rule: 'anchor-missing', detail: href });
    }
  }
  return issues;
}

export function buildSitemap(pages, { siteUrl, basePath, production }) {
  const urls = [];
  for (const [path, html] of pages) {
    if (path === '404.html' || !path.endsWith('index.html')) continue;
    const robots = parse(html).querySelector('meta[name="robots"]')?.getAttribute('content') ?? '';
    if (production && robots.includes('noindex')) continue;
    urls.push(siteUrl.replace(/\/$/, '') + basePath + path.replace(/index\.html$/, ''));
  }
  urls.sort();
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
}
```

- [ ] **Step 3: Run unit tests** — `npx vitest run tests/unit/distcheck.test.ts` → pass.

- [ ] **Step 4: `postbuild.mjs` and `robots.txt.ts`**

`scripts/postbuild.mjs`:
```js
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { buildSitemap, checkSite } from './lib/distcheck.mjs';

const DIST = 'dist';
const production = process.env.SITE_ENV === 'production';
const siteUrl = process.env.SITE_URL ?? 'http://localhost:4321';
const trimmed = (process.env.BASE_PATH ?? '/').replace(/^\/+|\/+$/g, '');
const basePath = trimmed ? `/${trimmed}/` : '/';

const walk = (dir) => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const all = walk(DIST).map((p) => relative(DIST, p).split(sep).join('/'));
const files = new Set(all);
const pages = new Map(all.filter((f) => f.endsWith('.html')).map((f) => [f, readFileSync(join(DIST, f), 'utf8')]));

writeFileSync(join(DIST, 'sitemap.xml'), buildSitemap(pages, { siteUrl, basePath, production }));

const issues = checkSite(pages, { basePath, production, files });
if (issues.length) {
  for (const i of issues) console.error(`✗ ${i.path}  ${i.rule}  ${i.detail}`);
  console.error(`\npostbuild: ${issues.length} issue(s) in ${pages.size} pages`);
  process.exit(1);
}
console.log(`postbuild: ${pages.size} pages OK, sitemap written (${production ? 'production' : 'preview'})`);
```
`src/pages/robots.txt.ts`:
```ts
import type { APIRoute } from 'astro';
import { abs, isPreview } from '../lib/site';

export const GET: APIRoute = () =>
  new Response(isPreview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
```

- [ ] **Step 5: Run the real build and fix every reported issue**

Run: `SITE_ENV=preview SITE_URL=https://example.github.io BASE_PATH=/trezvenoumlje/ npm run build`
Expected: `postbuild: N pages OK` with N ≥ 90. Fix pages (not the checker) until it passes. Typical fixes: add a missing `alt`, give two pages distinct titles, lengthen a short description in the page's `seo` object.

Then run the production gate once to confirm it blocks: `SITE_ENV=production SITE_URL=https://example.rs BASE_PATH=/ npm run build`
Expected: exit code 1 with `placeholder` issues (unfilled data) — this is the intended production gate. Confirm `dist/` contains no page for draft entries by checking that `placeholder` issues come only from settings-driven text (phone, emergency number, address), not from draft articles.

- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat: add post-build SEO, link and privacy checks, sitemap and robots"`

---

### Task 19: Accessibility and privacy sweep

**Files:**
- Create: `tests/e2e/a11y.spec.ts`, `tests/e2e/privacy.spec.ts`

**Interfaces:** Consumes all pages.

- [ ] **Step 1: Write the tests**

`tests/e2e/a11y.spec.ts`:
```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = ['', 'o-nama/', 'dr-dragan-vukadinovic/', 'usluge/', 'usluge/porodice/', 'programi/', 'programi/trezvena-kuca/',
  'organizacije/', 'organizacije/advokati/', 'resursi/', 'resursi/tema/porodica/', 'resursi/kako-porodica-prepoznaje-problem/',
  'knjige/', 'pricamo-pricu/', 'pricamo-pricu/price/', 'pricamo-pricu/okovani-slon/', 'cesta-pitanja/', 'kontakt/',
  'politika-privatnosti/', 'ne-postoji/'];

for (const path of PAGES) {
  test(`no WCAG A/AA violations: /${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}

test('open overlays are accessible too', async ({ page }) => {
  await page.goto('pricamo-pricu/price/');
  await page.getByRole('link', { name: /Okovani slon/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const results = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});

test('interactive targets are at least 44px tall on mobile', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('');
  const small = await page.evaluate(() => [...document.querySelectorAll('header a, header button, main .button, footer a')]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height < 44; })
    .map((el) => el.textContent?.trim()));
  expect(small).toEqual([]);
});
```
`tests/e2e/privacy.spec.ts`:
```ts
import { expect, test } from '@playwright/test';

const PAGES = ['', 'usluge/', 'resursi/', 'pricamo-pricu/price/', 'pricamo-pricu/okovani-slon/', 'kontakt/', 'knjige/'];

for (const path of PAGES) {
  test(`no third-party request and no cookie on load: /${path}`, async ({ page, context }) => {
    const foreign: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4399/')) foreign.push(r.url()); });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(foreign).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  });
}

test('nothing is written to browser storage', async ({ page }) => {
  await page.goto('pricamo-pricu/price/');
  await page.getByRole('link', { name: /Okovani slon/ }).click();
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});
```

- [ ] **Step 2: Run and fix** — `npm run e2e`. Fix every violation in the page or component (contrast: use `--tekst-prigusen` or darker on light backgrounds; missing accessible names; heading order; link padding for target size). Do not disable axe rules.
- [ ] **Step 3: Full verification** — `npm run verify` → astro check 0 errors, all unit and e2e tests pass.
- [ ] **Step 4: Commit** — `git add -A && git commit -m "test: add accessibility and privacy sweeps across page types"`

---

### Task 20: GitHub repository, Pages deployment and README

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md`

**Interfaces:** Consumes npm scripts (Task 1), `postbuild.mjs` (Task 18).

**Precondition (controller confirms with the user before this task):** `gh auth status` shows the user's personal GitHub account as active, not `filip-eztestprep`. Do not create the repository under any other account. Repository: `trezvenoumlje`, public.

- [ ] **Step 1: Workflow**

Use the current major version of each action (check with `gh api repos/actions/<name>/releases/latest --jq .tag_name` for `checkout`, `setup-node`, `configure-pages`, `upload-pages-artifact`, `deploy-pages`) and substitute them below.

```yaml
name: Deploy preview
on:
  push: { branches: [main] }
  workflow_dispatch:
permissions: { contents: read, pages: write, id-token: write }
concurrency: { group: pages, cancel-in-progress: true }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - id: pages
        uses: actions/configure-pages@v5
      - run: npm ci
      - run: npm run check
      - run: npm test
      - run: npx playwright install --with-deps chromium
      - run: npm run e2e
        env: { CI: 'true' }
      - run: npm run build
        env:
          SITE_ENV: preview
          SITE_URL: ${{ steps.pages.outputs.origin }}
          BASE_PATH: ${{ steps.pages.outputs.base_path }}/
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: '${{ steps.deployment.outputs.page_url }}' }
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: README** — in Serbian, short: what the site is, `npm install`, `npm run dev`, `npm run verify`, where content lives (`src/content/<kolekcija>/`), the three statuses, how the preview differs from production (table from spec §8), the three env values for moving to a domain, and the rule that prices and `design-source/` never enter the repo.

- [ ] **Step 3: Verify nothing private is tracked**

Run: `git ls-files | grep -E '^design-source/' ; git grep -nE '[0-9][0-9.]*\s*RSD' -- . ':!docs' ':!tests' ':!scripts'`
Expected: no output from either command.

- [ ] **Step 4: Create the repository, push, enable Pages**

```bash
git add -A && git commit -m "ci: deploy preview to GitHub Pages"
gh repo create trezvenoumlje --public --source=. --remote=origin      # no --push: Pages must be enabled before the first run
gh api -X POST "repos/{owner}/trezvenoumlje/pages" -f build_type=workflow
git push -u origin main
sleep 5 && gh run watch --exit-status
```
Expected: the workflow finishes green.

- [ ] **Step 5: Verify the live preview**

```bash
URL="$(gh api repos/{owner}/trezvenoumlje/pages --jq .html_url)"
curl -sS -o /dev/null -w '%{http_code}\n' "$URL"                       # 200
curl -sS "$URL" | grep -o '<meta name="robots"[^>]*>'                  # noindex, nofollow
curl -sS "${URL}robots.txt"                                            # Disallow: /
curl -sS -o /dev/null -w '%{http_code}\n' "${URL}pricamo-pricu/okovani-slon/"   # 200
```
Open the URL in a browser and click through: home → a story overlay → Back; mobile menu; contact form confirmation.

---

## Out of scope for this plan

Portal with accounts (project B), CMS admin panel, real form delivery, analytics and ad pixels, English version, online booking. See spec §2.
