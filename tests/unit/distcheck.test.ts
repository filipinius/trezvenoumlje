import { describe, expect, test } from 'vitest';
import { buildSitemap, checkPage, checkSite } from '../../scripts/lib/distcheck.mjs';

const page = (o: { title?: string; desc?: string; body?: string; canonical?: boolean; lang?: string; robots?: string; head?: string } = {}) => `<!doctype html>
<html lang="${o.lang ?? 'sr-Latn'}"><head>${o.title === '' ? '' : `<title>${o.title ?? 'Naslov – Trezvenoumlje'}</title>`}
<meta name="description" content="${o.desc ?? 'Opis stranice koji je dovoljno dug da prođe proveru dužine opisa.'}">
<meta name="robots" content="${o.robots ?? 'index, follow'}">
${o.canonical === false ? '' : '<link rel="canonical" href="https://example.rs/x/">'}${o.head ?? ''}</head>
<body><main>${o.body ?? '<h1>Naslov</h1>'}</main></body></html>`;

// A preview build marks every page noindex; the preview-mode tests use that as their clean baseline.
const previewPage = (o: Parameters<typeof page>[0] = {}) => page({ robots: 'noindex, nofollow', ...o });
const PREVIEW = { production: false };
const PRODUCTION = { production: true };

const rules = (issues: { rule: string }[]) => issues.map((i) => i.rule).sort();

