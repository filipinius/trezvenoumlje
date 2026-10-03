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
