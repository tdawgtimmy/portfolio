import { createClient, type SanityClient } from '@sanity/client';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = import.meta.env.PUBLIC_SANITY_DATASET ?? 'production';
const apiVersion = import.meta.env.PUBLIC_SANITY_API_VERSION ?? '2025-02-19';

/**
 * The site is designed to build without Sanity credentials so that a fresh
 * clone, a fork, and CI on a PR from outside the repo all produce a working
 * site. When credentials are absent, CMS-backed collections resolve to empty
 * and the local MDX content still renders.
 */
export const isSanityConfigured = Boolean(projectId);

export const sanityClient: SanityClient | null = isSanityConfigured
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      // Static build: hit the CDN. It is cheaper and the webhook-triggered
      // rebuild is what guarantees freshness, not request-time bypassing.
      useCdn: true,
      perspective: 'published',
    })
  : null;
