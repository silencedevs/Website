/**
 * The language that the visitor chose before, or else the first one of the browser that we have.
 * Its code is copied into the pages, so it may not use anything from outside.
 */
export function visitorLanguage(languages, fallback) {
  const related = { no: 'nb', nn: 'nb', tl: 'fil' };
  const match = (code) => {
    if (/^zh-(tw|hk|mo|hant)/i.test(code)) return 'zh-tw';
    const name = code.toLowerCase().split('-')[0];
    return [related[name] ?? name].find((option) => languages.includes(option));
  };

  let chosen;
  try {
    chosen = localStorage.getItem('language');
  } catch {}
  return [chosen, ...navigator.languages].filter(Boolean).map(match).find(Boolean) ?? fallback;
}
