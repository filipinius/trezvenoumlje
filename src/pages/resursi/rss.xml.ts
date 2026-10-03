import rss from '@astrojs/rss';
import { getArticles } from '../../lib/content';
import { abs } from '../../lib/site';

export async function GET() {
  const articles = await getArticles();
  return rss({
    title: 'Trezvene misli – Trezvenoumlje',
    description: 'Stručni i popularno-stručni tekstovi, vodiči i video objašnjenja. Bez senzacionalizma i bez obećanja izlečenja.',
    site: abs('/resursi/'),
    customData: '<language>sr-Latn</language>',
    items: articles.map(({ data }) => ({
      title: data.naslov,
      description: data.sazetak,
      link: abs(`/resursi/${data.slug}/`),
      ...(data.datum ? { pubDate: data.datum } : {}),
    })),
  });
}
