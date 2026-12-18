import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://prominence-systems.com',
  trailingSlash: 'never',
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/api/'),
    }),
  ],
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark-dimmed',
      wrap: false,
    },
  },
});
