import { describe, expect, it } from 'vitest';
import { projectSchema, sanityImageSchema } from '~/lib/sanity/schema';

const validImage = {
  _type: 'image' as const,
  asset: { _id: 'image-abc', url: 'https://cdn.sanity.io/images/x/y/abc.png' },
  alt: 'Dashboard showing weekly deploy frequency',
};

describe('sanityImageSchema', () => {
  it('accepts a well-formed image', () => {
    expect(sanityImageSchema.safeParse(validImage).success).toBe(true);
  });

  it('rejects an image with no alt text', () => {
    const { alt: _alt, ...noAlt } = validImage;
    expect(sanityImageSchema.safeParse(noAlt).success).toBe(false);
  });

  it('rejects empty alt text, which is worse than none', () => {
    expect(sanityImageSchema.safeParse({ ...validImage, alt: '' }).success).toBe(false);
  });
});

describe('projectSchema', () => {
  // Mirrors exactly what PROJECTS_QUERY returns: the query coalesces the
  // optional fields, so the schema sees them populated.
  const minimal = {
    _id: 'project-1',
    title: 'Arc Lens',
    slug: 'arc-lens',
    summary: 'A telemetry viewer for distributed traces.',
    atAGlance: {
      designChallenge: 'How do you make a trace legible before you know what broke?',
      role: ['Lead engineer'],
      contribution: ['Designed the trace timeline'],
      outcomeLabel: 'Outcome',
      outcomes: [{ label: 'Shipped', kind: 'check' }],
      whyItMattered: 'Engineers could find the slow span without reading every span.',
    },
    role: 'Lead engineer',
    period: '2024',
    accentColor: '#3E9C8C',
    skills: ['Data visualization'],
    stack: [],
    featured: false,
    order: 0,
    heroBlank: false,
    links: [],
    screenshots: [],
    body: [],
    publishedAt: '2024-06-01T00:00:00Z',
  };

  it('accepts a coalesced project document', () => {
    expect(projectSchema.safeParse(minimal).success).toBe(true);
  });

  it('rejects a document whose list fields were not coalesced', () => {
    // Guards the query and the schema staying in step: if a `coalesce` is
    // dropped from PROJECTS_QUERY, the build fails rather than rendering
    // "undefined" into a page.
    const { stack: _stack, ...uncoalesced } = minimal;
    expect(projectSchema.safeParse(uncoalesced).success).toBe(false);
  });

  it('coerces publishedAt into a Date', () => {
    expect(projectSchema.parse(minimal).publishedAt).toBeInstanceOf(Date);
  });

  it('rejects a project missing a slug', () => {
    const { slug: _slug, ...noSlug } = minimal;
    expect(projectSchema.safeParse(noSlug).success).toBe(false);
  });

  it('rejects a non-URL liveUrl', () => {
    const result = projectSchema.safeParse({ ...minimal, liveUrl: 'not-a-url' });
    expect(result.success).toBe(false);
  });

  it('rejects an accentColor that is not a hex value', () => {
    const result = projectSchema.safeParse({ ...minimal, accentColor: 'teal' });
    expect(result.success).toBe(false);
  });

  it('rejects an outcome chip with an unknown kind', () => {
    // `star` is the gold award mark and the set is deliberately closed —
    // a typo here would otherwise render an unstyled chip.
    const result = projectSchema.safeParse({
      ...minimal,
      atAGlance: { ...minimal.atAGlance, outcomes: [{ label: 'Shipped', kind: 'trophy' }] },
    });
    expect(result.success).toBe(false);
  });

  it('requires the At a Glance fold, which is the project page’s spine', () => {
    const { atAGlance: _glance, ...noGlance } = minimal;
    expect(projectSchema.safeParse(noGlance).success).toBe(false);
  });

  it('normalizes a GROQ-projected null optional field to undefined', () => {
    // GROQ returns `null` (not an omitted key) for an unset optional field —
    // liveUrl/sourceUrl/fullWriteupUrl/cover all go through this same path.
    const parsed = projectSchema.parse({ ...minimal, liveUrl: null, cover: null });
    expect(parsed.liveUrl).toBeUndefined();
    expect(parsed.cover).toBeUndefined();
  });
});
