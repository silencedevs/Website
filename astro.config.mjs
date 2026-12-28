import { defineConfig } from 'astro/config';
import site from './data/site.json' with { type: 'json' };

export default defineConfig({
  site: site.url,
  trailingSlash: 'always',
  // The colours of the editor, like the loadstring on the start page.
  markdown: { shikiConfig: { theme: 'dark-plus' } },
  devToolbar: { enabled: false },
});
