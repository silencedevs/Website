import en from './en.json';

export type Texts = typeof en;

export const DEFAULT_LANGUAGE = 'en';

const files = import.meta.glob<Texts>('./*.json', { eager: true, import: 'default' });
const texts = Object.fromEntries(Object.entries(files).map(([path, content]) => [path.slice(2, -5), content]));

export const languages = Object.keys(texts);

/** Every language has its own folder of pages. */
export function languagePaths() {
  return languages.map((lang) => ({ params: { lang } }));
}

export function getTexts(language: string): Texts {
  // Texts that are not translated yet stay English.
  return { ...en, ...texts[language] };
}
