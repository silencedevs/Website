/** Lower case without accents, and a space for everything that is not part of a word. */
function fold(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

/** Short words allow fewer mistakes, otherwise everything would match. */
function tolerance(length: number) {
  return length < 4 ? 0 : length < 6 ? 1 : 2;
}

/** How many letters are wrong, missing, extra or swapped when `typed` is the beginning of `word`. */
function mistakes(typed: string, word: string) {
  let before: number[] = [];
  let last = Array.from({ length: word.length + 1 }, (_, column) => column);
  for (let index = 1; index <= typed.length; index++) {
    const row = [index];
    for (let column = 1; column <= word.length; column++) {
      let cost = Math.min(last[column] + 1, row[column - 1] + 1, last[column - 1] + Number(typed[index - 1] !== word[column - 1]));
      if (index > 1 && column > 1 && typed[index - 1] === word[column - 2] && typed[index - 2] === word[column - 1]) cost = Math.min(cost, before[column - 2] + 1);
      row.push(cost);
    }
    before = last;
    last = row;
  }
  return Math.min(...last);
}

/** The indexes of all entries that fit best: by name or its first letters, then by features, then with typos. */
export function search(query: string, entries: { name: string; features: string }[]) {
  const typed = fold(query).split(' ').filter(Boolean);
  if (!typed.length) return entries.map((_, index) => index);
  const whole = typed.join('');
  const prepared = entries.map(({ name, features }) => {
    const words = fold(name).split(' ');
    return { name: ` ${words.join(' ')}`, joined: words.join(''), words, short: words.map((word) => word[0]).join(''), features: ` ${fold(features)}` };
  });
  type Entry = (typeof prepared)[number];
  const steps: ((entry: Entry) => boolean)[] = [
    ({ name, joined, short }) => typed.every((word) => name.includes(` ${word}`)) || joined.startsWith(whole) || (whole.length > 1 && short.startsWith(whole)),
    ({ name, joined }) => typed.every((word) => name.includes(word)) || joined.includes(whole),
    ({ name, features }) => typed.every((word) => `${name}${features}`.includes(` ${word}`)),
    ({ words, joined }) => typed.every((word) => words.some((other) => mistakes(word, other) <= tolerance(word.length))) || mistakes(whole, joined) <= tolerance(whole.length),
  ];
  for (const fits of steps) {
    const found = prepared.flatMap((entry, index) => (fits(entry) ? [index] : []));
    if (found.length) return found;
  }
  return [];
}
