import { DEFAULT_LANGUAGE } from '../i18n';
import site from '../../data/site.json';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const links = {
  discord: site.discord,
  repository: site.repository,
  organization: site.repository.replace(/\/[^/]+$/, ''),
  tickets: site.tickets,
};

export const loadstring = site.loader;

export function path(target = '') {
  return base + target;
}

/** The address of a page below the start page, which only has a folder in the other languages. */
export function pagePath(language: string, target: string) {
  return path(pageAddress(language, target));
}

/** The same address without the folder that the whole website is in. */
export function pageAddress(language: string, target: string) {
  return language === DEFAULT_LANGUAGE ? target : `${language}/${target}`;
}

export function homePath(language: string) {
  return path(`${language}/`);
}

export function linkProps(href: string) {
  return href.startsWith('https:') ? { href, target: '_blank', rel: 'noopener noreferrer' } : { href };
}
