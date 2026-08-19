import { CaseIcon } from '@sanity/icons';
import { defineArrayMember, defineField, defineType } from 'sanity';

export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  icon: CaseIcon,
  groups: [
    { name: 'content', title: 'Content', default: true },
    { name: 'media', title: 'Media' },
    { name: 'meta', title: 'Metadata' },
  ],
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      group: 'content',
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      group: 'content',
      options: { source: 'title', maxLength: 72 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'summary',
      title: 'Summary',
      type: 'text',
      rows: 3,
      group: 'content',
      description:
        'One or two sentences. Used on the gallery hero and as the page meta description.',
      validation: (rule) => rule.required().max(200),
    }),
    defineField({
      name: 'atAGlance',
      title: 'At a glance',
      type: 'atAGlance',
      group: 'content',
      description:
        'The fold between the hero and the case study. See the type’s own notes — the shape is deliberate.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'client',
      type: 'string',
      group: 'content',
      description: 'Who it was for, e.g. "Accenture × Fortune". Shown in the byline.',
    }),
    defineField({
      name: 'role',
      type: 'string',
      group: 'content',
      description:
        'Short role for the byline, e.g. "Design Lead". The fuller breakdown lives in At a glance → Role.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'period',
      type: 'string',
      group: 'content',
      description: 'Year or range, e.g. "2024" or "2022–2024".',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'accentColor',
      title: 'Accent color',
      type: 'string',
      group: 'content',
      description:
        'This project’s signature color — a hex value (e.g. #3E9C8C). Used for its gallery node, the expand transition, and headings on its project page. Structural site colors (hero/fold dark, the blue and gold identity marks) never change per project — only this does.',
      validation: (rule) =>
        rule.required().regex(/^#[0-9a-fA-F]{6}$/, { name: 'hex color', invert: false }),
    }),
    defineField({
      name: 'skills',
      title: 'Skills',
      type: 'array',
      group: 'content',
      description:
        'Taxonomy tags shared across projects, e.g. "Data visualization" or "Design systems". Drives the gallery graph — two projects sharing a skill are shown connected to the same skill node — and is shown as the tag line under the project’s node.',
      of: [defineArrayMember({ type: 'string' })],
      options: { layout: 'tags' },
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'stack',
      title: 'Tech stack',
      type: 'array',
      group: 'content',
      description: 'Tools/technologies, shown on the project detail page only (not the graph).',
      of: [defineArrayMember({ type: 'string' })],
      options: { layout: 'tags' },
    }),
    defineField({
      name: 'lede',
      title: 'Case study lede',
      type: 'text',
      rows: 3,
      group: 'content',
      description:
        'The opening statement of the case study, set large. The tension the project lived in, in one or two sentences.',
      validation: (rule) => rule.max(400),
    }),
    defineField({
      name: 'body',
      title: 'Case study',
      type: 'array',
      group: 'content',
      description:
        'The long-form narrative. "Section" headings are the — marked movements of the story; "Problem" blocks are the numbered problems inside them.',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Section', value: 'h2' },
            { title: 'Label', value: 'h3' },
            { title: 'Quote', value: 'blockquote' },
          ],
          lists: [{ title: 'Bullet', value: 'bullet' }],
          marks: {
            annotations: [
              {
                name: 'link',
                type: 'object',
                title: 'Link',
                fields: [
                  {
                    name: 'href',
                    type: 'url',
                    title: 'URL',
                    validation: (rule) => rule.required(),
                  },
                ],
              },
            ],
          },
        }),
        defineArrayMember({ type: 'caseStudyProblem' }),
        defineArrayMember({ type: 'caseStudyFigure' }),
        defineArrayMember({ type: 'caseStudyFigurePair' }),
        defineArrayMember({ type: 'caseStudyNote' }),
        // No `name` here. An array member's name becomes the stored `_type`,
        // and Sanity rejects a member named after a built-in type — `image`
        // was one. Unnamed, these store as `richImage`, which is what the
        // GROQ body projection and the renderer's type map both key off.
        defineArrayMember({ type: 'richImage' }),
      ],
    }),
    defineField({
      name: 'cover',
      title: 'Cover image',
      type: 'richImage',
      group: 'media',
    }),
    defineField({
      name: 'heroBlank',
      title: 'Hero is intentionally blank',
      type: 'boolean',
      group: 'media',
      initialValue: false,
      description:
        'For work with no screenshot to show at all. Skips the frame and the "product screenshot" placeholder entirely, rather than treating the missing image as not-done-yet.',
    }),
    defineField({
      name: 'heroLink',
      title: 'Hero link (replaces cover image)',
      type: 'object',
      group: 'media',
      description:
        'When set, the hero frame shows this link instead of the cover image — e.g. "See on iF Design Site ->" for work that lives on someone else\'s site.',
      fields: [
        defineField({ name: 'label', type: 'string', validation: (rule) => rule.required() }),
        defineField({ name: 'url', type: 'url', validation: (rule) => rule.required() }),
      ],
      preview: { select: { title: 'label', subtitle: 'url' } },
    }),
    defineField({
      name: 'screenshots',
      type: 'array',
      group: 'media',
      of: [defineArrayMember({ type: 'richImage' })],
    }),
    defineField({
      name: 'fullWriteupUrl',
      title: 'Full write-up URL',
      type: 'url',
      group: 'meta',
      description:
        'Optional. If a fuller case study lives elsewhere (e.g. a PDF or a separate page), link it here — shown as a "read the full write-up" link inside the case study section.',
    }),
    defineField({
      name: 'liveUrl',
      title: 'Live URL',
      type: 'url',
      group: 'meta',
    }),
    defineField({
      name: 'sourceUrl',
      title: 'Source URL',
      type: 'url',
      group: 'meta',
    }),
    defineField({
      name: 'links',
      title: 'Links',
      type: 'array',
      group: 'meta',
      description:
        'Extra CTA buttons shown next to "tell me more" — e.g. a live demo, a Storybook, or a link to product screens. Internal paths (e.g. "/work/screens/...") are fine alongside external URLs.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'link',
          fields: [
            defineField({ name: 'label', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'url', type: 'string', validation: (rule) => rule.required() }),
            defineField({
              name: 'external',
              title: 'Show external-link icon',
              type: 'boolean',
              initialValue: true,
              description:
                'Controls the arrow icon only (↗ vs →) — on for a link that leaves this site or points elsewhere, even if it also opens in the same tab.',
            }),
            defineField({
              name: 'newTab',
              title: 'Open in a new tab',
              type: 'boolean',
              initialValue: true,
              description: 'Off for an internal site path that should navigate within the site.',
            }),
          ],
          preview: { select: { title: 'label', subtitle: 'url' } },
        }),
      ],
    }),
    defineField({
      name: 'featured',
      type: 'boolean',
      group: 'meta',
      initialValue: false,
      description: 'Featured projects appear on the home page.',
    }),
    defineField({
      name: 'order',
      type: 'number',
      group: 'meta',
      initialValue: 0,
      description: 'Lower numbers sort first.',
    }),
    defineField({
      name: 'publishedAt',
      type: 'datetime',
      group: 'meta',
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
  ],
  orderings: [
    {
      title: 'Display order',
      name: 'displayOrder',
      by: [
        { field: 'order', direction: 'asc' },
        { field: 'publishedAt', direction: 'desc' },
      ],
    },
  ],
  preview: {
    select: { title: 'title', subtitle: 'role', media: 'cover' },
  },
});
