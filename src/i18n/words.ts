import { DEFAULT_LANGUAGE } from '.';

type Words = Record<string, string>;

const files = import.meta.glob<Words>('./words/*.json', { eager: true, import: 'default' });

/** Translates the texts of games, projects and executors. Texts that are not translated yet stay English. */
export function getWords(language: string) {
  const words = files[`./words/${language}.json`] ?? {};
  return (text: string) => words[text] ?? text;
}

const BLOCK = /(<(h[2-6]|li|p)\b[^>]*>)([\s\S]*?)(<\/\2>)/g;
export const CODE = /(<pre[\s\S]*?<\/pre>)/;
const ENTITIES: Words = { '&#39;': "'", '&#x27;': "'", '’': "'", '&quot;': '"', '&amp;': '&' };

/** Links and other tags inside of a sentence become <1>…</1>, so that they can move within the translation. */
function translateBlock(html: string, translate: (text: string) => string) {
  const tags: { open: string; close: string }[] = [];
  const text = html
    .replace(/<(\w+)\b[^>]*>([^<]*)<\/\1>/g, (whole, name, content) => {
      tags.push({ open: whole.slice(0, whole.indexOf('>') + 1), close: `</${name}>` });
      return `<${tags.length}>${content}</${tags.length}>`;
    })
    .replace(/&#39;|&#x27;|’|&quot;|&amp;/g, (entity) => ENTITIES[entity])
    .trim();
  const translated = translate(text);
  if (translated === text) return null;
  return translated
    .replaceAll('&', '&amp;')
    .replace(/<(\/?)(\d+)>/g, (_, close, number) => (close ? tags[number - 1].close : tags[number - 1].open));
}

/** Translates a document that was written in Markdown. If most of it has no translation, all of it stays English. */
export function translateDocument(html: string, language: string) {
  if (language === DEFAULT_LANGUAGE) return { html, isTranslated: true };
  const translate = getWords(language);
  let [found, missing] = [0, 0];
  const translated = html
    .split(CODE)
    .map((part) =>
      part.startsWith('<pre')
        ? part
        : part.replace(BLOCK, (whole, open, _name, content, close) => {
            const text = translateBlock(content, translate);
            if (text === null) missing++;
            else found++;
            return text === null ? whole : open + text + close;
          }),
    )
    .join('');
  return found >= missing ? { html: translated, isTranslated: true } : { html, isTranslated: false };
}