describe('checkPage', () => {
  test('a clean page has no issues', () => {
    expect(checkPage('x/index.html', page(), PRODUCTION)).toEqual([]);
    expect(checkPage('x/index.html', previewPage(), PREVIEW)).toEqual([]);
  });
  test('missing title, canonical and wrong lang', () => {
    expect(rules(checkPage('x/index.html', previewPage({ title: '', canonical: false, lang: 'en' }), PREVIEW)))
      .toEqual(['canonical-missing', 'lang', 'title-missing']);
  });
  test('description length bounds', () => {
    expect(rules(checkPage('x', previewPage({ desc: 'Kratko.' }), PREVIEW))).toEqual(['description-length']);
    expect(rules(checkPage('x', previewPage({ desc: 'a'.repeat(161) }), PREVIEW))).toEqual(['description-length']);
    expect(checkPage('x', previewPage({ desc: 'a'.repeat(50) }), PREVIEW)).toEqual([]);
    expect(checkPage('x', previewPage({ desc: 'a'.repeat(160) }), PREVIEW)).toEqual([]);
  });
  test('h1 count, missing alt (empty alt allowed), dead link', () => {
    const body = '<h1>A</h1><h1>B</h1><img src="/a.webp"><img src="/b.webp" alt=""><a href="#">x</a>';
    expect(rules(checkPage('x', previewPage({ body }), PREVIEW))).toEqual(['dead-link', 'h1-count', 'img-alt']);
  });
  test('third-party resources are flagged, plain external links are not', () => {
    const body = '<h1>A</h1><script src="https://cdn.example.com/a.js"></script><iframe src="//youtube.com/embed/x"></iframe><a href="https://example.com">ok</a>';
    expect(rules(checkPage('x', previewPage({ body }), PREVIEW))).toEqual(['third-party', 'third-party']);
  });
  test('a third-party stylesheet is flagged, an absolute canonical is not', () => {
    const head = '<link rel="stylesheet" href="https://cdn.example.com/a.css">';
    expect(rules(checkPage('x', previewPage({ head }), PREVIEW))).toEqual(['third-party']);
  });
  test('inline JSON-LD and inline scripts are not third-party resources', () => {
    const head = '<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","url":"https://example.rs/"}</script>';
    const body = '<h1>A</h1><script>document.documentElement.dataset.js = "1";</script>';
    expect(checkPage('x', previewPage({ head, body }), PREVIEW)).toEqual([]);
  });
  test('placeholders fail only in production', () => {
    const body = '<h1>A</h1><p>Pozovite [BROJ HITNE SLUŽBE]</p>';
    expect(checkPage('x', previewPage({ body }), PREVIEW)).toEqual([]);
    expect(rules(checkPage('x', page({ body }), PRODUCTION))).toEqual(['placeholder']);
  });
  test('a price amount is always an error', () => {
    expect(rules(checkPage('x', previewPage({ body: '<h1>A</h1><p>1.234 RSD</p>' }), PREVIEW))).toEqual(['price']);
  });

  describe('robots-preview', () => {
    test('preview: a page without noindex is flagged', () => {
      expect(rules(checkPage('x', page({ robots: 'index, follow' }), PREVIEW))).toEqual(['robots-preview']);
      expect(rules(checkPage('x', page().replace(/<meta name="robots"[^>]*>/, ''), PREVIEW))).toEqual(['robots-preview']);
    });
    test('production: the dev banner text is flagged, noindex pages are allowed', () => {
      const body = '<h1>A</h1><div><strong>Dev pregled</strong> · sadržaj još nije konačan</div>';
      expect(rules(checkPage('x', page({ body }), PRODUCTION))).toEqual(['robots-preview']);
      expect(checkPage('x', page({ robots: 'noindex, follow' }), PRODUCTION)).toEqual([]);
    });
    test('preview: the dev banner text is allowed', () => {
      const body = '<h1>A</h1><div><strong>Dev pregled</strong></div>';
      expect(checkPage('x', previewPage({ body }), PREVIEW)).toEqual([]);
    });
  });

  describe('storage-or-tracker', () => {
    test.each([
      ['<script>window.dataLayer=[];function gtag(){dataLayer.push(arguments)}gtag("js", new Date())</script>'],
      ['<script>fbq("init", "1")</script>'],
      ['<link rel="preconnect" href="https://fonts.gstatic.com">'],
      ['<link rel="preconnect" href="https://FONTS.GOOGLEAPIS.COM">'],
      ['<link rel="dns-prefetch" href="https://www.googletagmanager.com">'],
      ['<link rel="dns-prefetch" href="https://www.google-analytics.com">'],
      ['<link rel="dns-prefetch" href="https://connect.facebook.net">'],
    ])('flags %s', (head) => {
      expect(rules(checkPage('x', previewPage({ head }), PREVIEW))).toEqual(['storage-or-tracker']);
    });
    test('reports each needle once, with the needle as the detail', () => {
      const head = '<script>gtag("a");gtag("b");fbq("c")</script>';
      expect(checkPage('x', previewPage({ head }), PREVIEW)).toEqual([
        { path: 'x', rule: 'storage-or-tracker', detail: 'gtag(' },
        { path: 'x', rule: 'storage-or-tracker', detail: 'fbq(' },
      ]);
    });
  });

  describe('medical-schema', () => {
    const ld = (obj: object) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
    test.each(['MedicalOrganization', 'MedicalClinic', 'Physician', 'MedicalBusiness'])('flags @type %s', (type) => {
      const head = ld({ '@context': 'https://schema.org', '@type': type, name: 'X' });
      expect(checkPage('x', previewPage({ head }), PREVIEW)).toEqual([{ path: 'x', rule: 'medical-schema', detail: type }]);
    });
    test('flags a nested type and a type array', () => {
      const head = ld({ '@context': 'https://schema.org', '@graph': [{ '@type': 'Person', worksFor: { '@type': ['Organization', 'MedicalClinic'] } }] });
      expect(rules(checkPage('x', previewPage({ head }), PREVIEW))).toEqual(['medical-schema']);
    });
    test('allowed types and the same words in visible text are fine', () => {
      const head = ld({ '@context': 'https://schema.org', '@type': 'Organization', name: 'X' });
      expect(checkPage('x', previewPage({ head, body: '<h1>A</h1><p>Physician</p>' }), PREVIEW)).toEqual([]);
    });
  });
});

