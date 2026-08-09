import type { Loader } from 'astro/loaders';
import type { z } from 'astro/zod';
import { isSanityConfigured, sanityClient } from './client';

interface SanityLoaderOptions<S extends z.ZodTypeAny> {
  /** GROQ query returning an array of documents. */
  query: string;
  /** Zod schema each document is validated against. */
  schema: S;
  /** Derives the collection entry id from a document. */
  idFor: (doc: Record<string, unknown>) => string;
}

/**
 * Astro Content Layer loader for Sanity.
 *
 * Running the CMS through the content layer (rather than fetching inside
 * pages) buys three things: documents are validated once at build time,
 * results are cached in `.astro/`, and pages consume CMS content with the
 * exact same `getCollection` API as local MDX.
 */
export function sanityLoader<S extends z.ZodTypeAny>({
  query,
  schema,
  idFor,
}: SanityLoaderOptions<S>): Loader {
  return {
    name: 'sanity-loader',
    schema,
    load: async ({ store, logger, parseData, generateDigest }) => {
      if (!sanityClient || !isSanityConfigured) {
        logger.warn(
          'PUBLIC_SANITY_PROJECT_ID is not set — skipping CMS content. ' +
            'See .env.example to connect a Sanity project.',
        );
        store.clear();
        return;
      }

      const documents = await sanityClient.fetch<Record<string, unknown>[]>(query);
      logger.info(`Loaded ${documents.length} document(s) from Sanity.`);

      store.clear();

      for (const document of documents) {
        const id = idFor(document);
        const data = await parseData({ id, data: document });
        store.set({ id, data, digest: generateDigest(data) });
      }
    },
  };
}
