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
      name: 'challenge',
      title: 'Design challenge',
      type: 'text',
      rows: 3,
      group: 'content',
      description:
        'One or two sentences framing the problem. Shown on the fold, between the hero and the case study.',
      validation: (rule) => rule.required().max(320),
    }),
    defineField({
      name: 'role',
      type: 'string',
      group: 'content',
      description: 'What you did, e.g. "Lead engineer" or "Design and front end".',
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
      name: 'body',
      title: 'Case study',
      type: 'array',
      group: 'content',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Heading', value: 'h2' },
            { title: 'Subheading', value: 'h3' },
            { title: 'Quote', value: 'blockquote' },
          ],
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
        defineArrayMember({ type: 'richImage', name: 'image' }),
      ],
    }),
    defineField({
      name: 'cover',
      title: 'Cover image',
      type: 'richImage',
      group: 'media',
    }),
    defineField({
      name: 'screenshots',
      type: 'array',
      group: 'media',
      of: [defineArrayMember({ type: 'richImage', name: 'image' })],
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
