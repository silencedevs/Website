// Search metadata only: the variants people actually type, including common misspellings,
// singular/plural forms and other word orders. Nothing here is rendered as visible page text.

const BRANDS = ['silence', 'silent', 'silense', 'silance', 'silens', 'sillence', 'silenc', 'sielnce', 'silece', 'silnce', 'slience', 'scilence', 'silcence'];
const SCRIPTS = ['script', 'scripts', 'scrip', 'skript', 'skripts', 'scirpt', 'srcipt', 'scrpt', 'scripe', 'scripte'];
const BRAND_TYPOS = BRANDS.slice(0, 5);
const SCRIPT_TYPOS = SCRIPTS.slice(0, 5);

const unique = (list) => [...new Set(list.map((item) => item.replace(/\s+/g, ' ').trim().toLowerCase()).filter(Boolean))];
const compact = (text) => text.replace(/[^a-z0-9]/gi, '');

export const SITE_NAME = 'Silence Scripts';
export const BRAND_NAMES = ['Silence Script', 'Silent Script', 'Silent Scripts', 'SilenceScripts', 'Silence', 'Silence Roblox Script', 'Silence Script Hub'];

export function brandKeywords() {
  const typed = BRANDS.flatMap((brand) => SCRIPTS.flatMap((script) => [`${brand} ${script}`, `${brand} roblox ${script}`, `${brand} ${script} roblox`]));
  const intents = ['', 'open source', 'loadstring', 'github', 'discord', 'hub', 'executor', 'download', 'script hub', 'roblox script hub', 'game library', 'supported games', 'auto farm', 'universal loader', 'universal script', 'official website', 'official site', 'website', 'wiki', 'features', 'v4', 'luau', 'loader', 'new', 'latest', 'updated', 'working', 'roblox exploit script', 'exploit script'];
  const combos = ['silence', 'silence script', 'silence scripts', 'silence roblox script'].flatMap((base) => intents.map((intent) => `${base} ${intent}`));
  return unique([
    ...typed,
    ...combos,
    'silencescripts', 'silencescripts.net', 'silence scripts net', 'silencescripts github', 'silencescripts discord', 'silence devs', 'silencedevs', 'silencedevs github', 'silence studios', 'silence scripts website', 'silence script website',
    'roblox script hub', 'open source roblox scripts', 'open source roblox script', 'roblox script executor', 'roblox loadstring', 'roblox loadstring script', 'roblox script loadstring', 'roblox scripts github', 'roblox script discord', 'roblox auto farm script', 'roblox universal script', 'roblox script list', 'best roblox scripts', 'new roblox scripts', 'roblox scripts 2026', 'roblox scripts open source', 'roblox luau scripts',
    'script hub', 'scripthub', 'roblox hub', 'roblox exploit', 'roblox executor script',
  ]);
}

export function gameKeywords(name, features = []) {
  const singular = name.replace(/s$/i, '');
  const spellings = unique([name, singular, compact(name), name.replace(/\s+/g, '')]);
  const lead = spellings.slice(0, 2);
  const base = spellings.flatMap((spelling) => [
    `${spelling} script`, `${spelling} scripts`, `${spelling} roblox script`, `${spelling} roblox scripts`, `${spelling} script roblox`, `roblox ${spelling} script`, `${spelling} open source script`, `${spelling} script open source`, `${spelling} loadstring`, `${spelling} script loadstring`, `${spelling} script github`, `${spelling} script discord`, `${spelling} script hub`, `${spelling} hack`, `${spelling} exploit`, `${spelling} auto farm`, `${spelling} script download`, `${spelling} new script`, `${spelling} working script`, `${spelling} script 2026`, `${spelling} gui`, `${spelling} executor script`,
  ]);
  const withBrand = spellings.flatMap((spelling) => BRANDS.slice(0, 3).flatMap((brand) => [
    `${brand} ${spelling} script`, `${brand} script ${spelling}`, `${spelling} ${brand} script`, `${spelling} script ${brand}`, `${brand} ${spelling}`, `${spelling} ${brand}`, `${brand} scripts ${spelling}`, `${spelling} ${brand} scripts`, `${brand} roblox ${spelling}`, `${brand} ${spelling} roblox script`, `${brand} ${spelling} loadstring`,
  ]));
  const typos = lead.flatMap((spelling) => BRAND_TYPOS.slice(1).flatMap((brand) => SCRIPT_TYPOS.flatMap((script) => [`${brand} ${spelling} ${script}`, `${brand} ${script} ${spelling}`, `${spelling} ${brand} ${script}`])));
  const scriptTypos = lead.flatMap((spelling) => SCRIPTS.slice(2).flatMap((script) => [`${spelling} ${script}`, `silence ${spelling} ${script}`]));
  const featureTerms = features.flatMap((feature) => lead.flatMap((spelling) => [`${spelling} ${feature}`, `${spelling} script ${feature}`, `${spelling} ${feature} script`, `silence ${spelling} ${feature}`, `${feature} script ${spelling}`]));
  const core = spellings.flatMap((spelling) => [`${spelling} script`, `${spelling} scripts`, `${spelling} roblox script`, `silence ${spelling} script`, `silence script ${spelling}`]);
  return unique([...core, ...withBrand, ...base, ...typos, ...scriptTypos, ...featureTerms]);
}

export const keywordContent = (keywords) => unique(keywords).join(', ');
