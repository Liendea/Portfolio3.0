import { defineField, defineType } from 'sanity'

/**
 * A quote from a manager, colleague or client. Link it to a project to show it at the bottom
 * of that project page, and/or tick "Show on home page" for the testimonials section there.
 */
export const testimonial = defineType({
  name: 'testimonial',
  title: 'Testimonial',
  type: 'document',
  orderings: [{ title: 'Manual order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  fields: [
    defineField({
      name: 'quote',
      type: 'text',
      rows: 4,
      description: '2–3 sentences, without quote marks (added on the site). Only publish text the person has approved.',
      validation: (r) => r.required().max(400),
    }),
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'role', type: 'string', description: 'e.g. Former manager, Internship supervisor, Client' }),
    defineField({ name: 'company', type: 'string' }),
    defineField({ name: 'photo', type: 'imageWithAlt', description: 'Optional, and only with their permission' }),
    defineField({
      name: 'project',
      type: 'reference',
      to: [{ type: 'project' }],
      description: 'Shows the quote at the bottom of this project page, above Next project',
    }),
    defineField({ name: 'showOnHome', title: 'Show on home page', type: 'boolean', initialValue: false }),
    defineField({ name: 'order', type: 'number', description: 'Lower numbers show first' }),
  ],
  preview: {
    select: { title: 'name', role: 'role', company: 'company', media: 'photo' },
    prepare: ({ title, role, company, media }) => ({ title, subtitle: [role, company].filter(Boolean).join(' · '), media }),
  },
})
