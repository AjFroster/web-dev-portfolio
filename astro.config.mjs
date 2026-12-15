// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { scoresDevPlugin } from './src/lib/scores-dev-plugin.ts';

export default defineConfig({
  site: 'https://ajf-web-portfolio.netlify.app',
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss(), scoresDevPlugin()] },
});
