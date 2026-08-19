import { BlockElementIcon, ImageIcon, InfoOutlineIcon } from '@sanity/icons';
import { defineArrayMember, defineField, defineType } from 'sanity';

/**
 * The three non-prose structures a case study uses. They exist as their own
 * types (rather than as heading conventions inside prose) because each one
 * carries meaning the renderer acts on — a problem is numbered and its
 * statement is set apart, a figure reserves space at a real aspect ratio, and
 * a note is deliberately an aside rather than part of the argument.
 */

export const caseStudyProblem = defineType({
  name: 'caseStudyProblem',
  title: 'Problem',
  type: 'object',
  icon: BlockElementIcon,
  description: 'A numbered problem the project had to solve.',
  fields: [
    defineField({
      name: 'number',
      type: 'string',
      description: 'Two digits, e.g. "01". Shown in the accent color.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'statement',
      type: 'text',
      rows: 4,
      description:
        'Optional. The problem stated plainly, set apart in bold above the prose that follows.',
    }),
  ],
  preview: {
    select: { number: 'number', title: 'title' },
    prepare: ({ number, title }) => ({ title: `${number}  ${title}`, subtitle: 'Problem' }),
  },
});

export const caseStudyFigure = defineType({
  name: 'caseStudyFigure',
  title: 'Figure',
  type: 'object',
  icon: ImageIcon,
  description: 'A diagram or screenshot, with the label and caption that explain it.',
  fields: [
    defineField({
      name: 'label',
      type: 'string',
      description: 'e.g. "FIG. 1 — THE MEDIATING ELEMENTS". Shown above the frame, in small caps.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'image',
      type: 'richImage',
      description:
        'Optional while the illustration is being made — until then the frame renders as a labelled placeholder at the aspect ratio below. ' +
        "Fill in this image's alt text, but leave its caption empty — a figure is captioned by the Caption field below, and the image's own caption is not rendered here.",
    }),
    defineField({
      name: 'aspectRatio',
      type: 'number',
      description:
        'Width ÷ height for the placeholder frame, e.g. 1.6 for 16:10. Ignored once an image is set — a real image uses its own ratio.',
      initialValue: 1.6,
      validation: (rule) => rule.min(0.2).max(6),
    }),
    defineField({
      name: 'caption',
      type: 'text',
      rows: 3,
      description: 'What the figure is arguing. Reads as a sentence, not a title.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'bare',
      title: 'Bare (no frame)',
      type: 'boolean',
      description:
        'For a diagram that already reads as artwork on the page — e.g. color swatches, not a UI mockup. Skips the screenshot-style corner brackets, background, and border.',
      initialValue: false,
    }),
  ],
  preview: {
    select: { title: 'label', subtitle: 'caption', media: 'image' },
  },
});

export const caseStudyFigurePair = defineType({
  name: 'caseStudyFigurePair',
  title: 'Figure pair',
  type: 'object',
  icon: ImageIcon,
  description: 'Two related figures shown side by side, smaller than a full-width figure.',
  fields: [
    defineField({
      name: 'label',
      type: 'string',
      description: 'e.g. "FIG. 4 — THE INSIGHTS TAB". Shown once, above both images.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'first',
      title: 'First (left)',
      type: 'richImage',
      description:
        "Alt text is required. Leave this image's caption empty — the pair shares the single Caption field below.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'second',
      title: 'Second (right)',
      type: 'richImage',
      description:
        "Alt text is required. Leave this image's caption empty — the pair shares the single Caption field below.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'firstWidth',
      title: 'First column weight',
      type: 'number',
      description:
        'Relative grid width (fr) of the first image against the second. Equal by default.',
      initialValue: 1,
      validation: (rule) => rule.positive(),
    }),
    defineField({
      name: 'secondWidth',
      title: 'Second column weight',
      type: 'number',
      description:
        'Relative grid width (fr) of the second image against the first. Equal by default.',
      initialValue: 1,
      validation: (rule) => rule.positive(),
    }),
    defineField({
      name: 'caption',
      type: 'text',
      rows: 3,
      description: 'What the pair is arguing, shared beneath both images. Reads as a sentence.',
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { title: 'label', subtitle: 'caption', media: 'first' },
  },
});

export const caseStudyNote = defineType({
  name: 'caseStudyNote',
  title: 'Note',
  type: 'object',
  icon: InfoOutlineIcon,
  description: 'A build or design aside, set off from the main argument.',
  fields: [
    defineField({
      name: 'kind',
      type: 'string',
      options: {
        list: [
          { title: 'Build note', value: 'build' },
          { title: 'Design note', value: 'design' },
        ],
        layout: 'radio',
      },
      initialValue: 'build',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'text',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'links',
      title: 'Links',
      type: 'array',
      description:
        'Optional. Shown as a row of links under the note text — e.g. a live deploy, a Storybook.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'link',
          fields: [
            defineField({ name: 'label', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'url', type: 'url', validation: (rule) => rule.required() }),
          ],
          preview: { select: { title: 'label', subtitle: 'url' } },
        }),
      ],
    }),
  ],
  preview: {
    select: { kind: 'kind', subtitle: 'text' },
    prepare: ({ kind, subtitle }) => ({
      title: kind === 'design' ? 'Design note' : 'Build note',
      subtitle,
    }),
  },
});
