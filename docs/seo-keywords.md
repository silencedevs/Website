# Search metadata update, 2026-11-05

Only metadata changed; no visible page text or layout.

- Homepage title `Silence Script | Free Open Source Roblox Scripts`; meta, Open Graph and Twitter description start with "Silence Script". The visible About paragraph still uses `data/site.json`.
- `src/templates/seo.mjs` generates search variants: misspellings (silense, silance, scrip, skript, scirpt ...), word orders ("silence script muscle legends", "muscle legends silence script"), singular/plural ("muscle legend"), and feature phrases. They go into `keywords` meta and JSON-LD `keywords`.
- JSON-LD: `alternateName` on WebSite and Organization, plus a `SoftwareSourceCode` entity named "Silence Script" linked to the GitHub repository.
- Extra tags: googlebot/bingbot, `max-snippet`, hreflang, application-name and related.
- Game pages: `Silence <Game> Script | Free Roblox Script`; the games index is titled `Silence Script Game List`.

Google largely ignores the keywords meta tag; ranking for "silence script" depends on title, description, structured data, links and time. After deployment: request indexing in Search Console and set the GitHub repository website to https://silencescripts.net/.
