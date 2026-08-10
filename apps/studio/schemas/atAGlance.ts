import { defineArrayMember, defineField, defineType } from 'sanity';

/**
 * The "At a Glance" summary — the fold that sits between a project's hero and
 * its full case study. It is the whole argument for the project in one screen:
 * the challenge, what Tim did, and what came of it.
 *
 * This mirrors the structure of the printed portfolio's "AT A GLANCE" pages,
 * which are a deliberate, worked-over format rather than an arbitrary set of
 * fields — keep the shape when editing content.
 */
export const atAGlance = defineType({
  name: 'atAGlance',
  title: 'At a glance',
  type: 'object',
  options: { collapsible: true, collapsed: false },
  fields: [
    defineField({
      name: 'designChallenge',
      title: 'Design challenge',
      type: 'text',
      rows: 3,
      description:
        'The challenge as a single question, in the project’s own terms. Set large, as a pull quote.',
      validation: (rule) => rule.required().max(320),
    }),
    defineField({
      name: 'challengeContext',
      title: 'Challenge context',
      type: 'text',
      rows: 3,
      description:
        'One or two sentences of context under the question — the situation that made it hard.',
      validation: (rule) => rule.max(400),
    }),
    defineField({
      name: 'role',
      title: 'Role',
      type: 'array',
      description: 'Short bullets: the hats worn on this project.',
      of: [defineArrayMember({ type: 'string' })],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'contribution',
      title: 'Contribution',
      type: 'array',
      description: 'Short bullets: the specific things done, stated as outcomes not tasks.',
      of: [defineArrayMember({ type: 'string' })],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'outcomeLabel',
      title: 'Outcome label',
      type: 'string',
      description: 'Heading over the outcome chips. Usually "Outcome"; "Status" for live work.',
      initialValue: 'Outcome',
    }),
    defineField({
      name: 'outcomes',
      title: 'Outcomes',
      type: 'array',
      description: 'The chips: shipped results, awards, or current status.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'outcome',
          fields: [
            defineField({
              name: 'label',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'kind',
              type: 'string',
              description:
                'Check for a shipped result, star for an award (the gold identity mark), status for ongoing work.',
              options: {
                list: [
                  { title: '✓ Result', value: 'check' },
                  { title: '★ Award', value: 'star' },
                  { title: '● Status', value: 'status' },
                ],
                layout: 'radio',
              },
              initialValue: 'check',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'url',
              title: 'URL',
              type: 'url',
              description: "Optional. Makes the chip a link — e.g. an award's public entry page.",
            }),
          ],
          preview: { select: { title: 'label', subtitle: 'kind' } },
        }),
      ],
    }),
    defineField({
      name: 'whyItMattered',
      title: 'Why it mattered',
      type: 'text',
      rows: 3,
      description: 'The claim this project supports, in one sentence. Set in the accent color.',
      validation: (rule) => rule.required().max(300),
    }),
  ],
});
