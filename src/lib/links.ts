import site from '../../data/site.json';
import { DEFAULT_LANGUAGE } from '../i18n';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const links = {
  discord: site.discord,
  repository: site.repository,
  organization: site.repository.replace(/\/[^/]+$/, ''),
  tickets: site.tickets,
  email: site.email,
  silencium: site.silencium,
};

export const loadstring = site.loader;

export function path(target = '') {
  return base + target;
}

/** The address of the start page without its language. */
export const HOME = 'home/';

export function pagePath(language: string, target: string) {
  return path(pageAddress(language, target));
}

/** The same address without the folder that the whole website is in. */
export function pageAddress(language: string, target: string) {
  if (language !== DEFAULT_LANGUAGE) return `${language}/${target}`;
  return target === HOME ? '' : target;
}

export function homePath(language: string) {
  return pagePath(language, HOME);
}

export function linkProps(href: string) {
  return href.startsWith('https:') ? { href, target: '_blank', rel: 'noopener noreferrer' } : { href };
}
