import { BRAND_NAMES, SITE_NAME, brandKeywords, gameKeywords, keywordContent } from './seo-words.mjs';
import { games } from './games';
import { links, pageAddress } from './links';

export const keywords: string = keywordContent([
  ...brandKeywords(),
  ...games.flatMap((game) => [`${game.name} script`, ...gameKeywords(game.name, game.features).slice(0, 40)]),
]);

/** Tells search engines where a page is: the start page, then every page above it, then the page itself. */
export function breadcrumbs(site: URL, language: string, ...pages: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: SITE_NAME, path: pageAddress(language, '') }, ...pages].map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: new URL(path, site).href,
    })),
  };
}

export function itemList(site: URL, name: string, items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, url: new URL(item.path, site).href })),
  };
}

export function gameKeywordContent(name: string, features: string[]): string {
  return keywordContent([`Silence ${name} script`, ...gameKeywords(name, features), ...brandKeywords().slice(0, 40), ...features]);
}

export function structuredData(site: URL, language: string, description: string) {
  const url = site.href;
  const organization = {
    '@type': 'Organization',
    name: SITE_NAME,
    alternateName: BRAND_NAMES,
    url,
    logo: new URL('assets/silence.webp', site).href,
    sameAs: [links.repository, links.discord],
  };
  return [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, alternateName: BRAND_NAMES, url, description, inLanguage: language, publisher: organization },
    { '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: SITE_NAME, alternateName: BRAND_NAMES, description, url, codeRepository: links.repository, programmingLanguage: 'Luau', license: 'https://opensource.org/licenses/MIT', author: organization },
    { '@context': 'https://schema.org', ...organization },
  ];
}
