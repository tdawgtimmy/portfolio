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
    client,
    role,
    period,
    accentColor,
    "skills": coalesce(skills, []),
    "stack": coalesce(stack, []),
    atAGlance{
      designChallenge,
      challengeContext,
      "role": coalesce(role, []),
      "contribution": coalesce(contribution, []),
      "outcomeLabel": coalesce(outcomeLabel, "Outcome"),
      "outcomes": coalesce(outcomes[]{label, kind, url}, []),
      whyItMattered
    },
    lede,
    fullWriteupUrl,
    liveUrl,
    sourceUrl,
    "featured": coalesce(featured, false),
    "order": coalesce(order, 0),
    publishedAt,
    cover{${IMAGE_FRAGMENT}},
    "heroBlank": coalesce(heroBlank, false),
    heroLink,
    "links": coalesce(links[]{
      label,
      url,
      "external": coalesce(external, true),
      "newTab": coalesce(newTab, true)
    }, []),
    "screenshots": coalesce(screenshots[]{${IMAGE_FRAGMENT}}, []),
    // Figures carry an image that needs the same asset projection as any
    // other, so the body array is mapped rather than passed through whole.
    "body": coalesce(body[]{
      ...,
      _type == "caseStudyFigure" => { image{${IMAGE_FRAGMENT}} },
      _type == "caseStudyFigurePair" => { first{${IMAGE_FRAGMENT}}, second{${IMAGE_FRAGMENT}} },
      _type == "richImage" => { ${IMAGE_FRAGMENT} }
    }, [])
  }
`;
