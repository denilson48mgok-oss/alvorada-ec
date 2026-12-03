import { defineConfig } from 'astro/config';
import { adminPlugin } from './tools/admin-plugin.mjs';

const site = process.env.SITE_URL || 'https://alvoradaec.com.br';
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    assets: '_astro',
    inlineStylesheets: 'always',
  },
  vite: {
    plugins: [adminPlugin({ base })],
  },
});
