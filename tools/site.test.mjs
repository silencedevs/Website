import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat, mkdtemp, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { validateProjects } from './projects.mjs';
import { build, deploymentUrl } from './build.mjs';
import { cleanGameName } from './game-name.mjs';

test('deployment URL requires HTTPS and preserves the repository subpath', () => {
  assert.equal(deploymentUrl('https://silencedevs.github.io/Website').pathname, '/Website/');
  assert.equal(deploymentUrl('https://example.org/').pathname, '/');
  for (const url of ['http://example.org', 'https://example.org/?token=123', 'https://name:pass@example.org']) assert.throws(() => deploymentUrl(url));
});
test('official Roblox promotional decorations do not introduce emoji into titles', () => {
  assert.equal(cleanGameName('🎃Muscle Legends [x2 Weekend]'), 'Muscle Legends');
  assert.equal(cleanGameName('[⚡] Hyper Speed Runner'), 'Hyper Speed Runner');
});
const plain = (html) => html.replace(/<[^>]+>/g, '').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
const languages = (await readdir(new URL('../src/i18n', import.meta.url))).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5));

// support/privacy and support/terms
const SINGLE_PAGES = 2;

for (const url of ['https://silencedevs.github.io/Website/', 'https://silencedevs.github.io/', 'https://silence.example/']) {
  test(`all generated links, images, previews and sitemap resolve for ${url}`, async () => {
    const output = await mkdtemp(join(tmpdir(), 'silence-test-'));
    try {
      const { out, site, base, games, projects } = await build({ output, siteUrl: url });
      const files = [];
      const walk = async (directory) => { for (const entry of await readdir(directory, { withFileTypes: true })) { const path = join(directory, entry.name); if (entry.isDirectory()) await walk(path); else if (path.endsWith('.html')) files.push(path); } };
      await walk(out);
      assert.equal(files.length, SINGLE_PAGES + 2 + languages.length * (games.length + projects.length + 4) + languages.length + games.length + projects.length + 4);
      const home = await readFile(resolve(out, 'index.html'), 'utf8');
      assert.match(home, /<title>Silence Scripts · /);
      const homeKeywords = home.match(/<meta name="keywords" content="([^"]+)"/)[1].split(', ');
      for (const phrase of ['silence script', 'silence scripts', 'silent script', 'silent scripts', 'silence scrip', 'silence skript', 'silense script', 'silence script muscle legends', 'muscle legend script', 'tap simulator reborn script', 'steal an egg script']) assert.ok(homeKeywords.includes(phrase), `Missing search phrase: ${phrase}`);
      assert.ok(home.includes('"alternateName":["Silence Script"'));
      for (const file of files) assert.match((await readFile(file, 'utf8')).match(/<title>([^<]+)/)[1], /^Silence Scripts · | · Silence Scripts$/, file);
      assert.doesNotMatch(home, /privately maintained hobby project|private hobby project/);
      const favicon = await readFile(resolve(out, 'assets/favicon.png'));
      assert.equal(favicon.readUInt32BE(16), 96);
      assert.equal(favicon.readUInt32BE(20), 96);
      assert.ok((await stat(resolve(out, 'favicon.ico'))).size > 0);
      for (const game of games) {
        const detail = await readFile(resolve(out, `games/${game.gameId}/index.html`), 'utf8');
        assert.ok(detail.includes(`<meta property="og:image" content="${new URL(game.image, site.url).href}">`));
        const description = detail.match(/<meta name="description" content="([^"]+)"/)[1];
        assert.ok(plain(description).includes(game.summary));
        assert.ok(detail.includes('max-image-preview:large'));
        assert.ok(detail.includes(`<meta property="og:title" content="${game.name} Script">`), game.name);
      }
      assert.equal(games.length, 4);
      const reborn = await readFile(resolve(out, "games/72858262610964/index.html"), "utf8");
      assert.match(reborn, /Tap Simulator Reborn/);
      for (const feature of ["Auto Tap", "Auto Enchant", "Anti Lag", "Total Coins"]) assert.ok(reborn.includes(feature), `Missing Reborn feature: ${feature}`);
      assert.match(reborn, /Scripts\/TapSimulatorReborn\/Main\.luau/);
      for (const id of ['loader', 'projects', 'team']) assert.ok(home.includes(`<section class="section" id="${id}"`), id);
      assert.ok(plain(home).includes(site.loader));
      for (const code of languages) {
        const page = await readFile(resolve(out, code, 'home/index.html'), 'utf8');
        const texts = JSON.parse(await readFile(new URL(`../src/i18n/${code}.json`, import.meta.url), 'utf8'));
        assert.ok(page.includes(`<html lang="${code}"`));
        assert.ok(plain(page).includes(texts.footer.independent), code);
        const folder = `${code}/`;
        assert.ok(page.includes(`<link rel="canonical" href="${new URL(`${folder}home/`, site.url).href}"`), code);
        for (const [address, title] of [['games/', texts.games.title], ['projects/', texts.projects], ['executors/', texts.executors.title]]) {
          const subpage = await readFile(resolve(out, folder, address, 'index.html'), 'utf8');
          assert.ok(subpage.includes(`<html lang="${code}"`));
          assert.ok(plain(subpage).includes(title), `${code} ${address}`);
          assert.ok(subpage.includes(`<link rel="canonical" href="${new URL(folder + address, site.url).href}"`), `${code} ${address}`);
          assert.equal((subpage.match(/hreflang="[\w-]+" href="https:/g) || []).length, languages.length + 1);
          assert.ok(page.includes(`href="${base}${folder}${address}"`), `${code} links to ${address}`);
        }
      }
      const gamesIndex = await readFile(resolve(out, 'en/games/index.html'), 'utf8');
      for (const game of games) assert.ok(gamesIndex.includes(`games/${game.gameId}/`), game.name);
      const projectsIndex = await readFile(resolve(out, 'en/projects/index.html'), 'utf8');
      for (const project of projects) assert.ok(projectsIndex.includes(`projects/${project.slug}/`), project.name);
      const executorsPage = await readFile(resolve(out, 'en/executors/index.html'), 'utf8');
      for (const { executors } of JSON.parse(await readFile(new URL('../data/executors.json', import.meta.url), 'utf8'))) for (const executor of executors) assert.ok(executorsPage.includes(`href="${executor.url}"`), executor.name);
      assert.ok(home.includes(`href="${base}en/projects/"`), 'The header leads to the projects page');
      for (const game of games) assert.match(await readFile(resolve(out, `games/${game.gameId}/index.html`), 'utf8'), /id="loader"/);
      for (const file of files) {
        assert.doesNotMatch((await readFile(file, 'utf8')).replace(/<script[^>]*>[\s\S]*?<\/script>|<pre[\s\S]*?<\/pre>/g, ''), /\{(link|count|game|games|summary|features|projects|systems|executors)\}|&lt;\/?\d&gt;/, file);
        const html = await readFile(file, 'utf8');
        assert.equal((html.match(/<h1[ >]/g) || []).length, 1, file);
        assert.match(html, /<html lang="[\w-]+"/);
        assert.match(html, /property="og:image" content="https:\/\//);
        assert.match(html, /name="twitter:card" content="summary_large_image"/);
        assert.doesNotMatch(html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, '').replaceAll('©', ''), /\p{Extended_Pictographic}|[—–]/u);
        assert.doesNotMatch(html, /<iframe|https?:\/\/fonts\./);
        const benchmark = games.find((game) => file.endsWith(join(String(game.gameId), 'index.html')))?.benchmark;
        assert.equal(html.includes('scbenchmarks'), Boolean(benchmark), file);
        for (const schema of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(schema[1]);
        for (const anchor of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)) {
          const destination = new URL(anchor[1].replaceAll('&amp;', '&'), site.url);
          if (['http:', 'https:'].includes(destination.protocol) && destination.origin !== new URL(site.url).origin) {
            assert.match(anchor[0], /target="_blank"/);
            assert.match(anchor[0], /rel="noopener noreferrer"/);
          } else assert.doesNotMatch(anchor[0], /target="_blank"/);
        }
        for (const attribute of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
          const target = new URL(attribute[1].replaceAll('&amp;', '&'), site.url);
          if (target.origin !== new URL(site.url).origin || target.protocol !== 'https:') continue;
          assert.ok(target.pathname.startsWith(base), `Incorrect base: ${target}`);
          let local = resolve(out, decodeURIComponent(target.pathname.slice(base.length)));
          if (target.pathname.endsWith('/')) local = resolve(local, 'index.html');
          assert.ok((await stat(local)).isFile(), `Missing ${local}`);
          if (target.hash) { const dest = await readFile(local, 'utf8'); assert.ok(dest.includes(`id="${target.hash.slice(1)}"`), `Missing anchor ${target}`); }
        }
        const social = html.match(/property="og:image" content="([^"]+)"/)[1];
        assert.ok((await stat(resolve(out, new URL(social).pathname.slice(base.length)))).isFile());
        const described = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((schema) => JSON.parse(schema[1])).find((entry) => entry['@type'] === 'WebPage');
        if (!html.includes('content="noindex"')) assert.equal(described?.primaryImageOfPage.url, social, file);
      }
      const moved = { '': 'en/home/', 'en/': 'en/home/', 'de/': 'de/home/', 'home/': 'en/home/', 'games/': 'en/games/', 'games/3623096087/': 'en/games/3623096087/', 'projects/': 'en/projects/', 'executors/': 'en/executors/' };
      for (const [from, to] of Object.entries(moved)) {
        const old = await readFile(resolve(out, from, 'index.html'), 'utf8');
        assert.ok(old.includes(`content="0; url=${base}${to}"`), `${from} leads to ${to}`);
        assert.ok(old.includes(`<link rel="canonical" href="${new URL(to, site.url).href}"`), from);
        assert.ok(!(await readFile(resolve(out, to, 'index.html'), 'utf8')).includes('location.replace'), `${to} stays`);
      }
      const pictures = new Set();
      for (const address of ['home/', 'games/', 'projects/', 'executors/', ...games.map((game) => `games/${game.gameId}/`), ...projects.map((project) => `projects/${project.slug}/`)]) pictures.add((await readFile(resolve(out, 'en', address, 'index.html'), 'utf8')).match(/property="og:image" content="([^"]+)"/)[1]);
      assert.equal(pictures.size, 4 + games.length + projects.length, 'Every page has its own preview picture');
      const sitemap = await readFile(resolve(out, 'sitemap.xml'), 'utf8');
      assert.equal((sitemap.match(/<loc>/g) || []).length, languages.length * (games.length + projects.length + 4));
      assert.ok(sitemap.includes(site.url));
      assert.ok(sitemap.includes(new URL("en/games/72858262610964/", site.url).href));
      assert.ok((await readFile(resolve(out, "robots.txt"), "utf8")).includes(`Sitemap: ${site.url}sitemap.xml`));
      assert.ok((await stat(resolve(out, 'index.html'))).isFile());
      assert.ok((await stat(resolve(out, '.nojekyll'))).isFile());
      if (new URL(url).hostname.endsWith('.github.io')) await assert.rejects(stat(resolve(out, 'CNAME')));
      else assert.equal(await readFile(resolve(out, 'CNAME'), 'utf8'), 'silence.example');
    } finally { await rm(output, { recursive: true, force: true }); }
  });
}

