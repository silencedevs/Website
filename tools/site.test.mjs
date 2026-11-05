import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat, mkdtemp, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { validateProjects } from './projects.mjs';
import { build, deploymentUrl, cleanGameName } from './build.mjs';

test('deployment URL requires HTTPS and preserves the repository subpath', () => {
  assert.equal(deploymentUrl('https://silencedevs.github.io/Website').pathname, '/Website/');
  assert.equal(deploymentUrl('https://example.org/').pathname, '/');
  for (const url of ['http://example.org', 'https://example.org/?token=123', 'https://name:pass@example.org']) assert.throws(() => deploymentUrl(url));
});
test('official Roblox promotional decorations do not introduce emoji into titles', () => {
  assert.equal(cleanGameName('🎃Muscle Legends [x2 Weekend]'), 'Muscle Legends');
  assert.equal(cleanGameName('[⚡] Hyper Speed Runner'), 'Hyper Speed Runner');
});
for (const url of ['https://silencedevs.github.io/Website/', 'https://silencedevs.github.io/', 'https://silence.example/']) {
  test(`all generated links, images, previews and sitemap resolve for ${url}`, async () => {
    const output = await mkdtemp(join(tmpdir(), 'silence-test-'));
    try {
      const { out, site, base, games, projects } = await build({ output, siteUrl: url });
      const files = [];
      const walk = async (directory) => { for (const entry of await readdir(directory, { withFileTypes: true })) { const path = join(directory, entry.name); if (entry.isDirectory()) await walk(path); else if (path.endsWith('.html')) files.push(path); } };
      await walk(out);
      assert.equal(files.length, games.length + projects.length + 3 + (projects.length ? 1 : 0));
      const home = await readFile(resolve(out, 'index.html'), 'utf8');
      assert.ok(home.includes(`<p>${site.description}</p>`));
      assert.match(home, /<title>Silence Script \| /);
      assert.match(home, /<meta name="description" content="Silence Script is a free, open-source Roblox script hub for [^"]*Muscle Legends/);
      const homeKeywords = home.match(/<meta name="keywords" content="([^"]+)"/)[1].split(', ');
      for (const phrase of ['silence script', 'silence scripts', 'silence scrip', 'silence skript', 'silense script', 'silence script muscle legends', 'muscle legend script', 'tap simulator reborn script', 'steal an egg script']) assert.ok(homeKeywords.includes(phrase), `Missing search phrase: ${phrase}`);
      assert.ok(home.includes('"alternateName":["Silence Script"'));
      assert.doesNotMatch(home, /privately maintained hobby project|private hobby project/);
      const favicon = await readFile(resolve(out, 'assets/favicon.png'));
      assert.equal(favicon.readUInt32BE(16), 96);
      assert.equal(favicon.readUInt32BE(20), 96);
      assert.ok((await stat(resolve(out, 'favicon.ico'))).size > 0);
      for (const game of games) {
        const detail = await readFile(resolve(out, `games/${game.gameId}/index.html`), 'utf8');
        assert.ok(detail.includes(`<meta property="og:image" content="${new URL(game.image, site.url).href}">`));
        const description = detail.match(/<meta name="description" content="([^"]+)"/)[1];
        assert.ok(description.indexOf(game.summary) < description.indexOf('Free and open source.'));
        assert.ok(detail.includes('max-image-preview:large'));
      }
      if (url.endsWith('/Website/')) {
        const attempts = [], control = {}, status = {}, documentElement = { dataset: {} };
        const canvas = { cloneNode() { return { getContext(version) { attempts.push(version); return null; }, replaceWith() {} }; }, replaceWith() {} };
        const document = { documentElement, querySelector(selector) { return selector === '.background-motion-control' ? control : selector === '#background-status' ? status : canvas; } };
        const script = await readFile(resolve(out, 'scripts/background.js'), 'utf8');
        runInNewContext(script, { document, matchMedia: () => ({ matches: false }), addEventListener() {}, cancelAnimationFrame() {} });
        assert.deepEqual(attempts, ['webgl2', 'webgl', 'experimental-webgl']);
        assert.equal(documentElement.dataset.background, 'unavailable');
        assert.equal(control.hidden, false);
        assert.equal(control.textContent, 'Retry background');
        assert.match(status.textContent, /Background unavailable/);
        assert.match(home, /scripts\/background.js" defer/);
      }
      assert.equal(games.length, 4);
      const reborn = await readFile(resolve(out, "games/72858262610964/index.html"), "utf8");
      assert.match(reborn, /Tap Simulator Reborn/);
      for (const feature of ["Auto Tap", "Auto Enchant", "Anti Lag", "Total Coins"]) assert.ok(reborn.includes(feature), `Missing Reborn feature: ${feature}`);
      assert.match(reborn, /Scripts\/TapSimulatorReborn\/Main\.luau/);
      assert.match(home, /id="hero-title"[^>]*>Silence<\/h1>/);
      assert.ok(home.indexOf('id="loader"') < home.indexOf('id="games"'));
      assert.ok(home.indexOf('id="questions"') < home.indexOf('id="about"'));
      assert.equal(home.includes('id="projects"'), projects.length > 0);
      assert.match(home, /View all games/);
      const gamesIndex = await readFile(resolve(out, 'games/index.html'), 'utf8');
      assert.match(gamesIndex, /id="game-search"/);
      assert.match(gamesIndex, /All games/);
      assert.match(home, /Games/);
      assert.match(home, /Discord Members/);
      assert.match(home, /GitHub Stars/);
      assert.match(home, /Uptime/);
      assert.equal(games.find((game) => game.gameId === 75992362647444).status, 'outdated');
      assert.doesNotMatch(home, /Murder Mystery|Hyper Speed Runner|Zombie Arena/);
      const archive = await readFile(resolve(out, 'games/75992362647444/index.html'), 'utf8');
      assert.match(archive, /Outdated/);
      assert.match(archive, /id="loader"/);
      for (const file of files) {
        const html = await readFile(file, 'utf8');
        assert.equal((html.match(/<h1[ >]/g) || []).length, 1, file);
        assert.match(html, /<html lang="en">/);
        assert.match(html, /property="og:image" content="https:\/\//);
        assert.match(html, /name="twitter:card" content="summary_large_image"/);
        assert.doesNotMatch(html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, ''), /\p{Extended_Pictographic}|[—–]/u);
        assert.doesNotMatch(html, /<iframe|https?:\/\/fonts\./);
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
      }
      const sitemap = await readFile(resolve(out, 'sitemap.xml'), 'utf8');
      assert.equal((sitemap.match(/<loc>/g) || []).length, games.length + projects.length + 2 + (projects.length ? 1 : 0));
      assert.ok(sitemap.includes(site.url));
      assert.ok(sitemap.includes(new URL("games/72858262610964/", site.url).href));
      assert.ok((await readFile(resolve(out, "robots.txt"), "utf8")).includes(`Sitemap: ${site.url}sitemap.xml`));
      assert.ok((await stat(resolve(out, 'index.html'))).isFile());
      assert.ok((await stat(resolve(out, '.nojekyll'))).isFile());
      if (new URL(url).hostname.endsWith('.github.io')) await assert.rejects(stat(resolve(out, 'CNAME')));
      else assert.equal(await readFile(resolve(out, 'CNAME'), 'utf8'), 'silence.example');
    } finally { await rm(output, { recursive: true, force: true }); }
  });
}


