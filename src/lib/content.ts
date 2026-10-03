import { getCollection, getEntry, type CollectionKey } from 'astro:content';
import type { KATEGORIJE_PITANJA } from '../content/schemas';
import { site } from './site';
import { isVisible, type Status } from './status';

export async function getVisible<C extends CollectionKey>(collection: C) {
  const all = await getCollection(collection);
  return all.filter((e) => isVisible(((e.data as { status?: Status }).status ?? 'nacrt'), site.env));
}
export async function getSettings() {
  const entry = await getEntry('podesavanja', 'sajt');
  if (!entry) throw new Error('Nedostaje src/content/podesavanja/sajt.json');
  return entry.data;
}
/** Visible questions of one category, in editorial order. */
export async function getFaq(category: (typeof KATEGORIJE_PITANJA)[number]) {
  return (await getVisible('pitanja'))
    .filter((q) => q.data.kategorija === category)
    .sort((a, b) => a.data.redosled - b.data.redosled);
}
/** Visible articles, newest first; undated drafts last, in slug order so the build is repeatable. */
export async function getArticles() {
  return (await getVisible('clanci')).sort(
    (a, b) => (b.data.datum?.getTime() ?? 0) - (a.data.datum?.getTime() ?? 0) || a.data.slug.localeCompare(b.data.slug),
  );
}
/** Visible stories of "Pričamo priču", in book order. */
export async function getStories() {
  return (await getVisible('price')).sort((a, b) => a.data.n - b.data.n);
}
/** Visible weeks of "Pričamo priču", in order. */
export async function getWeeks() {
  return (await getVisible('nedelje')).sort((a, b) => a.data.n - b.data.n);
}
/** The three family audiences in the order of "Kome pomažemo" (Home and Usluge show the same cards). */
const FAMILY_AUDIENCES = ['porodice', 'mladi', 'posle-rehabilitacije'];
export async function getFamilyAudiences() {
  const visible = await getVisible('ciljneGrupe');
  return FAMILY_AUDIENCES.flatMap((slug) => visible.filter((g) => g.data.slug === slug));
}
