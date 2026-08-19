import { visionTool } from '@sanity/vision';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemas';

/**
 * These read `process.env` but run in the browser: Vite inlines every
 * `SANITY_STUDIO_*` variable it finds in the environment at server start.
 * Nothing may load a .env file from here — this module is bundled, so a
 * `node:fs` import would break the Studio. The repo's root .env is fed in by
 * `--env-file-if-exists` in this package's scripts instead.
 */
const projectId = process.env.SANITY_STUDIO_PROJECT_ID;
const dataset = process.env.SANITY_STUDIO_DATASET ?? 'production';

if (!projectId) {
  throw new Error(
    'SANITY_STUDIO_PROJECT_ID is not set. Copy .env.example to .env and fill it in — ' +
      'see README → Connecting Sanity.',
  );
}

export default defineConfig({
  name: 'portfolio',
  title: 'Portfolio',
  projectId,
  dataset,
  plugins: [structureTool(), visionTool()],
  schema: {
    types: schemaTypes,
  },
});
