// @ts-check
import { parse } from 'node-html-parser';

/** @typedef {{ path: string; rule: string; detail: string }} Issue */

const PLACEHOLDER = /(?<![!\]])\[[^\]\n]+\](?![(\[])/;
const PRICE = /\d[\d.]*\s*RSD/;
const ABSOLUTE = /^(https?:)?\/\//i;
const SKIP_LINK = /^(mailto:|tel:|https?:|\/\/)/i;
const DEV_BANNER = 'Dev pregled';
const TRACKERS = ['googletagmanager', 'google-analytics', 'gtag(', 'fbq(', 'connect.facebook.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const MEDICAL_TYPES = ['MedicalOrganization', 'MedicalClinic', 'Physician', 'MedicalBusiness'];

/**
 * Collects every `@type` value in a JSON-LD tree.
 * @param {unknown} node
 * @param {Set<string>} found
 */
function collectTypes(node, found) {
  if (Array.isArray(node)) { for (const item of node) collectTypes(item, found); return; }
  if (node === null || typeof node !== 'object') return;
  for (const [key, value] of Object.entries(node)) {
    if (key === '@type') for (const t of Array.isArray(value) ? value : [value]) found.add(String(t));
    else collectTypes(value, found);
  }
}

/**
 * Checks that need only the page itself.
 * @param {string} path dist-relative file path, used only to label issues
 * @param {string} html
 * @param {{ production: boolean }} opts
 * @returns {Issue[]}
 */
export function checkPage(path, html, { production }) {
  const root = parse(html);
  /** @type {Issue[]} */
  const issues = [];
  /** @param {string} rule @param {string} [detail] */
  const add = (rule, detail = '') => { issues.push({ path, rule, detail }); };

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

  // Preview builds must never be indexable; production builds must never show the preview banner.
  const robots = root.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '';
  if (!production && !robots.includes('noindex')) add('robots-preview', `robots: ${robots || '(missing)'}`);
  if (production && html.includes(DEV_BANNER)) add('robots-preview', DEV_BANNER);

  const lower = html.toLowerCase();
  for (const needle of TRACKERS) if (lower.includes(needle)) add('storage-or-tracker', needle);

  /** @type {Set<string>} */
  const types = new Set();
  for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
    try { collectTypes(JSON.parse(script.textContent), types); }
    catch { for (const t of MEDICAL_TYPES) if (script.textContent.includes(t)) types.add(t); }
  }
  for (const t of MEDICAL_TYPES) if (types.has(t)) add('medical-schema', t);

  const body = root.querySelector('body');
  body?.querySelectorAll('script, style').forEach((n) => n.remove());
  const text = body?.text ?? '';
  const price = text.match(PRICE);
  if (price) add('price', price[0]);
  const placeholder = production ? text.match(PLACEHOLDER) : null;
  if (placeholder) add('placeholder', placeholder[0]);
  return issues;
}

/**
 * Maps a root-relative href to the dist file it must be served from.
 * `<base>/kontakt/` → `kontakt/index.html`; `<base>/_astro/x.webp` and public files → the file itself.
 * @param {string} href
 * @param {string} basePath
 * @param {Set<string>} files
 * @returns {{ outside: true } | { outside: false; file: string; exists: boolean; hash: string | undefined }}
 */
function resolve(href, basePath, files) {
  const [pathPart = '', hash] = href.split('#');
  if (!pathPart.startsWith(basePath)) return { outside: true };
  const rel = decodeURI(pathPart.slice(basePath.length).split('?')[0] ?? '');
  const file = rel === '' || rel.endsWith('/') ? `${rel}index.html` : rel;
  return { outside: false, file, exists: files.has(file), hash };
}

/**
 * Per-page checks plus the cross-page ones: duplicate titles, link targets and anchors.
 * @param {Map<string, string>} pages dist-relative file path → HTML
 * @param {{ basePath: string; production: boolean; files: Set<string> }} opts `files` is every dist-relative file path
 * @returns {Issue[]}
 */
export function checkSite(pages, { basePath, production, files }) {
  /** @type {Issue[]} */
  const issues = [];
  /** @type {Map<string, string>} */
  const seenTitles = new Map();
  /** @type {Map<string, Set<string | undefined>>} */
  const ids = new Map();
  for (const [path, html] of pages) ids.set(path, new Set(parse(html).querySelectorAll('[id]').map((n) => n.getAttribute('id'))));

  for (const [path, html] of pages) {
    issues.push(...checkPage(path, html, { production }));
    const root = parse(html);
    const title = root.querySelector('title')?.text.trim();
    // 404.html has no URL of its own, so its title cannot compete with another page's.
    if (title && path !== '404.html') {
      if (seenTitles.has(title)) issues.push({ path, rule: 'title-duplicate', detail: `${title} (also ${seenTitles.get(title)})` });
      else seenTitles.set(title, path);
    }
    for (const a of root.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href');
      // '' and '#' are reported as dead-link by checkPage.
      if (!href || href === '#' || SKIP_LINK.test(href)) continue;
      if (href.startsWith('#')) {
        if (!ids.get(path)?.has(decodeURIComponent(href.slice(1)))) issues.push({ path, rule: 'anchor-missing', detail: href });
        continue;
      }
      if (!href.startsWith('/')) { issues.push({ path, rule: 'link-broken', detail: `relative: ${href}` }); continue; }
      const r = resolve(href, basePath, files);
      if (r.outside) issues.push({ path, rule: 'link-outside-base', detail: href });
      else if (!r.exists) issues.push({ path, rule: 'link-broken', detail: href });
      else if (r.hash && ids.has(r.file) && !ids.get(r.file)?.has(decodeURIComponent(r.hash))) issues.push({ path, rule: 'anchor-missing', detail: href });
    }
  }
  return issues;
}

/**
 * @param {Map<string, string>} pages dist-relative file path → HTML
 * @param {{ siteUrl: string; basePath: string; production: boolean }} opts
 * @returns {string} sitemap XML; 404.html is never listed, noindex pages are left out in production
 */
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
