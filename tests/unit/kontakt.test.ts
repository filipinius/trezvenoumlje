import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { FREE_FIRST_LEAD, FREE_FIRST_REST, FURTHER_CONVERSATIONS, STEPS, VIDEO_STEPS } from '../../src/lib/kontakt';

const ALL = [FREE_FIRST_LEAD, FREE_FIRST_REST, FURTHER_CONVERSATIONS, ...STEPS, ...VIDEO_STEPS];

test('the free first conversation is stated verbatim', () => {
  expect(`${FREE_FIRST_LEAD} ${FREE_FIRST_REST}`).toBe(
    'Prvi informativni video razgovor je bez naknade. Kada dogovorimo termin, poslaćemo vam Google Meet link na e-mail.',
  );
});

test('no placeholder, response deadline, payment step or amount in the contact page text', () => {
  for (const line of ALL) {
    expect(line, line).not.toMatch(/\[|\]/);
    expect(line, line).not.toMatch(/roku od|radnih dana/);
    expect(line, line).not.toMatch(/\d+\s*(RSD|din|€|EUR)/i);
  }
  for (const step of VIDEO_STEPS) expect(step, step).not.toMatch(/uplat|plaća/i);
  expect(FURTHER_CONVERSATIONS).toMatch(/nakon dogovora/);
});

test('the steps lead through direct contact to a Meet link, the video steps are three', () => {
  expect(STEPS.join(' ')).toMatch(/Pozovite.*Viber.*e-mail/);
  expect(STEPS.join(' ')).toMatch(/Google Meet/);
  expect(VIDEO_STEPS).toHaveLength(3);
});

test('the published Kontakt page keeps the form and its preview note behind isPreview', () => {
  const page = readFileSync('src/pages/kontakt.astro', 'utf8');
  expect(page).toMatch(/\{isPreview && \(\s*<div class="panel" data-contact>/);
  expect(page).toMatch(/\{!isPreview && \(\s*<div class="panel panel-direct">\s*<DirectContact heading \/>/);
  expect(page).not.toMatch(/rokOdgovora/);
});

test('opening hours and the response deadline are not in the settings', () => {
  const settings = JSON.parse(readFileSync('src/content/podesavanja/sajt.json', 'utf8'));
  expect(settings).not.toHaveProperty('radnoVreme');
  expect(settings).not.toHaveProperty('rokOdgovora');
});
