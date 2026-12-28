import { mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as buildPages } from 'astro';
import { validateProjects } from './projects.mjs';
import { validateGames } from './games.mjs';
import { writeNotices } from './notices.mjs';
import { visitorLanguage } from '../src/lib/visitor-language.mjs';
const robotsBanner = (await readFile(new URL('../data/robots-banner.txt', import.meta.url), 'utf8')).trimEnd().split(/\r?\n/).map((line) => `# ${line}`.trimEnd()).join('\n');

export function deploymentUrl(input) {
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.search || url.hash || url.username || url.password) throw new Error('SITE_URL must be an absolute HTTPS URL without credentials, query or fragment.');
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
}

// Addresses without a language lead to the one of the visitor. Each has a copy of the English page, so that previews of a
// link still find everything. A language on its own leads to its start page.
async function addShortAddresses(out, base, languages, pages) {
  const language = `(${visitorLanguage})(${JSON.stringify(languages)}, 'en')`;
  const short = [
    { from: '', page: 'home/', code: 'en', language },
    ...pages.map((page) => ({ from: page, page, code: 'en', language })),
    ...languages.map((code) => ({ from: `${code}/`, page: 'home/', code, language: JSON.stringify(code) })),
  ];
  for (const { from, page, code, language } of short) {
    const address = `${code}/${page}`;
    const redirect = `<script>location.replace(${JSON.stringify(base)} + ${language} + ${JSON.stringify(`/${page}`)} + location.search + location.hash)</script><noscript><meta http-equiv="refresh" content="0; url=${base}${address}"></noscript>`;
    const html = await readFile(resolve(out, address, 'index.html'), 'utf8');
    await mkdir(resolve(out, from), { recursive: true });
    await writeFile(resolve(out, from, 'index.html'), html.replace('<title>', () => `${redirect}<title>`));
  }
}

export async function build({ output = 'dist', siteUrl = process.env.SITE_URL } = {}) {
  const root = resolve(import.meta.dirname, '..');
  const read = async (path) => JSON.parse(await readFile(resolve(root, path), 'utf8'));
  const site = await read('data/site.json');
  site.url = deploymentUrl(siteUrl || site.url).href;
  const base = new URL(site.url).pathname;
  const projects = validateProjects(await read('data/projects.json'));
  const games = validateGames(await read('data/games.json'), await read('data/roblox-cache.json'));

  const out = resolve(root, output);
  if (out === root || root.startsWith(`${out}/`)) throw new Error('The build output must not replace the project or its parent.');
  await rm(out, { recursive: true, force: true });
  await buildPages({ root, site: site.url, base, outDir: out, logLevel: 'warn' });
  await writeNotices(root, out);

  const languages = (await readdir(resolve(root, 'src/i18n'))).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5));
  const pages = [
    'home/',
    'games/',
    ...games.map((game) => `games/${game.gameId}/`),
    'projects/',
    ...projects.map((project) => `projects/${project.slug}/`),
    'executors/',
  ];
  const paths = languages.flatMap((code) => pages.map((page) => `${code}/${page}`));
  await addShortAddresses(out, base, languages, pages);
  const entries = paths.map((path) => `<url><loc>${new URL(path, site.url).href}</loc></url>`).join('');
  await writeFile(resolve(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>\n`);
  await writeFile(resolve(out, 'robots.txt'), `${robotsBanner}\n\nUser-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n`);
  await writeFile(resolve(out, '.nojekyll'), '');
  if (!new URL(site.url).hostname.endsWith('.github.io')) await writeFile(resolve(out, 'CNAME'), new URL(site.url).hostname);
  console.log(`Built ${paths.length} pages for ${site.url} in ${out}`);
  return { out, site, base, games, projects };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
