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
