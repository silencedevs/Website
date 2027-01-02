/**
 * The language that the visitor chose before, or else the first one of the browser that we have.
 * With time zones, somebody whose browser only asks for the fallback gets the language that they probably speak.
 * Its code is copied into the pages, so it may not use anything from outside.
 */
export function visitorLanguage(languages, fallback, zones) {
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
  const wanted = [chosen, ...navigator.languages].filter(Boolean).map(match).find(Boolean) ?? fallback;
  if (!zones || chosen || wanted !== fallback) return wanted;

  const { locale, timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const local = Object.keys(zones).find((code) => zones[code].includes(timeZone));
  return [...navigator.languages, locale, local].filter(Boolean).map(match).find((code) => code && code !== fallback) ?? fallback;
}

const COUNTRIES = {
  ar: 'AE BH DZ EG IQ JO KW LB LY MA OM PS QA SA SD SY TN YE',
  bg: 'BG',
  bn: 'BD',
  bs: 'BA',
  cs: 'CZ',
  da: 'DK',
  de: 'DE AT CH LI',
  el: 'GR CY',
  es: 'ES MX AR BO CL CO CR CU DO EC GT HN NI PA PE PY SV UY VE',
  et: 'EE',
  fi: 'FI',
  fil: 'PH',
  fr: 'FR LU MC CI SN',
  hi: 'IN',
  hr: 'HR',
  hu: 'HU',
  id: 'ID',
  it: 'IT SM',
  ja: 'JP',
  ka: 'GE',
  kk: 'KZ',
  km: 'KH',
  ko: 'KR',
  lt: 'LT',
  lv: 'LV',
  ms: 'MY BN',
  my: 'MM',
  nb: 'NO',
  nl: 'NL BE',
  pl: 'PL',
  pt: 'PT BR',
  ro: 'RO MD',
  ru: 'RU BY',
  si: 'LK',
  sk: 'SK',
  sl: 'SI',
  sq: 'AL XK',
  sr: 'RS ME',
  sv: 'SE',
  sw: 'KE TZ',
  th: 'TH',
  tr: 'TR',
  uk: 'UA',
  vi: 'VN',
  'zh-tw': 'TW HK MO',
  zh: 'CN',
};

// Firefox and Safari use the newer names of these.
const RENAMED = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Europe/Kiev': 'Europe/Kyiv',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
};

/** The time zones of the countries where a language is the usual one. */
export const timeZones = Object.fromEntries(Object.entries(COUNTRIES).map(([code, countries]) => {
  const zones = countries.split(' ').flatMap((country) => new Intl.Locale(`und-${country}`).getTimeZones());
  return [code, [...new Set(zones.flatMap((zone) => [zone, RENAMED[zone] ?? zone]))]];
}));
