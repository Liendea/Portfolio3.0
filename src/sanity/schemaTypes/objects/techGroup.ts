import { defineField, defineType } from 'sanity'

export const techGroup = defineType({
  name: 'techGroup',
  title: 'Tech group',
  type: 'object',
  fields: [
    defineField({ name: 'title', type: 'string', description: 'e.g. Frontend, Backend & data', validation: (r) => r.required() }),
    defineField({
      name: 'items',
      type: 'array',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
      description: 'Put your strongest tools first in each group.',
    }),
  ],
  preview: { select: { title: 'title', items: 'items' }, prepare: ({ title, items }) => ({ title, subtitle: (items ?? []).join(' · ') }) },
})
