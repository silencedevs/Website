import { getTexts } from '../i18n';
import { getWords } from '../i18n/words';
import type { Game } from './games';
import { links, pagePath } from './links';

interface Part { text: string; href?: string }

/** The questions about one game. An answer is split at its links. */
export function getQuestions(language: string, game: Game): { question: string; answer: Part[] }[] {
  const { questions: texts, executors } = getTexts(language);
  const word = getWords(language);
  const values: Record<string, Part> = {
    '{game}': { text: game.name },
    '{summary}': { text: word(game.summary) },
    '{features}': { text: game.features.map(word).join(', ') },
    '{link}': { text: 'Discord', href: links.discord },
    '{executors}': { text: executors.title, href: pagePath(language, 'executors/') },
  };
  const fill = (text: string) => text.split(/(\{\w+\})/).filter(Boolean).map((part) => values[part] ?? { text: part });
  return [[texts.what, texts.whatAnswer], [texts.free, texts.freeAnswer], [texts.key, texts.keyAnswer], [texts.phone, texts.phoneAnswer]].map(([question, answer]) => ({
    question: fill(question).map(({ text }) => text).join(''),
    answer: fill(answer),
  }));
}
