import groq from 'groq';

/**
 * Image projection shared by every query. Pulling `lqip`/`dominantColor` from
 * the asset metadata is what makes blur-up placeholders possible without
 * storing anything in the repo.
 */
const IMAGE_FRAGMENT = groq`
  _type,
  alt,
  caption,
  asset->{
    _id,
    url,
    "lqip": metadata.lqip,
    "dominantColor": metadata.palette.dominant.background,
    "aspectRatio": metadata.dimensions.aspectRatio
  }
`;

/**
 * Optional fields are coalesced to their defaults here rather than in Zod.
 * A `.default()` in the schema would leave the field optional on the way in
 * and required on the way out, which Astro's generated collection types
 * surface as a mismatch at every call site. Normalising in the query keeps
 * one shape end to end.
 */
export const PROJECTS_QUERY = groq`
  *[_type == "project" && !(_id in path("drafts.**"))] | order(order asc, publishedAt desc) {
    _id,
    title,
    "slug": slug.current,
    summary,
    challenge,
    role,
    period,
    accentColor,
    "skills": coalesce(skills, []),
    "stack": coalesce(stack, []),
    fullWriteupUrl,
    liveUrl,
    sourceUrl,
    "featured": coalesce(featured, false),
    "order": coalesce(order, 0),
    publishedAt,
    cover{${IMAGE_FRAGMENT}},
    "screenshots": coalesce(screenshots[]{${IMAGE_FRAGMENT}}, []),
    "body": coalesce(body, [])
  }
`;
