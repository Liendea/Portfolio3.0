import { defineField, defineType } from 'sanity'

export const formStep = defineType({
  name: 'formStep',
  title: 'Form step',
  type: 'object',
  fields: [
    defineField({ name: 'key', type: 'string', description: 'Machine name used in the email, e.g. "needs"', validation: (r) => r.required() }),
    defineField({ name: 'label', type: 'string', description: 'Short label in the progress bar, e.g. "Needs"' }),
    defineField({ name: 'question', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'inputType',
      type: 'string',
      options: { list: ['choice', 'text', 'textarea', 'email'], layout: 'radio' },
      initialValue: 'choice',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'options',
      type: 'array',
      of: [{ type: 'string' }],
      hidden: ({ parent }) => (parent as { inputType?: string })?.inputType !== 'choice',
    }),
    defineField({ name: 'placeholder', type: 'string', hidden: ({ parent }) => (parent as { inputType?: string })?.inputType === 'choice' }),
    defineField({ name: 'required', type: 'boolean', initialValue: true }),
  ],
  preview: { select: { title: 'question', subtitle: 'inputType' } },
})
