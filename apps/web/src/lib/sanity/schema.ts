import { z } from 'astro/zod';

/**
 * Runtime contract for everything the CMS returns.
 *
 * These schemas are the single enforcement point between Sanity and the site:
 * a content model change that breaks the site fails the build here with a
 * readable error, rather than rendering `undefined` into a page.
 */

/**
 * An optional GROQ projection field comes back as `null` (not omitted) when
 * unset on the document, but Zod's `.optional()` only accepts `undefined`.
 * Wrap an optional schema in this to accept either and normalize to
 * `undefined`, so a project without a cover image or an external link
 * doesn't fail validation.
 *
 * `z.preprocess`, not `.nullable().transform()`: Astro's content-layer type
 * generator reflects the pre-transform (wrapped) schema shape for
 * `ZodEffects`, so a `.nullable()` in that chain leaks `| null` into the
 * generated `.astro/content.d.ts` regardless of what the transform actually
 * returns. Preprocessing the raw input keeps the wrapped schema — the shape
 * the generator sees — genuinely `T | undefined`, no `.nullable()` anywhere.
 */
function nullish<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((v) => (v === null ? undefined : v), schema.optional());
}

export const sanityImageSchema = z.object({
  /**
   * An image field stores `_type: 'image'`, but the same shape arriving as an
   * array member stores the member's type name instead. Not worth pinning to
   * a literal — nothing here branches on it.
   */
  _type: z.string().optional(),
  asset: z.object({
    _ref: z.string().optional(),
    _id: z.string().optional(),
    url: z.string().url().optional(),
    /** Low-quality image placeholder, base64 — used for blur-up. */
    lqip: nullish(z.string()),
    dominantColor: nullish(z.string()),
    aspectRatio: nullish(z.number()),
  }),
  alt: z.string().min(1, 'Every image needs alt text.'),
  caption: nullish(z.string()),
});

export type SanityImage = z.infer<typeof sanityImageSchema>;

export const outcomeSchema = z.object({
  label: z.string(),
  /** `star` is the gold identity mark, reserved for awards. */
  kind: z.enum(['check', 'star', 'status']),
  /** Present when the chip should link out — e.g. an award's public entry page. */
  url: nullish(z.string().url()),
});

/** The fold between a project's hero and its case study. */
export const atAGlanceSchema = z.object({
  designChallenge: z.string(),
  challengeContext: nullish(z.string()),
  role: z.array(z.string()),
  contribution: z.array(z.string()),
  outcomeLabel: z.string(),
  outcomes: z.array(outcomeSchema),
  whyItMattered: z.string(),
});

export type AtAGlance = z.infer<typeof atAGlanceSchema>;

/** An extra CTA button shown next to "tell me more" — a live demo, Storybook, etc. */
export const projectLinkSchema = z.object({
  label: z.string(),
  url: z.string(),
  /** Arrow icon only (↗ vs →) — independent of whether it opens in a new tab. */
  external: z.boolean(),
  newTab: z.boolean(),
});

export type ProjectLink = z.infer<typeof projectLinkSchema>;

/** Replaces the hero frame's cover image when the work lives on someone else's site. */
export const heroLinkSchema = z.object({
  label: z.string(),
  url: z.string().url(),
});

export const projectSchema = z.object({
  _id: z.string(),
  title: z.string(),
  slug: z.string(),
  summary: z.string(),
  atAGlance: atAGlanceSchema,
  client: nullish(z.string()),
  role: z.string(),
  /** Year or range, e.g. "2024" or "2022–2024". */
  period: z.string(),
  /** This project's signature color, e.g. "#3E9C8C". Structural site colors never vary. */
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  // Required, not defaulted: PROJECTS_QUERY coalesces these so that the
  // parsed and unparsed shapes are identical. See the note there.
  /** Taxonomy tags — drive the gallery graph's project↔skill edges. */
  skills: z.array(z.string()),
  stack: z.array(z.string()),
  /** The case study's opening statement, set large above the narrative. */
  lede: nullish(z.string()),
  fullWriteupUrl: nullish(z.string().url()),
  liveUrl: nullish(z.string().url()),
  sourceUrl: nullish(z.string().url()),
  featured: z.boolean(),
  order: z.number(),
  cover: nullish(sanityImageSchema),
  heroBlank: z.boolean(),
  heroLink: nullish(heroLinkSchema),
  links: z.array(projectLinkSchema),
  screenshots: z.array(sanityImageSchema),
  /** Portable Text blocks, rendered by `PortableText.astro`. */
  body: z.array(z.unknown()),
  publishedAt: z.coerce.date(),
});

export type Project = z.infer<typeof projectSchema>;
