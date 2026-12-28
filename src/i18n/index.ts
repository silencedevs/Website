import en from './en.json';

export type Texts = typeof en;

export const DEFAULT_LANGUAGE = 'en';

const files = import.meta.glob<Texts>('./*.json', { eager: true, import: 'default' });
const texts = Object.fromEntries(Object.entries(files).map(([path, content]) => [path.slice(2, -5), content]));

export const languages = Object.keys(texts);

/** Every language with its own folder of pages. The default language has its pages at the root. */
export function translatedPaths() {
  return languages.filter((lang) => lang !== DEFAULT_LANGUAGE).map((lang) => ({ params: { lang } }));
}

export function getTexts(language: string): Texts {
  // Texts that are not translated yet stay English.
  return { ...en, ...texts[language] };
}
