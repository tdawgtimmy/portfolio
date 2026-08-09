import { z } from 'astro/zod';

/**
 * Runtime contract for everything the CMS returns.
 *
 * These schemas are the single enforcement point between Sanity and the site:
 * a content model change that breaks the site fails the build here with a
 * readable error, rather than rendering `undefined` into a page.
 */

export const sanityImageSchema = z.object({
  _type: z.literal('image').optional(),
  asset: z.object({
    _ref: z.string().optional(),
    _id: z.string().optional(),
    url: z.string().url().optional(),
    /** Low-quality image placeholder, base64 — used for blur-up. */
    lqip: z.string().optional(),
    dominantColor: z.string().optional(),
    aspectRatio: z.number().optional(),
  }),
  alt: z.string().min(1, 'Every image needs alt text.'),
  caption: z.string().optional(),
});

export type SanityImage = z.infer<typeof sanityImageSchema>;

export const projectSchema = z.object({
  _id: z.string(),
  title: z.string(),
  slug: z.string(),
  summary: z.string(),
  role: z.string(),
  /** Year or range, e.g. "2024" or "2022–2024". */
  period: z.string(),
  // Required, not defaulted: PROJECTS_QUERY coalesces these so that the
  // parsed and unparsed shapes are identical. See the note there.
  stack: z.array(z.string()),
  liveUrl: z.string().url().optional(),
  sourceUrl: z.string().url().optional(),
  featured: z.boolean(),
  order: z.number(),
  cover: sanityImageSchema.optional(),
  screenshots: z.array(sanityImageSchema),
  /** Portable Text blocks, rendered by `PortableText.astro`. */
  body: z.array(z.unknown()),
  publishedAt: z.coerce.date(),
});

export type Project = z.infer<typeof projectSchema>;
