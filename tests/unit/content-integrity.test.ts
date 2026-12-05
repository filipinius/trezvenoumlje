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
  for (const dir of ['usluge', 'programi', 'ciljneGrupe', 'b2b', 'knjige', 'tim', 'mediji', 'edukacije']) {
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
test('50 stories in 10 weeks, 5 per week, unique slugs and ids', () => {
  const stories = json('price');
  const weeks = json('nedelje');
  expect(stories).toHaveLength(50);
  expect(weeks).toHaveLength(10);
  expect(new Set(stories.map((s) => s.slug)).size).toBe(50);
  expect(stories.map((s) => s.n).sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  for (let w = 1; w <= 10; w++) expect(stories.filter((s) => s.nedelja === w), `week ${w}`).toHaveLength(5);
  const ids = [...stories.flatMap((s) => [s.id, ...s.pitanja.map((q: { id: string }) => q.id)]), ...weeks.flatMap((w) => w.osvrt.pitanja.map((q: { id: string }) => q.id))];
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
test('the 2020 initiative is a published media entry with the interview from that summer', () => {
  const note = json('mediji').find((m) => m.slug === 'inicijativa-trezvenoumlje-2020');
  expect(note).toMatchObject({
    status: 'objavljeno', naslov: 'Inicijativa „Trezvenoumlje“ 2020.', medij: 'Medijski istraživački centar', datum: '19. 7. 2020.',
    youtubeId: 'XYMC0WecLk4', pocetak: 17, redosled: 5,
  });
});
test('every media still exists as a local file', () => {
  for (const m of json('mediji')) if (m.slicica) expect(statSync(join('src/assets/img', m.slicica)).isFile(), m.slicica).toBe(true);
});
test('the four books of the founder carry their publisher, year and ISBN, newest first', () => {
  const books = json('knjige').filter((b) => !b.spoljnaStranica).sort((a, b) => a.redosled - b.redosled);
  expect(books.map((b) => [b.slug, b.naslov, b.godina, b.isbn])).toEqual([
    ['opijati-skripta-za-pacijente', 'Opijati: skripta za pacijente', '2026.', '978-86-6140-220-3'],
    ['kanabis-zavisnost-i-oporavak', 'Kanabis: zavisnost i oporavak', '2025.', '978-86-6140-219-7'],
    ['trezvenoumlje-kratki-psihijatrijski-praktikum', 'Trezvenoumlje: kratki psihijatrijski praktikum, ilustrovani prikaz slučaja', '2021.', '978-86-81800-40-9'],
    ['anatomija-jedne-dusevne-bolnice', 'Anatomija jedne duševne bolnice: bolnica u Toponici', '2018.', '978-86-80406-53-4'],
  ]);
  for (const b of books) expect(b.izdavac, b.slug).toBe('Talija izdavaštvo, Niš');
  for (const b of books) expect(b.status, b.slug).toBe('objavljeno');
  // The publisher's shop: the book's own page there, or the shop itself while the book has no page yet.
  const SHOP = 'https://www.talijaizdavastvo.rs/korpa/';
  expect(books.map((b) => b.nabavkaLink)).toEqual([
    SHOP,
    `${SHOP}pocetak/494-dr-dragan-vukadinovic-kanabis-zavisnost-i-oporavak.html`,
    `${SHOP}domaca-knjizevnost/198-dragan-vukadinovic-trezvenoumlje.html`,
    `${SHOP}istorija/274-dragan-i-ana-vukadinovic-anatomija-jedne-dusevne-bolnice.html`,
  ]);
  expect(books.map((b) => b.autor)).toEqual([
    'dr Dragan Vukadinović', 'dr Dragan Vukadinović', 'dr Dragan Vukadinović', 'dr Dragan Vukadinović i Ana Vukadinović',
  ]);
});
test('the books shown at the publisher have their cover as a local file', () => {
  const covers: Record<string, string | undefined> = Object.fromEntries(json('knjige').map((b) => [b.slug, b.korica]));
  expect(covers).toEqual({
    'pricamo-pricu': undefined,
    'opijati-skripta-za-pacijente': undefined,
    'kanabis-zavisnost-i-oporavak': 'knjige/kanabis-zavisnost-i-oporavak.webp',
    'trezvenoumlje-kratki-psihijatrijski-praktikum': 'knjige/trezvenoumlje-kratki-psihijatrijski-praktikum.webp',
    'anatomija-jedne-dusevne-bolnice': 'knjige/anatomija-jedne-dusevne-bolnice.webp',
  });
  for (const file of Object.values(covers)) if (file) expect(statSync(join('src/assets/img', file)).isFile(), file).toBe(true);
});
test('every media appearance with a video has its own still', () => {
  for (const m of json('mediji')) if (m.youtubeId) expect(m.slicica, m.slug).toBe(`mediji/${m.slug}.webp`);
});
test('a book with a summary has a short description fit for search results and at least two paragraphs about it', () => {
  const described = json('knjige').filter((b) => b.oKnjizi);
  expect(described.map((b) => b.slug).sort()).toEqual(['anatomija-jedne-dusevne-bolnice', 'kanabis-zavisnost-i-oporavak']);
  for (const b of described) {
    expect(b.opis.length, b.slug).toBeGreaterThanOrEqual(50);
    expect(b.opis.length, b.slug).toBeLessThanOrEqual(160);
    expect(b.oKnjizi.length, b.slug).toBeGreaterThanOrEqual(2);
  }
});
test('the digital partner is a named person with a short, filled-in profile', () => {
  const partner = json('tim').find((m) => m.slug === 'digitalni-partner');
  expect(partner).toMatchObject({ ime: 'Filip Vukadinović', uloga: 'Digitalni partner', oblik: 'krug', status: 'objavljeno' });
  expect(JSON.stringify(partner)).not.toMatch(/\[[^\]"]+\]/);
  expect(partner.bio.length).toBeLessThanOrEqual(220);
  expect(partner.napomena).toBeUndefined();
  expect(partner.zadaci).toEqual(['Izrada i održavanje sajta', 'Društvene mreže centra']);
});
test('the settings carry the registered seat, e-mail and Facebook profile of the centre', () => {
  const settings = JSON.parse(readFileSync(join(ROOT, 'podesavanja/sajt.json'), 'utf8'));
  expect(settings).toMatchObject({
    adresa: 'Trstenička 14, Niš (Palilula), Srbija',
    email: 'edukacijatrezvenoumlje@gmail.com',
    telefon: '064 859 6212',
    viber: '+381648596212',
    facebook: 'Facebook: Edukacija Trezvenoumlje',
    facebookUrl: 'https://www.facebook.com/profile.php?id=61596610113845',
  });
  for (const value of ['Dragan Vukadinović PR Ostalo obrazovanje Edukativni centar Trezvenoumlje Niš (Palilula)', '68883415', '116084326'])
    expect(settings.poslovniPodaci).toContain(value);
});
test('the psychologist is a named, published team member with a filled-in profile', () => {
  const member = json('tim').find((m) => m.slug === 'psiholog');
  expect(member).toMatchObject({ ime: 'Ana Ristić', uloga: 'Master psiholog, stručni saradnik', status: 'objavljeno' });
  expect(JSON.stringify(member)).not.toMatch(/\[[^\]"]+\]/);
  expect(member.napomena).toBeUndefined();
});
test('the pricing FAQ answers promise a free first video conversation and name no amount', () => {
  const qs = json('pitanja');
  const cost = qs.find((q) => q.id === 'koliko-kostaju-usluge');
  const first = qs.find((q) => q.id === 'kako-izgleda-prvi-razgovor');
  for (const q of [cost, first]) {
    expect(q.status).toBe('objavljeno');
    expect(q.odgovor).toMatch(/video razgovor (je )?bez naknade/);
    expect(q.odgovor).not.toMatch(/\d/);
  }
  expect(cost.odgovor).toMatch(/kada dogovorimo termin/);
  expect(first.odgovor).toMatch(/Google Meet link na e-mail/);
});
test('the emergency number and the retention sentence are filled in, in settings and in the FAQ', () => {
  const settings = JSON.parse(readFileSync(join(ROOT, 'podesavanja/sajt.json'), 'utf8'));
  const retention = 'Upite čuvamo onoliko koliko je potrebno da odgovorimo i dogovorimo saradnju, a zatim ih brišemo.';
  expect(settings).toMatchObject({ hitnaSluzba: 'Hitnu pomoć na 194', rokCuvanja: retention });
  const qs = json('pitanja');
  const urgent = qs.find((q) => q.id === 'sta-ako-je-hitno');
  expect(urgent.status).toBe('objavljeno');
  expect(urgent.odgovor).toContain('Ako je nečiji život ili zdravlje u neposrednoj opasnosti, pozovite Hitnu pomoć na 194.');
  expect(qs.find((q) => q.id === 'ko-vidi-moj-upit').odgovor).toContain(retention);
});
test('no published program, book or corporate module carries an unfilled [PLACEHOLDER]', () => {
  for (const e of [...json('programi'), ...json('knjige'), ...json('b2b')]) {
    if (e.status !== 'objavljeno') continue;
    const shown = { ...e, moduli: (e.moduli ?? []).filter((m: { status?: string }) => (m.status ?? 'objavljeno') === 'objavljeno') };
    expect(JSON.stringify(shown), e.slug).not.toMatch(/\[[^\]"]+\]/);
  }
});
test('the founder is described as an author of professional books without a count', () => {
  const books = 'stručnih knjiga i publikacija iz oblasti psihijatrije i bolesti zavisnosti';
  const sources = ['src/pages/index.astro', 'src/pages/o-nama.astro', 'src/pages/dr-dragan-vukadinovic.astro', join(ROOT, 'tim/osnivac.json')];
  for (const f of sources) {
    const s = readFileSync(f, 'utf8');
    expect(s, f).not.toMatch(/četiri knjig|autorske knjige/i);
    expect(s, f).toContain(books);
  }
  const stats = readFileSync('src/pages/index.astro', 'utf8').match(/const STATS = \[([\s\S]*?)\];/)?.[1] ?? '';
  expect(stats.match(/\{ value:/g)).toHaveLength(4);
  expect(stats).toMatch(/knjig/);
  expect(stats).not.toMatch(/value: '\d+'[^}]*knjig/);
});
test('completed educations are published, text only, with the owner-supplied titles, places and dates', () => {
  const byslug = Object.fromEntries(json('edukacije').map((e) => [e.slug, e]));
  expect(Object.keys(byslug).sort()).toEqual(['moj-zivot-moj-izbor', 'nisi-sam-karavan-oporavka']);
  expect(byslug['nisi-sam-karavan-oporavka']).toEqual({
    naziv: 'Nisi sam – Karavan oporavka', slug: 'nisi-sam-karavan-oporavka', vrsta: 'panel', mesto: 'Niš', datum: '2026-11-18', status: 'objavljeno',
  });
  expect(byslug['moj-zivot-moj-izbor']).toEqual({
    naziv: 'Moj život – moj izbor', slug: 'moj-zivot-moj-izbor', vrsta: 'predavanje', mesto: 'Divljana', datum: '2026-11-26', status: 'objavljeno',
  });
});
