import { defineConfig } from 'astro/config';
import site from './data/site.json' with { type: 'json' };

export default defineConfig({
  site: site.url,
  trailingSlash: 'always',
  // The colours of the editor, like the loadstring on the start page.
  markdown: { shikiConfig: { theme: 'dark-plus' } },
  // Adds the prefixes that Safari needs.
  vite: { build: { cssTarget: ['chrome111', 'firefox114', 'safari16.4'] } },
  devToolbar: { enabled: false },
});
