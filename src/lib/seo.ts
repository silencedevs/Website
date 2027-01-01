import type { Game } from './games';
import { BRAND_NAMES, SITE_NAME } from './seo-words.mjs';
import { HOME, links, pageAddress } from './links';

/** Tells search engines where a page is: the start page, then every page above it, then the page itself. */
export function breadcrumbs(site: URL, language: string, ...pages: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: SITE_NAME, path: pageAddress(language, HOME) }, ...pages].map(({ name, path }, index) => ({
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

/** The script of one game, which is something else than the game itself. */
export function gameScript(site: URL, language: string, game: Game, description: string, features: string[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `Silence ${game.name} Script`,
    description,
    url: new URL(pageAddress(language, game.page), site).href,
    inLanguage: language,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Windows, Android, iOS',
    featureList: features,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    sameAs: game.code,
    about: { '@type': 'VideoGame', name: game.name, url: game.roblox },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: site.href },
  };
}

export function questions(list: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: list.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })),
  };
}

/** Describes one page and names the picture that search engines should show next to it. */
export function webPage(site: URL, language: string, page: { address: string; title: string; description: string; picture: { path: string; width: number; height: number; alt: string } }) {
  const { path, width, height, alt } = page.picture;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.description,
    url: page.address,
    inLanguage: language,
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: site.href },
    primaryImageOfPage: { '@type': 'ImageObject', url: new URL(path, site).href, width, height, caption: alt },
  };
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
