// Addresses and labels shared by the "Pričamo priču" pages.
export const BOOK_PATH = '/pricamo-pricu/';
export const LIBRARY_PATH = '/pricamo-pricu/price/';
export const storyPath = (slug: string): string => `${BOOK_PATH}${slug}/`;
/** "02" for the second story. */
export const storyNumber = (n: number): string => String(n).padStart(2, '0');
