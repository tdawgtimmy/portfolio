import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { sanityLoader } from './lib/sanity/loader';
import { PROJECTS_QUERY } from './lib/sanity/queries';
import { projectSchema } from './lib/sanity/schema';

/**
 * Content lives in two places, deliberately:
 *
 *   projects — Sanity. Case studies carry screenshots, get edited often, and
 *              their assets must not live in git.
 *   notes    — local MDX. Prose that benefits from review in a PR and has no
 *              heavy assets. No CMS round-trip to fix a typo.
 */

const projects = defineCollection({
  loader: sanityLoader({
    query: PROJECTS_QUERY,
    schema: projectSchema,
    idFor: (doc) => String(doc.slug),
  }),
});

const notes = defineCollection({
  loader: glob({ base: './src/content/notes', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(160, 'Keep descriptions under 160 chars for search results.'),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, notes };
