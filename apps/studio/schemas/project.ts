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
      description: 'One or two sentences. Used on cards and as the page meta description.',
      validation: (rule) => rule.required().max(200),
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
      name: 'stack',
      type: 'array',
      group: 'content',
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
