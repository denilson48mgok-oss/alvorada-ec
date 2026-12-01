import { defineConfig } from 'astro/config';

const site = process.env.SITE_URL || 'https://denilson48mgok-oss.github.io/';
const base = process.env.BASE_PATH ?? '/alvorada-ec';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    assets: '_astro',
    inlineStylesheets: 'auto',
  },
});
