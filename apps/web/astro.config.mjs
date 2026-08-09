// @ts-check
import { fileURLToPath } from 'node:url';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

// One .env for the whole monorepo. Vite would otherwise look in this package
// (apps/web), so point it at the repo root instead.
const envDir = fileURLToPath(new URL('../../', import.meta.url));

// Vite loads .env into import.meta.env *after* this config is evaluated, so
// `site` below would miss it. Read the file directly for config-time values.
// Real environment variables still win, which is what CI provides.
const env = loadEnv(process.env.NODE_ENV ?? 'production', envDir, '');
const SITE = process.env.PUBLIC_SITE_URL || env.PUBLIC_SITE_URL || 'https://tmajor.design';

export default defineConfig({
  site: SITE,
  output: 'static',
  integrations: [mdx(), sitemap()],
  vite: {
    envDir,
    plugins: [tailwindcss()],
  },
  image: {
    // Sanity serves its own transformed CDN images; anything else is local.
    domains: ['cdn.sanity.io'],
  },
  build: {
    inlineStylesheets: 'auto',
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
});