describe('checkSite', () => {
  const base = '/trezvenoumlje/';
  const mk = (entries: Record<string, string>) => new Map(Object.entries(entries));
  test('resolves base-prefixed links, directories and anchors', () => {
    const pages = mk({
      'index.html': previewPage({ title: 'Home', body: '<h1>A</h1><a href="/trezvenoumlje/kontakt/">k</a><a href="/trezvenoumlje/usluge/#programi">p</a><a href="/trezvenoumlje/og.png">f</a>' }),
      'kontakt/index.html': previewPage({ title: 'Kontakt' }),
      'usluge/index.html': previewPage({ title: 'Usluge', body: '<h1>U</h1><section id="programi"></section>' }),
    });
    expect(checkSite(pages, { basePath: base, production: false, files: new Set([...pages.keys(), 'og.png']) })).toEqual([]);
  });
  test('flags broken link, missing anchor and link outside the base path', () => {
    const pages = mk({
      'index.html': previewPage({ title: 'Home', body: '<h1>A</h1><a href="/trezvenoumlje/nema/">x</a><a href="/trezvenoumlje/kontakt/#nema">y</a><a href="/kontakt/">z</a>' }),
      'kontakt/index.html': previewPage({ title: 'Kontakt' }),
    });
    expect(rules(checkSite(pages, { basePath: base, production: false, files: new Set(pages.keys()) })))
      .toEqual(['anchor-missing', 'link-broken', 'link-outside-base']);
  });
  test('duplicate titles are flagged once per extra page', () => {
    const pages = mk({ 'a/index.html': previewPage({ title: 'Isto' }), 'b/index.html': previewPage({ title: 'Isto' }), 'c/index.html': previewPage({ title: 'Isto' }) });
    expect(rules(checkSite(pages, { basePath: '/', production: false, files: new Set(pages.keys()) }))).toEqual(['title-duplicate', 'title-duplicate']);
  });
  test('404.html is excluded from the duplicate-title rule', () => {
    const pages = mk({ '404.html': previewPage({ title: 'Isto' }), 'a/index.html': previewPage({ title: 'Isto' }) });
    expect(checkSite(pages, { basePath: '/', production: false, files: new Set(pages.keys()) })).toEqual([]);
  });
  test('external, mailto and tel links are never checked', () => {
    const body = '<h1>A</h1><a href="https://example.com/nema/">a</a><a href="http://example.com">b</a><a href="//example.com/x">c</a><a href="mailto:a@example.com">d</a><a href="tel:+381000000">e</a>';
    const pages = mk({ 'index.html': previewPage({ body }) });
    expect(checkSite(pages, { basePath: base, production: false, files: new Set(pages.keys()) })).toEqual([]);
  });
  test('links to built assets under _astro/ and to public files resolve to files in dist', () => {
    const body = '<h1>A</h1><a href="/trezvenoumlje/_astro/x.abc123.webp">slika</a><a href="/trezvenoumlje/favicon.svg">ikona</a><a href="/trezvenoumlje/_astro/nema.webp">nema</a>';
    const pages = mk({ 'index.html': previewPage({ body }) });
    const files = new Set([...pages.keys(), '_astro/x.abc123.webp', 'favicon.svg']);
    expect(checkSite(pages, { basePath: base, production: false, files })).toEqual([
      { path: 'index.html', rule: 'link-broken', detail: '/trezvenoumlje/_astro/nema.webp' },
    ]);
  });
  test('the same links resolve when the site is served from the domain root', () => {
    const body = '<h1>A</h1><a href="/kontakt/">k</a><a href="/_astro/x.webp">s</a><a href="/">home</a>';
    const pages = mk({ 'index.html': previewPage({ title: 'Home', body }), 'kontakt/index.html': previewPage({ title: 'Kontakt' }) });
    expect(checkSite(pages, { basePath: '/', production: false, files: new Set([...pages.keys(), '_astro/x.webp']) })).toEqual([]);
  });
  test('hash-only links are checked against ids on the same page', () => {
    const body = '<h1>A</h1><a href="#sadrzaj">skip</a><a href="#nedelja-3">3</a><a href="#nema">x</a><main id="sadrzaj"><section id="nedelja-3"></section></main>';
    const pages = mk({
      'index.html': previewPage({ title: 'Home', body }),
      'drugo/index.html': previewPage({ title: 'Drugo', body: '<h1>B</h1><p id="nema"></p>' }),
    });
    expect(checkSite(pages, { basePath: base, production: false, files: new Set(pages.keys()) })).toEqual([
      { path: 'index.html', rule: 'anchor-missing', detail: '#nema' },
    ]);
  });
  test('a hash-only link with a percent-encoded id matches the decoded id', () => {
    const pages = mk({ 'index.html': previewPage({ body: '<h1>A</h1><a href="#%C5%A1ta">x</a><p id="šta"></p>' }) });
    expect(checkSite(pages, { basePath: base, production: false, files: new Set(pages.keys()) })).toEqual([]);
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
    expect(xml).not.toContain('404');
  });
});
