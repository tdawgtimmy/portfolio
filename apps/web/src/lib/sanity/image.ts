import imageUrlBuilder from '@sanity/image-url';
import { sanityClient } from './client';
import type { SanityImage } from './schema';

const builder = sanityClient ? imageUrlBuilder(sanityClient) : null;

export interface ImageOptions {
  width: number;
  height?: number;
  quality?: number;
}

/**
 * Build a Sanity CDN URL. `auto('format')` lets the CDN negotiate AVIF/WebP
 * per-browser, which is why screenshots never need to be committed at
 * multiple sizes.
 */
export function urlFor(source: SanityImage, options: ImageOptions): string | null {
  if (!builder) return null;

  let image = builder.image(source).width(options.width).auto('format').fit('max');

  if (options.height !== undefined) {
    image = image.height(options.height).fit('crop');
  }

  return image.quality(options.quality ?? 80).url();
}

/** `srcset` at 1x/2x for a given layout width. */
export function srcSetFor(source: SanityImage, width: number): string | undefined {
  const one = urlFor(source, { width });
  const two = urlFor(source, { width: width * 2 });
  if (!one || !two) return undefined;
  return `${one} 1x, ${two} 2x`;
}
