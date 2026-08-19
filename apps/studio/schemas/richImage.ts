import { ImageIcon } from '@sanity/icons';
import { defineField, defineType } from 'sanity';

/**
 * Every image in the system goes through this type, which exists to make alt
 * text non-optional. The site's Zod schema rejects images without it, so an
 * editor who skips it would break the build — better to block it here.
 */
export const richImage = defineType({
  name: 'richImage',
  title: 'Image',
  type: 'image',
  icon: ImageIcon,
  options: { hotspot: true },
  fields: [
    defineField({
      name: 'alt',
      title: 'Alt text',
      type: 'string',
      description: 'What the image conveys, for screen readers and when the image fails to load.',
      validation: (rule) => rule.required().min(5).max(160),
    }),
    defineField({
      name: 'caption',
      title: 'Caption',
      type: 'string',
      description:
        'Optional. Shown beneath the image for a cover or an image placed directly in the case study body. ' +
        'Inside a Figure or Figure pair it is ignored — those carry their own caption.',
    }),
  ],
  preview: {
    select: { media: 'asset', title: 'alt', subtitle: 'caption' },
  },
});
