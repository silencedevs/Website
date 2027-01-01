import { mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as buildPages } from 'astro';
import { validateProjects } from './projects.mjs';
import { validateGames } from './games.mjs';
import { writeNotices } from './notices.mjs';
const robotsBanner = (await readFile(new URL('../data/robots-banner.txt', import.meta.url), 'utf8')).trimEnd().split(/\r?\n/).map((line) => `# ${line}`.trimEnd()).join('\n');

export function deploymentUrl(input) {
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.search || url.hash || url.username || url.password) throw new Error('SITE_URL must be an absolute HTTPS URL without credentials, query or fragment.');
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
}

// Addresses that only lead to another one: English used to have a folder too, and a language on its own leads to its start
// page. Each has a copy of that page, so that previews of a link still find everything.
async function addRedirects(out, base, languages, pages) {
  const address = (page) => (page === 'home/' ? '' : page);
  const moved = [
    { from: 'home/', to: '' },
    { from: 'en/', to: '' },
    ...pages.map((page) => ({ from: `en/${page}`, to: address(page) })),
    ...languages.filter((code) => code !== 'en').map((code) => ({ from: `${code}/`, to: `${code}/home/` })),
  ];
  for (const { from, to } of moved) {
    const target = JSON.stringify(base + to);
    const redirect = `<meta http-equiv="refresh" content="0; url=${base}${to}"><script>location.replace(${target} + location.search + location.hash)</script>`;
    const html = await readFile(resolve(out, to, 'index.html'), 'utf8');
    await mkdir(resolve(out, from), { recursive: true });
    await writeFile(resolve(out, from, 'index.html'), html.replace(/<script>\{\s*const language = [\s\S]*?<\/script>\s*<title>/, '<title>').replace('<title>', () => `${redirect}<title>`));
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
  const paths = languages.flatMap((code) => pages.map((page) => (code !== 'en' ? `${code}/${page}` : page === 'home/' ? '' : page)));
  await addRedirects(out, base, languages, pages);
  const entries = paths.map((path) => `<url><loc>${new URL(path, site.url).href}</loc></url>`).join('');
  await writeFile(resolve(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>\n`);
  await writeFile(resolve(out, 'robots.txt'), `${robotsBanner}\n\nUser-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n`);
  await writeFile(resolve(out, '.nojekyll'), '');
  if (!new URL(site.url).hostname.endsWith('.github.io')) await writeFile(resolve(out, 'CNAME'), new URL(site.url).hostname);
  console.log(`Built ${paths.length} pages for ${site.url} in ${out}`);
  return { out, site, base, games, projects };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