test('project content produces cards, detail endpoints and sitemap entries without invented content', async () => {
  const project = { slug: 'test-project', name: 'Test project', summary: 'A fixture for the project pipeline.', description: '<script>fixture</script>', features: ['Documented feature'], links: [{ label: 'View source', url: 'https://github.com/silencedevs/SilenceScripts' }] };
  assert.throws(() => validateProjects([{ ...project, slug: '../escape' }]));
  assert.throws(() => validateProjects([{ ...project, links: [{ label: 'Bad', url: 'javascript:alert(1)' }] }]));
  assert.throws(() => validateProjects([project, project]));
  const output = await mkdtemp(join(tmpdir(), 'silence-project-test-'));
  try {
    await build({ output, projectData: [project] });
    const html = await readFile(resolve(output, 'projects/test-project/index.html'), 'utf8');
    assert.match(html, /&lt;script&gt;fixture&lt;\/script&gt;/);
    assert.match(html, /Documented feature/);
    assert.match(await readFile(resolve(output, 'index.html'), 'utf8'), /id="projects"/);
    assert.match(await readFile(resolve(output, 'sitemap.xml'), 'utf8'), /projects\/test-project\//);
  } finally { await rm(output, { recursive: true, force: true }); }
});

test('optimized shader keeps the scene constants and precomputes the same rotations and orbits', async () => {
  const { fragmentShader, sceneUniforms } = await import('../src/scripts/background-shader.js');
  for (const constant of ['#define MAX_STEPS 80', '#define MAX_DIST 50.0', '#define SURF_DIST 0.001', 'sdOctahedron(p1, 1.6)', 'vec2(1.4, 2.0)', 'smax(core, -prism, 0.2)', 'refract(rd, normal, 1.0 / ior)', '138.0 / 255.0']) assert.ok(fragmentShader.includes(constant), `Missing ${constant}`);
  const t = 12.5, scene = sceneUniforms(t);
  assert.equal(scene.rot.length, 16);
  assert.equal(scene.sat.length, 12);
  assert.equal(scene.satRot.length, 16);
  const angle = 2 * 6.28318530718 / 4 + t * 0.13, radius = 3 + 0.3 * Math.sin(t * 0.18 + 2);
  assert.ok(Math.abs(scene.sat[6] - Math.cos(angle) * radius) < 1e-5);
  assert.ok(Math.abs(scene.sat[8] - Math.sin(angle) * radius) < 1e-5);
  assert.ok(Math.abs(scene.rot[0] - Math.cos(t * 0.05)) < 1e-6 && Math.abs(scene.rot[1] + Math.sin(t * 0.05)) < 1e-6);
  assert.ok(Math.abs(scene.blend - (0.2 + 0.15 * (0.5 + 0.5 * Math.sin(t * 0.7)))) < 1e-6);
});

test('touch backgrounds animate at the original density without pointer or gesture input', async () => {
  const source = (await readFile(new URL('../src/scripts/background.js', import.meta.url), 'utf8')).replace("import { fragmentShader, sceneUniforms } from './background-shader.js';", "const fragmentShader = ''; const sceneUniforms = () => ({ rot: [], sat: [], satRot: [], blend: 0 }); ");
  for (const maxTouchPoints of [0, 5]) {
    const events = new Map(), uniforms = new Map();
    let frame, observer, drawCount = 0;
    const gl = new Proxy({
      getShaderParameter: () => true, getProgramParameter: () => true,
      getUniformLocation: (_, name) => name,
      uniform1f: (name, value) => uniforms.set(name, value),
      uniform2f: (name, x, y) => uniforms.set(name, [x, y]),
      drawArrays: () => drawCount++,
    }, { get: (target, name) => target[name] || (() => ({})) });
    const canvas = {
      width: 300, height: 150, clientWidth: 390, clientHeight: 844,
      cloneNode() { return this; }, replaceWith() {}, getContext: () => gl,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
      addEventListener() {}, removeEventListener() {},
    };
    const control = { setAttribute() {} }, status = {};
    const document = {
      documentElement: { dataset: {} },
      querySelector: selector => selector === '.background-motion-control' ? control : selector === '#background-status' ? status : canvas,
      addEventListener() {}, removeEventListener() {},
    };
    runInNewContext(source, {
      document, navigator: { maxTouchPoints }, devicePixelRatio: 3,
      // A touch device can report a fine pointer when an external mouse is attached.
      matchMedia: query => ({ matches: query.includes('pointer: fine'), addEventListener() {}, removeEventListener() {} }),
      ResizeObserver: class { constructor(callback) { observer = callback; } observe() {} disconnect() {} },
      window: { addEventListener: (name, listener) => events.set(name, listener), removeEventListener() {} },
      addEventListener() {}, requestAnimationFrame: callback => { frame = callback; return 1; }, cancelAnimationFrame() {},
    });
    assert.equal(document.documentElement.dataset.backgroundInput, maxTouchPoints ? 'none' : 'pointer');
    assert.equal(events.has('pointermove'), !maxTouchPoints);
    assert.equal(events.has('touchmove'), false);
    assert.equal(events.has('scroll'), false);
    assert.equal(canvas.width, 780, 'retain the original DPR cap of 2');
    assert.equal(canvas.height, 1688);
    frame(1000); frame(1100);
    assert.equal(uniforms.get('u_time'), .1, 'autonomous animation keeps advancing');
    assert.deepEqual(uniforms.get('u_mouse'), [.5, .5]);
    if (events.has('pointermove')) {
      events.get('pointermove')({ pointerType: 'touch', clientX: 0, clientY: 0 });
      frame(1200); assert.deepEqual(uniforms.get('u_mouse'), [.5, .5]);
      events.get('pointermove')({ pointerType: 'mouse', clientX: 390, clientY: 844 });
      frame(1300); assert.deepEqual(uniforms.get('u_mouse'), [1, 0]);
    }
    const previousDraws = drawCount;
    canvas.clientHeight = 500; observer();
    assert.equal(canvas.height, 1000, 'real viewport changes still update the drawing buffer');
    assert.ok(drawCount > previousDraws);
    control.onclick();
    assert.equal(document.documentElement.dataset.background, 'paused');
    control.onclick();
    assert.equal(document.documentElement.dataset.background, 'running');
  }
});

test('slow devices lower the render resolution step by step, then freeze on a still frame', async () => {
  const source = (await readFile(new URL('../src/scripts/background.js', import.meta.url), 'utf8')).replace("import { fragmentShader, sceneUniforms } from './background-shader.js';", "const fragmentShader = ''; const sceneUniforms = () => ({ rot: [], sat: [], satRot: [], blend: 0 }); ");
  const run = (frameMs, stored) => {
    let frame, draws = 0, now = 0;
    const store = new Map(stored ? [['silence-background-quality', JSON.stringify(stored)]] : []);
    const gl = new Proxy({ getShaderParameter: () => true, getProgramParameter: () => true, drawArrays: () => draws++ }, { get: (target, name) => target[name] || (() => ({})) });
    const canvas = { width: 300, height: 150, clientWidth: 1000, clientHeight: 1000, cloneNode() { return this; }, replaceWith() {}, getContext: () => gl, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 1000 }), addEventListener() {}, removeEventListener() {} };
    const control = { setAttribute() {} }, status = {}, documentElement = { dataset: {} };
    const document = { documentElement, hidden: false, querySelector: selector => selector === '.background-motion-control' ? control : selector === '#background-status' ? status : canvas, addEventListener() {}, removeEventListener() {} };
    runInNewContext(source, {
      document, navigator: { maxTouchPoints: 0 }, devicePixelRatio: 2, sessionStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
      matchMedia: query => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
      ResizeObserver: class { observe() {} disconnect() {} }, window: { addEventListener() {}, removeEventListener() {} },
      addEventListener() {}, requestAnimationFrame: callback => { frame = callback; return 1; }, cancelAnimationFrame() { frame = undefined; },
    });
    const widths = [canvas.width];
    for (let i = 0; i < 400 && frame; i++) { now += frameMs; frame(now); if (canvas.width !== widths.at(-1)) widths.push(canvas.width); }
    return { widths, documentElement, control, store, draws, running: Boolean(frame) };
  };
  const smooth = run(16.7);
  assert.deepEqual(smooth.widths, [2000], 'a fast device keeps the full 2x resolution');
  assert.equal(smooth.documentElement.dataset.background, 'running');
  const slow = run(60);
  assert.deepEqual(slow.widths, [2000, 1400, 1000], 'resolution steps down 1 -> 0.7 -> 0.5');
  assert.equal(slow.documentElement.dataset.background, 'static');
  assert.equal(slow.running, false, 'no animation loop remains once frozen');
  assert.equal(slow.control.textContent, 'Play background');
  assert.deepEqual(JSON.parse(slow.store.get('silence-background-quality')), { level: 2, frozen: true });
  const remembered = run(16.7, { level: 2, frozen: true });
  assert.equal(remembered.documentElement.dataset.background, 'static', 'the decision is remembered within the session');
  assert.equal(remembered.running, false);
  remembered.control.onclick();
  assert.equal(remembered.documentElement.dataset.background, 'running', 'the visitor can start the animation anyway');
});