test('every language has all texts of the website, the games, the projects and the executors', async (context) => {
  const read = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), 'utf8'));
  const keys = (value, name = '') => (typeof value === 'object' ? Object.entries(value).flatMap(([key, child]) => keys(child, `${name}.${key}`)) : [name]);
  const words = new Set();
  const games = await read('data/games.json');
  for (const { summary, features } of games) for (const word of [summary, ...features]) words.add(word);
  for (const { summary, description, features } of await read('data/projects.json')) for (const word of [summary, description, ...features]) words.add(word);
  for (const { executors } of await read('data/executors.json')) for (const { tags } of executors) for (const tag of tags) words.add(tag);
  for (const { gameId } of games) for (const [, word] of (await readFile(new URL(`../data/games/${gameId}.md`, import.meta.url), 'utf8')).matchAll(/^(?:##|-) (.+?)\r?$/gm)) words.add(word);
  const english = keys(await read('src/i18n/en.json'));
  for (const code of languages.filter((code) => code !== 'en')) {
    assert.deepEqual(keys(await read(`src/i18n/${code}.json`)).sort(), [...english].sort(), code);
    const translated = await read(`src/i18n/words/${code}.json`);
    // New features are shown in English until they are translated, so they do not stop the website from going online.
    const missing = [...words].filter((word) => !translated[word]);
    if (missing.length) context.diagnostic(`Not translated into ${code}: ${missing.join(', ')}`);
  }
});

test('project content is checked', () => {
  const project = { slug: 'test-project', name: 'Test project', summary: 'A test.', description: 'A test.', features: ['Feature'], links: [{ label: 'View source', url: 'https://github.com/silencedevs/SilenceScripts' }] };
  assert.doesNotThrow(() => validateProjects([project]));
  assert.throws(() => validateProjects([{ ...project, slug: '../escape' }]));
  assert.throws(() => validateProjects([{ ...project, links: [{ label: 'Bad', url: 'javascript:alert(1)' }] }]));
  assert.throws(() => validateProjects([project, project]));
});
