import { describe, expect, it } from 'vitest';
import { bookDetailSlugs, coverAlt, hasDetailPage } from '../../src/lib/knjige';

const entry = (slug: string, status: 'nacrt' | 'pregled' | 'objavljeno', spoljnaStranica?: string) => ({ data: { slug, status, spoljnaStranica } });

describe('bookDetailSlugs', () => {
  it('includes a published book without an external page', () => {
    expect(bookDetailSlugs([entry('knjiga-1', 'objavljeno')])).toEqual(['knjiga-1']);
  });
  it('excludes a published book that has its own section of the site', () => {
    expect(bookDetailSlugs([entry('pricamo-pricu', 'objavljeno', '/pricamo-pricu/')])).toEqual([]);
  });
  it('excludes drafts and books in review', () => {
    expect(bookDetailSlugs([entry('knjiga-1', 'nacrt'), entry('knjiga-2', 'pregled')])).toEqual([]);
  });
  it('keeps the order of the entries and returns nothing for no entries', () => {
    expect(bookDetailSlugs([entry('b', 'objavljeno'), entry('x', 'nacrt'), entry('a', 'objavljeno')])).toEqual(['b', 'a']);
    expect(bookDetailSlugs([])).toEqual([]);
  });
});

describe('hasDetailPage', () => {
  it('applies the same rule to one entry', () => {
    expect(hasDetailPage(entry('knjiga-1', 'objavljeno'))).toBe(true);
    expect(hasDetailPage(entry('pricamo-pricu', 'objavljeno', '/pricamo-pricu/'))).toBe(false);
    expect(hasDetailPage(entry('knjiga-1', 'nacrt'))).toBe(false);
  });
});

describe('coverAlt', () => {
  it('names the book once it has a real title', () => {
    expect(coverAlt('Pričamo priču')).toBe('Korica knjige Pričamo priču');
  });
  it('is empty while the title is a placeholder', () => {
    expect(coverAlt('[Naslov knjige 1]')).toBe('');
  });
});
